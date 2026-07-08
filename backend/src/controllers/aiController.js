import { processEmailWithAI } from "../services/aiService.js";
import { syncUser } from "../services/syncService.js";
import prisma from "../prisma/prisma.js";

export async function getAISummary(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");
    
    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    const user = await syncUser(accessToken);

    const emails = await prisma.email.findMany({
      where: { userId: user.id },
      take: 20,
      orderBy: { receivedAt: "desc" },
    });

    const processedEmails = await Promise.all(
      emails.map(async (email) => {
        const aiData = await processEmailWithAI(email);
        return {
          ...email,
          ...aiData,
        };
      })
    );

    const highPriority = processedEmails.filter((e) => e.priority >= 70).slice(0, 5);
    const actionItems = processedEmails.filter((e) => e.actionItems.hasAction);
    const deadlines = processedEmails.filter((e) => e.deadline.hasDeadline);
    const meetings = processedEmails.filter((e) => e.meeting.hasMeeting);

    return res.json({
      highPriority,
      actionItems,
      deadlines,
      meetings,
      totalProcessed: processedEmails.length,
    });
  } catch (err) {
    console.error("Error generating AI summary:", err);
    return res.status(500).json({ error: err.message });
  }
}

export async function getSmartReplies(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");
    
    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    const { emailId } = req.params;
    
    const email = await prisma.email.findFirst({
      where: { gmailId: emailId },
    });

    if (!email) {
      return res.status(404).json({ error: "Email not found" });
    }

    const { smartReplies } = await processEmailWithAI(email);

    return res.json({ smartReplies });
  } catch (err) {
    console.error("Error generating smart replies:", err);
    return res.status(500).json({ error: err.message });
  }
}

export async function getDailyDigest(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");
    
    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    const user = await syncUser(accessToken);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayEmails = await prisma.email.findMany({
      where: {
        userId: user.id,
        receivedAt: {
          gte: today,
        },
      },
      orderBy: { receivedAt: "desc" },
    });

    const processedEmails = await Promise.all(
      todayEmails.map(async (email) => {
        const aiData = await processEmailWithAI(email);
        return { ...email, ...aiData };
      })
    );

    const summary = {
      totalEmails: processedEmails.length,
      unreadEmails: processedEmails.filter((e) => e.unread).length,
      highPriority: processedEmails.filter((e) => e.priority >= 70).length,
      actionItems: processedEmails.filter((e) => e.actionItems.hasAction).length,
      meetings: processedEmails.filter((e) => e.meeting.hasMeeting).length,
      deadlines: processedEmails.filter((e) => e.deadline.hasDeadline).length,
      emails: processedEmails.slice(0, 10),
    };

    return res.json(summary);
  } catch (err) {
    console.error("Error generating daily digest:", err);
    return res.status(500).json({ error: err.message });
  }
}