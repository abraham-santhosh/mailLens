import { listEmails, getSingleEmail } from "../services/gmailService.js";
import { syncUser, syncEmailsToDatabase } from "../services/syncService.js";
import prisma from "../prisma/prisma.js";

// Action to handle listing all emails
export async function getEmails(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    console.log("\n📥 === BACKEND PIPELINE TRIGGERED ===");
    console.log(
      "Access Token status:",
      accessToken ? "✅ Received" : "❌ Missing"
    );

    if (!accessToken) {
      return res.status(401).json({
        error: "Missing access token",
      });
    }

    // Step 1: Sync User
    console.log("🔄 Step 1: Syncing user profile...");
    const user = await syncUser(accessToken);
    console.log("👤 User verified:", user.email);

    // Step 2: Read frontend filters
    const {
      maxResults,
      labelIds,
      q,
      pageToken,
    } = req.query;

    console.log("🔍 Query:", {
      maxResults,
      labelIds,
      q,
      pageToken,
    });

    // Step 3: Fetch ONE PAGE from Gmail
    console.log("🛰️ Fetching Gmail page...");

    const emailData = await listEmails(accessToken, {
      maxResults: maxResults || 20,
      labelIds,
      q,
      pageToken,
    });

    console.log(
      `✅ Gmail returned ${emailData.emails.length} emails`
    );

    console.log(
      "➡️ Next Page Token:",
      emailData.nextPageToken
    );

    // Debug
    console.log("\n========== GOOGLE PAGE ==========\n");

    emailData.emails.forEach((email, index) => {
      console.log(
        `${index + 1}. ${email.subject}`
      );
    });

    // Step 4: Save AI + Database
    if (emailData.emails.length > 0) {
      console.log("💾 Syncing into PostgreSQL...");

      await syncEmailsToDatabase(
        user.id,
        emailData.emails
      );

      console.log("✅ Database sync complete.");
    }

    // Step 5:
    // IMPORTANT:
    // Return the Gmail page directly.
    // DO NOT re-read the first 20 emails from PostgreSQL.
    return res.json({
      emails: emailData.emails,
      nextPageToken:
        emailData.nextPageToken || null,
    });

  } catch (err) {
    console.error("❌ PIPELINE ERROR");
    console.error(err);

    return res.status(500).json({
      error: err.message,
    });
  }
}

// Single Email
export async function getEmailById(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!accessToken) {
      return res.status(401).json({
        error: "Missing access token",
      });
    }

    const { id } = req.params;

    console.log(`📨 Fetching email ${id}`);

    // Always fetch the full email from Gmail
const fullEmail = await getSingleEmail(accessToken, id);

return res.json(fullEmail);

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: err.message,
    });
  }
}