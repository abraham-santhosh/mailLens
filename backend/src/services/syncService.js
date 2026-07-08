import prisma from "../prisma/prisma.js";
import { google } from "googleapis";
import { getOAuth2Client } from "../config/gmail.js";
import { processEmailWithAI } from "./aiService.js";

export async function syncUser(accessToken) {
  console.log("Sync user started");
  const oauth2 = getOAuth2Client(accessToken);

  const oauth2Api = google.oauth2({
    auth: oauth2,
    version: "v2",
  });

  const { data } = await oauth2Api.userinfo.get();
  console.log("Google User Data:", data);

  const user = await prisma.user.upsert({
    where: {
      email: data.email,
    },
    update: {
      name: data.name,
      picture: data.picture,
    },
    create: {
      googleId: data.id,
      email: data.email,
      name: data.name,
      picture: data.picture,
    },
  });

  return user;
}

// 🚀 FIXED: Isolated try/catch inside a sequential loop to prevent unique constraint crashes
export async function syncEmailsToDatabase(userId, fetchedEmails) {
  console.log(`Syncing ${fetchedEmails.length} emails to database for user ID: ${userId}`);
  
  const savedEmails = [];

  for (const email of fetchedEmails) {
    try {
      // Process email with AI
      const aiData = await processEmailWithAI(email);

      const saved = await prisma.email.upsert({
        where: {
          gmailId: email.id,
        },
        update: {
          sender: email.from,
          subject: email.subject,
          snippet: email.snippet,
          unread: email.unread,
          starred: email.starred,
          labels: email.labels,
          category: aiData.category,
          priority: aiData.priority,
          aiSummary: aiData.summary,
          hasActionItem: aiData.actionItems.hasAction,
          hasDeadline: aiData.deadline.hasDeadline,
          hasMeeting: aiData.meeting.hasMeeting,
        },
        create: {
          gmailId: email.id,
          userId: userId,
          sender: email.from,
          subject: email.subject,
          snippet: email.snippet,
          unread: email.unread,
          starred: email.starred,
          labels: email.labels,
          receivedAt: new Date(email.internalDate),
          category: aiData.category,
          priority: aiData.priority,
          aiSummary: aiData.summary,
          hasActionItem: aiData.actionItems.hasAction,
          hasDeadline: aiData.deadline.hasDeadline,
          hasMeeting: aiData.meeting.hasMeeting,
        },
      });
      savedEmails.push(saved);
    } catch (dbError) {
      // Catch unique constraint or race condition errors safely per record
      console.warn(`Record skip or parallel catch for gmailId ${email.id}:`, dbError.message);
    }
  }

  return savedEmails;
}
