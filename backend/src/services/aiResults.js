import { briefingSchema, insightsSchema, previewsSchema } from "./aiSchemas.js";
import prisma from "../prisma/prisma.js";
import { askAI, emailContext, hasAIProvider, insightsFormat, isNonemptyText, validInsights } from "./aiService.js";

import { getLiveBriefingEmails } from "./briefingGmail.js";

const inProgress = new Map();

export async function readAIResult(userId, key) {
  const entry = await prisma.aiResult.findUnique({ where: { userId_key: { userId, key } } });
  return entry?.result ?? null;
}

export async function cachedAIResult(userId, key, generate) {
  const runId = JSON.stringify([userId, key]);
  if (!inProgress.has(runId)) {
    const run = (async () => {
      const saved = await readAIResult(userId, key);
      if (saved) return saved;

      const result = await generate();
      await prisma.aiResult.upsert({
        where: { userId_key: { userId, key } },
        create: { userId, key, result },
        update: { result },
      });
      return result;
    })().finally(() => inProgress.delete(runId));

    inProgress.set(runId, run);
  }
  return inProgress.get(runId);
}

export function analyzeMessages(messages) {
  return askAI("Analyze the supplied email or conversation for the mailbox owner. " + insightsFormat,
    { messages: messages.map(message => emailContext(message, messages.length > 1 ? 1400 : 3200)) }, value => validInsights(value)
      && value.actions.every(action => messages.some(message => message.id === action.sourceId)), insightsSchema);
}

const previewRuns = new Set();

export async function analyzeInboxPreviews(userId) {
  if (!hasAIProvider() || previewRuns.has(userId)) return;
  previewRuns.add(userId);

  try {
    const preference = await prisma.aiPreference.findUnique({ where: { userId } });
    if (!preference?.backgroundEnabled) return;
    const inbox = await syncedInbox(userId);
    const saved = await prisma.aiResult.findMany({
      where: { userId, key: { in: inbox.map(email => `preview:${email.gmailId}`) } },
      select: { key: true },
    });
    const analyzed = new Set(saved.map(entry => entry.key));
    const pending = inbox.filter(email => !analyzed.has(`preview:${email.gmailId}`)).slice(0, 4);
    if (!pending.length) return;

    // A local CPU model finishes isolated, short requests more reliably than a nested batch.
    if (process.env.OLLAMA_MODEL?.trim()) {
      const email = pending[0];
      await cachedAIResult(userId, `preview:${email.gmailId}`,
        () => analyzeMessages([{ ...email, id: email.gmailId }]));
      return;
    }

    const inputs = pending.map(email => emailContext(email, 600));
    const { emails } = await askAI('Analyze each preview independently. Return {"emails":[{"id":"input message id","insights":{...}}]} with one entry per message. ' + insightsFormat,
      { messages: inputs }, value => Array.isArray(value?.emails)
        && value.emails.length === inputs.length
        && inputs.every(input => value.emails.filter(row => row?.id === input.id && validInsights(row.insights)).length === 1), previewsSchema);

    await prisma.aiResult.createMany({
      data: emails.map(({ id, insights }) => ({ userId, key: `preview:${id}`, result: insights })),
      skipDuplicates: true,
    });
  } finally {
    previewRuns.delete(userId);
  }
}

export function syncedInbox(userId, extra = {}) {
  return prisma.email.findMany({
    where: { userId, labels: { has: "INBOX" }, ...extra },
    select: { gmailId: true, threadId: true, sender: true, subject: true, snippet: true, labels: true, receivedAt: true, unread: true },
    orderBy: { receivedAt: "desc" },
    take: 30,
  });
}

export function briefingTime(now, timezone) {
  const fields = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${fields.year}-${fields.month}-${fields.day}`, time: `${fields.hour}:${fields.minute}` };
}

export function generateBriefing(preference, now = new Date()) {
  const local = briefingTime(now, preference.timezone);
  if (!preference.briefingEnabled || local.time < preference.briefingTime) return null;

  return cachedAIResult(preference.userId, `briefing:${local.date}`, async () => {
    const live = await getLiveBriefingEmails(preference.userId);
    const inbox = live ?? await syncedInbox(preference.userId, {
      receivedAt: { gte: new Date(now.getTime() - 86_400_000) },
    });
    if (!inbox.length) return { date: local.date, overview: live ? "No inbox messages arrived in the last day." : "No recently synced inbox messages.", sources: [] };
    const { overview, sourceIds } = await askAI(
      'Write a concise daily inbox briefing. Highlight important updates, actions and stated deadlines. Qualify uncertainties and distinguish message receipt from event dates. Return {"overview":"plain text briefing","sourceIds":["id of a cited message"]}.',
      { messages: inbox.map(email => emailContext(email, 500)) }, value => isNonemptyText(value?.overview) && Array.isArray(value.sourceIds), briefingSchema);
    return { date: local.date, overview, sources: sourceMessages(inbox, sourceIds) };
  });
}

export function sourceMessages(messages, ids) {
  return messages.filter(email => ids.includes(email.gmailId || email.id))
    .map(email => ({ id: email.gmailId || email.id, subject: email.subject, from: email.sender || email.from }));
}

export function startBriefingScheduler({ keepAlive = false } = {}) {
  let running = false;
  async function tick() {
    if (running || !hasAIProvider()) return;
    running = true;
    try {
      const now = new Date();
      // Claims are short, shared leases. Another worker can recover after a restart.
      const preferences = await prisma.$queryRaw`
        WITH due AS (
          SELECT "userId" FROM "AiPreference"
          WHERE ("briefingEnabled" OR "backgroundEnabled") AND "nextCheckAt" <= CURRENT_TIMESTAMP
          ORDER BY "nextCheckAt", "userId" LIMIT 24 FOR UPDATE SKIP LOCKED
        )
        UPDATE "AiPreference" AS pref
        SET "nextCheckAt" = CURRENT_TIMESTAMP + INTERVAL '5 minutes'
        FROM due WHERE pref."userId" = due."userId"
        RETURNING pref.*
      `;
      for (let offset = 0; offset < preferences.length; offset += 4) {
        await Promise.allSettled(preferences.slice(offset, offset + 4).map(async preference => {
          try {
            await generateBriefing(preference, now);
            if (preference.backgroundEnabled) {
              await getLiveBriefingEmails(preference.userId, { onlyIfChanged: true });
              await analyzeInboxPreviews(preference.userId);
            }
          } catch (error) {
            console.warn("MailLens background AI will retry.", error.status || error.code || error.name);
          }
        }));
      }
    } catch (error) {
      console.warn("MailLens could not load briefing schedules.", error.code || error.name);
    } finally {
      running = false;
    }
  }

  const timer = setInterval(tick, 15_000);
  if (!keepAlive) timer.unref();
  void tick();
}
