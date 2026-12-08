import { createHash } from "node:crypto";
import prisma from "../prisma/prisma.js";
import { google } from "googleapis";
import { getOAuth2Client } from "../config/gmail.js";

const identities = new Map();

export async function getGoogleProfile(accessToken) {
  const auth = getOAuth2Client(accessToken);
  if (process.env.NODE_ENV === "production") {
    const info = await auth.getTokenInfo(accessToken).catch(() => null);
    if (!info || info.aud !== process.env.CLIENT_ID) {
      throw Object.assign(new Error("Invalid MailLens Google token"), { status: 401 });
    }
  }
  const { data } = await google.oauth2({ auth, version: "v2" }).userinfo.get();
  return data;
}

export async function syncUser(accessToken) {
  const key = createHash("sha256").update(accessToken).digest("hex");
  const existing = identities.get(key);
  if (existing?.until > Date.now()) return prisma.user.findUniqueOrThrow({ where: { id: existing.id } });
  const data = await getGoogleProfile(accessToken);
  const profile = { name: data.name, picture: data.picture };
  const user = await prisma.user.upsert({
    where: { googleId: data.id },
    update: { email: data.email, ...profile },
    create: { googleId: data.id, email: data.email, ...profile },
  });
  if (identities.size >= 2000) identities.delete(identities.keys().next().value);
  identities.set(key, { id: user.id, until: Date.now() + 30_000 });
  return user;
}

export async function syncEmailsToDatabase(userId, emails) {
  await Promise.all(emails.map(async email => {
    const data = {
      threadId: email.threadId,
      sender: email.from,
      subject: email.subject,
      snippet: email.snippet,
      unread: email.unread,
      starred: email.starred,
      labels: email.labels,
      receivedAt: new Date(email.internalDate),
      category: email.labels.find(label => label.startsWith("CATEGORY_")) || "CATEGORY_PERSONAL",
    };

    await prisma.email.upsert({
      where: { userId_gmailId: { userId, gmailId: email.id } },
      update: data,
      create: { ...data, userId, gmailId: email.id },
    });
  }));
}
