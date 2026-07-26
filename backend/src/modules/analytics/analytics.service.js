console.log("✅ USING MODULE ANALYTICS SERVICE");
import prisma from "../../prisma/prisma.js";

export async function getInboxHealth(userId) {
  const totalEmails = await prisma.email.count({
    where: { userId },
  });

  const unreadEmails = await prisma.email.count({
    where: { userId, unread: true },
  });

  const starredEmails = await prisma.email.count({
    where: { userId, starred: true },
  });

  const healthScore = totalEmails > 0 ? Math.round(((totalEmails - unreadEmails) / totalEmails) * 100) : 0;

  return {
    totalEmails,
    unreadEmails,
    starredEmails,
    healthScore,
  };
}

export async function getCategoryBreakdown(userId) {
  const emails = await prisma.email.findMany({
    where: { userId },
    select: { category: true },
  });

  const breakdown = {};
  emails.forEach((email) => {
    const category = email.category || "UNCATEGORIZED";
    breakdown[category] = (breakdown[category] || 0) + 1;
  });

  return breakdown;
}

export async function getTopContacts(userId, limit = 10) {
  const emails = await prisma.email.findMany({
    where: { userId },
    select: { sender: true },
  });

  const contactCounts = {};
  emails.forEach((email) => {
    if (email.sender) {
      contactCounts[email.sender] = (contactCounts[email.sender] || 0) + 1;
    }
  });

  return Object.entries(contactCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([sender, count]) => ({ sender, count }));
}

export async function getEmailTrends(userId) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const emails = await prisma.email.findMany({
    where: {
      userId,
      receivedAt: {
        gte: thirtyDaysAgo,
      },
    },
    select: { receivedAt: true },
  });

  const dailyCounts = {};
  emails.forEach((email) => {
    if (email.receivedAt) {
      const date = email.receivedAt.toISOString().split("T")[0];
      dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    }
  });

  return dailyCounts;
}

export async function getProductivityMetrics(userId) {
  const emails = await prisma.email.findMany({
    where: { userId },
    select: {
      receivedAt: true,
      unread: true,
      starred: true,
      category: true,
    },
  });

  const totalEmails = emails.length;
  const unreadEmails = emails.filter((e) => e.unread).length;
  const starredEmails = emails.filter((e) => e.starred).length;
  
  const categoryCount = {};
  emails.forEach((email) => {
    const cat = email.category || "UNCATEGORIZED";
    categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  });

  return {
    totalEmails,
    unreadEmails,
    starredEmails,
    readRate: totalEmails > 0 ? Math.round(((totalEmails - unreadEmails) / totalEmails) * 100) : 0,
    categoryBreakdown: categoryCount,
  };
}