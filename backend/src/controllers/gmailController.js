import { listEmails, getSingleEmail } from "../services/gmailService.js";
import { syncUser, syncEmailsToDatabase } from "../services/syncService.js";
import prisma from "../prisma/prisma.js";

// Action to handle listing all emails
export async function getEmails(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    console.log("\n📥 === BACKEND PIPELINE TRIGGERED ===");
    console.log("Access Token status:", accessToken ? "✅ Received" : "❌ Missing");

    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    // Step 1: Sync User in Postgres
    console.log("🔄 Step 1: Syncing user profile...");
    const user = await syncUser(accessToken);
    console.log("👤 User verified in DB:", user.email);

    // Step 2: Grab incoming filter options from Frontend query
    const { maxResults, labelIds, q, pageToken } = req.query;
    console.log("🔍 Step 2: Incoming frontend parameters:", {
      maxResults,
      labelIds,
      q,
      pageToken,
    });

    // Step 3: Fetch from Google
    console.log("🛰️ Step 3: Contacting Google API...");

    const emailData = await listEmails(accessToken, {
      maxResults: maxResults || 50,
      labelIds,
      q,
      pageToken,
    });

    console.log(
      `📩 Google response collected. Found ${emailData?.emails?.length || 0} messages.`
    );

    // =====================================================
    // DEBUG GOOGLE RESPONSE
    // =====================================================
    console.log("\n================ GOOGLE RETURNED ================\n");

    emailData.emails.slice(0, 10).forEach((email, index) => {
      console.log(
        `${index + 1}. ${new Date(email.internalDate).toLocaleString()}`
      );
      console.log(`   Subject : ${email.subject}`);
      console.log(`   Sender  : ${email.from}`);
      console.log("-------------------------------------------");
    });

    // Step 4: Save to PostgreSQL
    if (emailData?.emails?.length > 0) {
      console.log("💾 Step 4: Syncing emails into PostgreSQL...");

      await syncEmailsToDatabase(user.id, emailData.emails);

      console.log("✅ Database sync complete.");
    } else {
      console.log("⚠️ No emails returned from Google.");
    }

    // Step 5: Read back from database
    console.log("🔍 Step 5: Reading emails from PostgreSQL...");

    const dbEmails = await prisma.email.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        receivedAt: "desc",
      },
      take: maxResults ? parseInt(maxResults) : 50,
    });

    console.log(`✅ Database returned ${dbEmails.length} emails.`);

    // =====================================================
    // DEBUG DATABASE RESPONSE
    // =====================================================
    console.log("\n================ DATABASE RETURNED ================\n");

    dbEmails.slice(0, 10).forEach((email, index) => {
      console.log(
        `${index + 1}. ${new Date(email.receivedAt).toLocaleString()}`
      );
      console.log(`   Subject : ${email.subject}`);
      console.log(`   Sender  : ${email.sender}`);
      console.log("-------------------------------------------");
    });

    // Step 6: Return to frontend
    return res.json({
      emails: dbEmails,
      nextPageToken: emailData.nextPageToken || null,
    });

  } catch (err) {
    console.error("❌ CRITICAL ERROR:", err);

    return res.status(500).json({
      error: "Pipeline broken",
      details: err.message,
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