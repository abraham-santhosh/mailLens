import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { google } from "googleapis";
import prisma from "../prisma/prisma.js";
import { getGoogleProfile, syncEmailsToDatabase } from "./syncService.js";
import { listEmails } from "./gmailService.js";
import { publicError } from "./aiService.js";

function encryptionKey() {
  const secret = process.env.CLIENT_SECRET;
  if (!secret) throw publicError(503, "Configure CLIENT_SECRET to connect Gmail for offline briefings.");
  return createHash("sha256").update("MailLens offline Gmail token\0").update(secret).digest();
}

function encryptToken(token, userId) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(String(userId)));
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

function decryptToken(token, userId) {
  const [version, iv, tag, ciphertext] = token.split(".");
  if (version !== "v1") throw publicError(503, "Reconnect Gmail for offline briefings.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(String(userId)));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

function oauthClient() {
  return new google.auth.OAuth2(process.env.CLIENT_ID, process.env.CLIENT_SECRET, process.env.REDIRECT_URI);
}

export async function connectBriefingGmail(code, user) {
  const client = oauthClient();
  let tokens;
  try {
    ({ tokens } = await client.getToken(code));
  } catch (error) {
    const reason = error.response?.data?.error;
    if (reason === "invalid_client" || reason === "unauthorized_client") {
      throw publicError(503, "Google rejected MailLens’s OAuth credentials. Background access requires a valid client secret for this Google OAuth client. Keep Waiting for open to check replies in the meantime.");
    }
    if (reason === "redirect_uri_mismatch") {
      throw publicError(400, "Google rejected the callback URL. Add the exact MailLens origin to the OAuth client's authorized redirect URIs.");
    }
    if (reason === "invalid_grant") {
      throw publicError(400, "Google rejected this authorization code. Reopen the connection and grant access again.");
    }
    throw publicError(503, "Google couldn't complete the background connection. Try again in a moment.");
  }

  const profile = await getGoogleProfile(tokens.access_token);
  if (profile.id !== user.googleId) throw publicError(400, "Choose the same Google account you use in MailLens.");
  if (!tokens.scope?.split(" ").some(scope => [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.modify",
    "https://mail.google.com/",
  ].includes(scope))) {
    throw publicError(400, "Allow Gmail read access to connect offline briefings.");
  }

  if (!tokens.refresh_token) {
    if (user.refreshToken?.startsWith("v1.")) return;
    throw publicError(400, "Google did not return offline access. Reconnect and grant the requested access.");
  }

  await prisma.user.update({
    where: { id: user.id }, data: { refreshToken: encryptToken(tokens.refresh_token, user.id) },
  });
}

const mailboxHistory = new Map();

export async function getOfflineGmailToken(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { refreshToken: true } });
  if (!user?.refreshToken?.startsWith("v1.")) return null;

  try {
    const client = oauthClient();
    client.setCredentials({ refresh_token: decryptToken(user.refreshToken, userId) });
    const { token } = await client.getAccessToken();
    if (!token) throw publicError(503, "Gmail did not return a usable access token.");
    return token;
  } catch (error) {
    if (error.response?.data?.error !== "invalid_grant") throw error;
    // Preserve newer connections if the user reconnected during this request.
    await prisma.user.updateMany({ where: { id: userId, refreshToken: user.refreshToken }, data: { refreshToken: null } });
    return null;
  }
}

export async function getLiveBriefingEmails(userId, { onlyIfChanged = false } = {}) {
  const token = await getOfflineGmailToken(userId);
  if (!token) return null;
  const client = oauthClient();
  client.setCredentials({ access_token: token });
  const { data: { historyId } } = await google.gmail({ version: "v1", auth: client }).users.getProfile({ userId: "me" });
  if (onlyIfChanged && historyId && mailboxHistory.get(userId) === historyId) return null;
  const { emails } = await listEmails(token, { labelIds: "INBOX", q: "newer_than:1d", maxResults: 30 });
  await syncEmailsToDatabase(userId, emails);
  if (historyId) mailboxHistory.set(userId, historyId);
  return emails;
}