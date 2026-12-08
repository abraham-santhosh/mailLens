import { answerSchema, replySchema, searchSchema } from "../services/aiSchemas.js";
import { createHash } from "node:crypto";
import prisma from "../prisma/prisma.js";
import { reserveBudget } from "../services/aiBudget.js";
import { connectBriefingGmail } from "../services/briefingGmail.js";
import { getEmailThread, getSingleEmail, listEmails } from "../services/gmailService.js";
import { syncUser } from "../services/syncService.js";
import { askAI, emailContext, isNonemptyText, isText, publicError } from "../services/aiService.js";
import {
  analyzeInboxPreviews, analyzeMessages, briefingTime, cachedAIResult,
  sourceMessages, syncedInbox,
} from "../services/aiResults.js";

async function threadContext(accessToken, email) {
  if (!email.threadId) return [email];
  const messages = await getEmailThread(accessToken, email.threadId);
  if (messages.some(message => message.id === email.id)) return messages;
  return [email, ...messages];
}

function messageKey(messages) {
  const ids = messages.map(message => message.id).join(",");
  return createHash("sha256").update(ids).digest("hex");
}

export function aiRoute(handler, { meter = false } = {}) {
  return async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const user = await syncUser(req.accessToken);
      if (meter && process.env.NODE_ENV === "production" && !await reserveBudget(`user:${user.id}`, [4, 1, 30, 1])) {
        throw publicError(429, "Your AI request allowance is temporarily used up. Try again later.");
      }
      const result = await handler(req, user);
      res.json(result);
    } catch (error) {
      const status = Number(error.status || error.response?.status);
      if (status === 401) return res.status(401).json({ error: "Sign in to Gmail again." });
      if (status === 404) return res.status(404).json({ error: error.message === "Hex case not found." ? error.message : "Email not found." });
      if ([400, 429, 503].includes(status)) return res.status(status).json({ error: error.message });
      console.warn("MailLens AI request failed.", status || error.code || error.name);
      res.status(500).json({ error: "MailLens couldn't complete the request. Try again." });
    }
  };
}

export async function getInsights(req, user) {
  const email = await getSingleEmail(req.accessToken, req.params.emailId);
  const messages = req.body?.thread === true ? await threadContext(req.accessToken, email) : [email];
  return cachedAIResult(user.id, `insights:${messageKey(messages)}`, () => analyzeMessages(messages));
}

export async function getReply(req, user) {
  const { tone } = req.body ?? {};
  if (!["professional", "friendly", "direct", "formal"].includes(tone)) {
    throw publicError(400, "Choose a reply tone.");
  }
  const email = await getSingleEmail(req.accessToken, req.params.emailId);
  const messages = await threadContext(req.accessToken, email);
  return cachedAIResult(user.id, `reply:${email.id}:${messageKey(messages)}:${tone}`, () =>
    askAI('Draft a reply to the selected message using the conversation and requested tone. Use placeholders for missing details and avoid promising actions without evidence. Return {"reply":"editable plain text draft"}.',
      { tone, replyTo: email.id, messages: messages.map(message => emailContext(message, messages.length > 1 ? 1400 : 3200)) }, value => isNonemptyText(value?.reply), replySchema));
}

async function findRelevantEmails(accessToken, question, history = []) {
  const { query } = await askAI(
    'Translate the latest request into one Gmail search query. Return {"query":"Gmail search syntax"}. Use keywords, OR alternatives, relative dates, and documented search operators. Prefer 1-3 discriminating terms. Interpret follow-up questions using history. Use in:inbox newer_than:7d for a recent inbox overview, in:sent newer_than:30d for messages awaiting replies, and a broad OR search for deadlines. Exclude spam and trash. Do not use made-up sender addresses.',
    { question, history, today: new Date().toISOString().slice(0, 10) },
    value => isNonemptyText(value?.query) && value.query.length <= 500, searchSchema);

  const { emails } = await listEmails(accessToken, { q: query, maxResults: 25 });
  return { query, emails };
}

function requestQuestion(req) {
  const question = req.body?.question;
  if (!isNonemptyText(question) || question.length > 1000) {
    throw publicError(400, "Enter a question or search under 1,000 characters.");
  }
  return question.trim();
}

export async function searchInbox(req) {
  const { query, emails } = await findRelevantEmails(req.accessToken, requestQuestion(req));
  return { query, emails: emails.map(({ id, from, subject, snippet }) => ({ id, from, subject, snippet })) };
}

export async function chatInbox(req) {
  const question = requestQuestion(req);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6)
    .filter(turn => ["user", "assistant"].includes(turn?.role) && isText(turn.text))
    .map(turn => ({ role: turn.role, text: turn.text.slice(0, 1600) })) : [];
  const { emails } = await findRelevantEmails(req.accessToken, question, history);
  if (!emails.length) return { answer: "I couldn't find matching emails. Try including a sender, topic, or date range.", sources: [] };

  const threads = [...new Map(emails.map(email => [email.threadId || email.id, email])).values()].slice(0, 7);
  const conversations = await Promise.all(threads.map(async email => {
    try {
      return email.threadId ? await getEmailThread(req.accessToken, email.threadId, 4) : [email];
    } catch (error) {
      if (error.status === 404) return [email];
      throw error;
    }
  }));

  const messages = conversations.flat();
  const { answer, sourceIds } = await askAI(
    'Answer the latest question using only the retrieved email evidence. Use SENT labels to distinguish the mailbox owner’s messages. For unanswered messages, check the later replies in each supplied thread and call out the limited search coverage. If evidence is missing, say so. Return {"answer":"plain text answer","sourceIds":["id for each email cited"]}.',
    { question, history, conversations: conversations.map(thread => thread.map(message => { const context = emailContext(message); return { ...context, text: context.text.slice(0, 1200) }; })) },
    value => isNonemptyText(value?.answer) && Array.isArray(value.sourceIds), answerSchema);
  return { answer, sources: sourceMessages(messages, sourceIds) };
}

export async function connectGmail(req, user) {
  if (req.get("Origin") !== process.env.REDIRECT_URI || req.get("X-Requested-With") !== "XMLHttpRequest") {
    throw publicError(400, "Connect Gmail from the MailLens dashboard.");
  }
  const code = req.body?.code;
  if (!isNonemptyText(code) || code.length > 2048) throw publicError(400, "Missing Google authorization code.");
  await connectBriefingGmail(code, user);
  return { offlineConnected: true };
}

export async function disconnectGmail(_req, user) {
  await prisma.user.update({ where: { id: user.id }, data: { refreshToken: null } });
  return { offlineConnected: false };
}

export async function getWorkspace(_req, user) {
  const preference = await prisma.aiPreference.findUnique({ where: { userId: user.id } });
  const inbox = await syncedInbox(user.id);
  const rows = await prisma.aiResult.findMany({
    where: { userId: user.id, key: { in: inbox.map(email => `preview:${email.gmailId}`) } },
  });
  const insights = new Map(rows.map(({ key, result }) => [key, result]));
  const analyzed = inbox.flatMap(email => {
    const result = insights.get(`preview:${email.gmailId}`);
    return result ? [{ id: email.gmailId, subject: email.subject, ...result }] : [];
  });
  analyzed.sort((a, b) => ["high", "normal", "low"].indexOf(a.priority) - ["high", "normal", "low"].indexOf(b.priority));
  const latest = preference?.briefingEnabled ? await prisma.aiResult.findFirst({
    where: { userId: user.id, key: { startsWith: "briefing:" } },
    orderBy: { key: "desc" },
  }) : null;
  return { preference, analyzed, briefing: latest?.result ?? null, offlineConnected: Boolean(user.refreshToken?.startsWith("v1.")) };
}

export async function updatePreference(req, user) {
  const { backgroundEnabled, briefingEnabled, briefingTime: time, timezone } = req.body ?? {};
  if (typeof backgroundEnabled !== "boolean" || typeof briefingEnabled !== "boolean"
    || !isText(time) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    || !isNonemptyText(timezone) || timezone.length > 100) {
    throw publicError(400, "Enter a valid briefing time and timezone.");
  }

  try {
    briefingTime(new Date(), timezone);
  } catch {
    throw publicError(400, "Enter an IANA timezone, such as Asia/Kolkata.");
  }

  const settings = { backgroundEnabled, briefingEnabled, briefingTime: time, timezone, nextCheckAt: new Date() };
  const preference = await prisma.aiPreference.upsert({
    where: { userId: user.id }, create: { userId: user.id, ...settings }, update: settings,
  });
  if (backgroundEnabled && process.env.RUN_AI_WORKER !== "false") void analyzeInboxPreviews(user.id).catch(error => {
    console.warn("MailLens inbox analysis will retry.", error.status || error.code || error.name);
  });
  return preference;
}
