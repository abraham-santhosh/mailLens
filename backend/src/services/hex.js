import { createHash } from "node:crypto";
import { google } from "googleapis";
import prisma from "../prisma/prisma.js";
import { reserveBudget } from "./aiBudget.js";
import { getOAuth2Client } from "../config/gmail.js";
import { getOfflineGmailToken } from "./briefingGmail.js";
import { getEmailThread, getSingleEmail, listEmails } from "./gmailService.js";
import { askAI, emailContext, isNonemptyText, publicError } from "./aiService.js";
import { sourceMessages } from "./aiResults.js";

const string = { type: "string" };
const strings = { type: "array", items: string };
const shape = properties => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const querySchema = shape({ query: string, alternate: string });
const planSchema = shape({
  title: string, summary: string, amount: string, dueDate: string, reference: string,
  sourceIds: strings, replyTo: string, draft: string, checklist: strings, reminder: string,
});
const addressPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const outboundIdFor = id => `<hex.${createHash("sha256").update(id).digest("hex")}@maillens.local>`;
const messageIdPattern = /^<[^<>\s]+@[^<>\s]+>$/;
const cleanTitle = text => text.replace(/[\r\n]+/g, " ").trim().slice(0, 240);

function caseId(req, user) {
  return { id: req.params.id, userId: user.id };
}

function requestedDue(req, item) {
  const value = req.body?.due;
  if (value == null || value === "") return item.dueAt;
  const date = typeof value === "string" && currentDue(value);
  if (!date) throw publicError(400, "Choose a valid follow-up date.");
  return date;
}

async function ownCase(req, user) {
  const item = await prisma.hexCase.findFirst({ where: caseId(req, user) });
  if (!item) throw publicError(404, "Hex case not found.");
  return item;
}

function currentDue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T23:59:59.999Z");
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function cleanupSender(goal) {
  return goal.match(/^(?:(?:which\s+(?:all\s+)?are\s+(?:the\s+)?|(?:find|show|list)\s+(?:me\s+)?(?:all\s+)?(?:the\s+)?))([\w.@+-]+)\s+(?:e-?mails|messages)\s+and\s+(?:delete|trash|move to trash)(?:\s+them)?[.!?]*$/i)?.[1]
    || goal.match(/^(?:delete|trash|move to trash)\s+(?:all\s+)?(?:the\s+)?(?:e-?mails|messages)\s+from\s+([\w.@+-]+)[.!?]*$/i)?.[1]
    || goal.match(/^(?:delete|trash|move to trash)\s+(?:all\s+)?(?:the\s+)?([\w.@+-]+)\s+(?:e-?mails|messages)[.!?]*$/i)?.[1];
}

const mailboxActions = {
  trash: { label: "Move to Trash", filter: "-in:sent" },
  archive: { label: "Archive", filter: "in:inbox", removeLabelIds: ["INBOX"] },
  read: { label: "Mark as read", filter: "is:unread", removeLabelIds: ["UNREAD"] },
  unread: { label: "Mark as unread", filter: "is:read", addLabelIds: ["UNREAD"] },
  star: { label: "Star", filter: "-is:starred", addLabelIds: ["STARRED"] },
  unstar: { label: "Remove stars", filter: "is:starred", removeLabelIds: ["STARRED"] },
};

function requestedAction(goal) {
  if (/\b(?:do not|don.t|never|except|unless|without|but not)\b/i.test(goal)) return null;
  const text = goal.replace(/^(?:please |(?:can|could|would) you )+/i, "");
  if (/^(?:delete|trash|move to trash)\b|\band (?:delete|trash) them[.!?]*$/i.test(text)) return "trash";
  if (/^archive\b/i.test(text)) return "archive";
  if (/^unstar\b/i.test(text)) return "unstar";
  if (/^star\b/i.test(text)) return "star";
  const mark = text.match(/^mark\b.*?\bas (unread|read)\b/i);
  return mark?.[1].toLowerCase() || null;
}

const filler = new Set("about all and any are as can could did do does email emails find for from had has have help how i in is it latest list mail mark me message messages my of on please read search send show tell that the their them there these this those to unread was were what when where which who why will with would you your archive delete trash move star unstar".split(" "));

function keywordQuery(goal) {
  const quoted = goal.match(/"([^"\r\n]{2,100})"/)?.[1];
  if (quoted) return `"${quoted}"`;
  const terms = [...new Set((goal.match(/[\p{L}\p{N}][\p{L}\p{N}.@-]*/gu) || [])
    .map(word => word.replace(/[.-]+$/, ""))
    .filter(word => word.length > 1 && !filler.has(word.toLowerCase())))].slice(0, 6);
  return terms.length ? terms.map(word => `"${word}"`).join(" ") : "";
}

function searchOnly(emails, message) {
  return { searchOnly: true, message, sources: emails.slice(0, 12).map(({ id, subject, snippet }) => ({ id, subject, snippet })) };
}

async function previewAction(req, user, goal, action, query, sender = "") {
  const definition = mailboxActions[action];
  const { emails, nextPageToken } = await listEmails(req.accessToken, {
    q: `${query} ${definition.filter} -in:trash -in:spam -in:drafts`, maxResults: 25,
  });
  const candidates = emails.filter(email => !email.labels?.some(label =>
    ["DRAFT", "SPAM", "TRASH"].includes(label) || (action === "trash" && label === "SENT")));
  if (!candidates.length) return { empty: true, message: "No eligible messages matched. Try a sender, subject, or date." };
  return prisma.hexCase.create({ data: {
    userId: user.id, goal, status: "cleanup", threads: {},
    plan: { kind: "cleanup", action, label: definition.label, sender, more: Boolean(nextPageToken),
      messages: candidates.map(({ id, from, fromEmail, subject }) => ({ id, from, fromEmail: fromEmail || "", subject })) },
  } });
}

export async function trashCase(req, user) {
  const item = await ownCase(req, user);
  const ids = req.body?.ids;
  if (item.plan.kind !== "cleanup" || req.body?.approved !== true || !Array.isArray(ids)
    || !ids.length || ids.length > 25 || new Set(ids).size !== ids.length
    || !ids.every(id => item.plan.messages.some(message => message.id === id))) {
    throw publicError(400, "Select and approve only messages from the cleanup preview.");
  }
  if (item.status === "cleaned") return item;
  const claim = await prisma.hexCase.updateMany({ where: { ...caseId(req, user), status: "cleanup" },
    data: { status: "trashing" } });
  if (!claim.count) return ownCase(req, user);
  const gmail = google.gmail({ version: "v1", auth: getOAuth2Client(req.accessToken) });
  const action = item.plan.action || "trash";
  const { addLabelIds, removeLabelIds } = mailboxActions[action];
  const moved = [];
  const failed = [];
  for (const id of ids) {
    try {
      if (action === "trash") {
        await gmail.users.messages.trash({ userId: "me", id }, { retry: false, timeout: 8_000 });
      } else {
        await gmail.users.messages.modify({ userId: "me", id, requestBody: { addLabelIds, removeLabelIds } },
          { retry: false, timeout: 8_000 });
      }
      moved.push(id);
    } catch {
      failed.push(id);
    }
  }
  return prisma.hexCase.update({ where: { id: item.id },
    data: { status: "cleaned", plan: { ...item.plan, moved, failed } } });
}

export async function investigate(req, user) {
  const goal = typeof req.body?.goal === "string" ? req.body.goal.trim() : "";
  if (!goal || goal.length > 1000) throw publicError(400, "Enter a goal under 1,000 characters.");
  const history = Array.isArray(req.body?.history) ? req.body.history.filter(turn => typeof turn?.text === "string").slice(-6) : [];
  const keyword = keywordQuery(goal) || keywordQuery(history.filter(turn => turn.role === "user").at(-1)?.text || "");
  if (req.body?.searchOnly === true) {
    if (!keyword) return { empty: true, message: "Enter a sender, subject, or order number to search for." };
    const from = goal.match(/\bfrom\s+([\w.@+-]+)[.!?]*$/i)?.[1];
    const result = await listEmails(req.accessToken, { q: from ? `from:"${from}"` : keyword, maxResults: 12 });
    return searchOnly(result.emails, result.emails.length ? "Matching emails" : "No messages matched. Try fewer words or the exact subject.");
  }

  const sender = cleanupSender(goal);
  const action = requestedAction(goal) || (sender ? "trash" : null);
  if (sender && action === "trash") return previewAction(req, user, goal, action, `from:"${sender}"`, sender);

  const senderFilter = goal.match(/\bfrom\s+([\w.@+-]+)[.!?]*$/i)?.[1];
  if (action && senderFilter) return previewAction(req, user, goal, action, `from:"${senderFilter}"`, senderFilter);
  if (!keyword) return { empty: true, message: "What email should Hex look for? Include a sender, subject, order number, or date." };

  if (/^(?:find|show|list|search)\b/i.test(goal) && senderFilter && !action) {
    const result = await listEmails(req.accessToken, { q: `from:"${senderFilter}"`, maxResults: 12 });
    return searchOnly(result.emails, result.emails.length ? "Matching emails" : "No messages matched that sender.");
  }

  let aiAvailable = process.env.NODE_ENV !== "production" || await reserveBudget(`user:${user.id}`, [4, 1, 30, 1]);
  const { query, alternate } = aiAvailable ? await askAI(
    "Translate the goal into Gmail searches. Return query and alternate. Search for distinctive product, company or reservation words. The alternate should be a broader search for the same issue and related emails. For refunds search receipt, return and refund wording separately using Gmail OR braces where useful. Avoid a made-up sender or date.",
    { goal, history }, value => isNonemptyText(value?.query) && value.query.length <= 400
      && typeof value.alternate === "string" && value.alternate.length <= 400, querySchema, { localTimeoutMs: 55_000 }).catch(error => {
    if (error.status !== 503) throw error;
    aiAvailable = false;
    return { query: keyword, alternate: "" };
  }) : { query: keyword, alternate: "" };
  if (action) return previewAction(req, user, goal, action, query);
  const results = await Promise.all([...new Set([query, alternate].filter(Boolean))].map(q => listEmails(req.accessToken, { q, maxResults: 12 })));
  let found = results.flatMap(result => result.emails);
  if (!found.length && keyword !== query && keyword !== alternate) {
    found = (await listEmails(req.accessToken, { q: keyword, maxResults: 12 })).emails;
  }
  const matchesById = [...new Map(found.map(email => [email.id, email])).values()];
  if (!aiAvailable) return searchOnly(matchesById, matchesById.length
    ? "AI analysis is unavailable. Here are Gmail matches you can open."
    : "AI analysis is unavailable and the keyword search found no matches. Try a sender or exact subject.");
  const candidates = [...new Map(found.map(email => [email.threadId || email.id, email])).values()].slice(0, 6);
  if (!candidates.length) return { empty: true, message: "No matching email found. Try adding the merchant, item, order number, or a date." };
  const batches = await Promise.all(candidates.map(email => email.threadId
    ? getEmailThread(req.accessToken, email.threadId, 3).catch(error => {
      if (error.status === 404) return [];
      throw error;
    }) : getSingleEmail(req.accessToken, email.id).then(message => [message])));
  const messages = batches.flat().filter(email => !email.labelIds?.some(label => ["SPAM", "TRASH"].includes(label)));
  if (!messages.length) return { empty: true, message: "Hex couldn't retrieve the matching emails." };
  const context = messages.map(email => emailContext(email, 850));
  const plan = await askAI(
    "Investigate the user's goal using supplied email evidence only. Return a short title and factual summary, amount and reference when stated, dueDate as YYYY-MM-DD only if fully supported, sourceIds of relevant messages, and a short checklist and reminder when actionable. For a useful follow-up, put the ID of a relevant received message in replyTo and write a plain-text reply referencing the evidence. Use empty strings for unavailable fields and empty arrays for unavailable lists. If the requested action requires a website, payment, deletion, sharing, or any access beyond these email tools, explain what the user can do and never claim it was done. Do not choose spam, a no-reply sender, the mailbox owner or a message unrelated to the goal.",
    { goal, history, mailboxOwner: user.email, messages: context },
    value => isNonemptyText(value?.title) && isNonemptyText(value?.summary)
      && ["amount", "dueDate", "reference", "replyTo", "draft", "reminder"].every(key => typeof value[key] === "string")
      && [value.checklist, value.sourceIds].every(items => Array.isArray(items) && items.every(item => typeof item === "string")), planSchema, { localTimeoutMs: 90_000 }).catch(error => {
    if (error.status !== 503) throw error;
    return null;
  });
  if (!plan) return searchOnly(matchesById, "Hex found matching mail. AI analysis timed out or is unavailable, so open the sources below.");
  const target = messages.find(email => email.id === plan.replyTo && !email.labelIds?.includes("SENT"));
  const to = target?.from?.email;
  const reply = target?.threadId && messageIdPattern.test(target.internetMessageId) && addressPattern.test(to || "")
    && to.toLowerCase() !== user.email.toLowerCase() && !/^no[._-]?reply@/i.test(to) && plan.draft.trim()
    ? { to, subject: /^re:/i.test(target.subject) ? cleanTitle(target.subject) : "Re: " + cleanTitle(target.subject),
      body: plan.draft.trim().slice(0, 6000), messageId: target.id, threadId: target.threadId }
    : null;
  const matches = new Set([...plan.sourceIds, ...(reply ? [reply.messageId] : [])]);
  const evidence = messages.filter(email => matches.has(email.id));
  if (!evidence.length) return searchOnly(matchesById, "Hex found possible matches but could not verify an answer. Try a more specific detail or open the emails below.");
  const threads = Object.fromEntries([...new Set(evidence.map(email => email.threadId).filter(Boolean))].map(id => [
    id, messages.filter(email => email.threadId === id).map(email => email.id),
  ]));
  return prisma.hexCase.create({ data: {
    userId: user.id, goal, threads, dueAt: currentDue(plan.dueDate),
    plan: { title: cleanTitle(plan.title), summary: plan.summary, amount: plan.amount, reference: plan.reference,
      checklist: plan.checklist.slice(0, 8), reminder: plan.reminder, sources: sourceMessages(evidence, [...matches]), reply },
  } });
}

export async function listCases(req, user) {
  const offlineConnected = Boolean(user.refreshToken?.startsWith("v1."));
  let checkedWithErrors = false;
  if (req.query?.check === "1" && !offlineConnected) {
    const batch = await prisma.$queryRaw`
      WITH due AS (
        SELECT id FROM "HexCase"
        WHERE "userId" = ${user.id} AND status IN ('waiting', 'responded', 'sending')
          AND "nextCheckAt" <= CURRENT_TIMESTAMP
        ORDER BY "nextCheckAt" LIMIT 3 FOR UPDATE SKIP LOCKED
      )
      UPDATE "HexCase" c SET "nextCheckAt" = CURRENT_TIMESTAMP + INTERVAL '2 minutes'
      FROM due WHERE c.id = due.id RETURNING c.*
    `;
    const checks = await Promise.allSettled(batch.map(item => checkCase(item, req.accessToken)));
    checkedWithErrors = checks.some(check => check.status === "rejected");
  }
  const cases = await prisma.hexCase.findMany({
    where: { userId: user.id, status: { in: ["waiting", "responded", "sending", "resolved"] } },
    orderBy: { createdAt: "desc" }, take: 100,
  });
  return { cases: cases.map(item => ({ ...item, overdue: Boolean(item.dueAt && item.dueAt.getTime() < Date.now()) })),
    offlineConnected, checkedWithErrors };
}

export async function trackCase(req, user) {
  const item = await ownCase(req, user);
  if (item.status !== "draft") return item;
  await prisma.hexCase.updateMany({ where: { ...caseId(req, user), status: "draft" },
    data: { status: "waiting", dueAt: requestedDue(req, item), nextCheckAt: new Date() } });
  return ownCase(req, user);
}

export async function resolveCase(req, user) {
  await prisma.hexCase.updateMany({ where: { ...caseId(req, user), status: { in: ["waiting", "responded"] } },
    data: { status: "resolved" } });
  return ownCase(req, user);
}

export async function sendCase(req, user) {
  const item = await ownCase(req, user);
  if (req.body?.approved !== true || !item.plan.reply) throw publicError(400, "Review the recipient and draft, then approve sending.");
  if (item.status !== "draft") return item;
  const dueAt = requestedDue(req, item);
  const { to, subject, body, messageId, threadId } = item.plan.reply;
  const isNew = item.plan.reply.mode === "new";
  const target = isNew ? null : await getSingleEmail(req.accessToken, messageId);
  if (!addressPattern.test(user.email) || !addressPattern.test(to) || (target && (target.threadId !== threadId || target.from?.email !== to || !messageIdPattern.test(target.internetMessageId)))) {
    throw publicError(400, "The original message changed. Investigate again before sending.");
  }
  const claim = await prisma.hexCase.updateMany({ where: { ...caseId(req, user), status: "draft" }, data: { status: "sending", dueAt } });
  if (!claim.count) return ownCase(req, user);

  const outboundId = outboundIdFor(item.id);
  const headers = [
    "From: " + user.email, "To: " + to, "Subject: =?UTF-8?B?" + Buffer.from(subject).toString("base64") + "?=",
    "Message-ID: " + outboundId,
    ...(target ? ["In-Reply-To: " + target.internetMessageId, "References: " + target.internetMessageId] : []),
    "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64",
  ];
  const encodedBody = Buffer.from(body).toString("base64").match(/.{1,76}/g).join("\r\n");
  let sent;
  try {
    const gmail = google.gmail({ version: "v1", auth: getOAuth2Client(req.accessToken) });
    ({ data: sent } = await gmail.users.messages.send({
      userId: "me", requestBody: { raw: Buffer.from(headers.join("\r\n") + "\r\n\r\n" + encodedBody).toString("base64url"), ...(threadId ? { threadId } : {}) },
    }, { retry: false, timeout: 15_000 }));
  } catch (error) {
    const status = Number(error.response?.status || error.status);
    if ([400, 401, 403, 404, 429].includes(status)) {
      await prisma.hexCase.updateMany({ where: { ...caseId(req, user), status: "sending" }, data: { status: "draft" } });
      throw publicError(400, "Gmail rejected the send. Check the connection and review the draft again.");
    }
    throw publicError(503, "Gmail did not confirm delivery. Check Sent in Gmail before attempting another follow-up.");
  }
  return prisma.hexCase.update({ where: { id: item.id }, data: { status: "waiting", dueAt, nextCheckAt: new Date(),
    ...(sent?.threadId ? { threads: { ...item.threads, [sent.threadId]: [...(item.threads[sent.threadId] || []), ...(sent.id ? [sent.id] : [])] } } : {}) } });
}

async function checkCase(item, token) {
  const entries = Object.entries(item.threads);
  const threads = await Promise.all(entries.map(([id]) => getEmailThread(token, id, 15).catch(error => {
    if (error.status === 404) return [];
    throw error;
  })));
  if (item.status === "sending" && !entries.length && item.plan.reply?.mode === "new") {
    const { emails } = await listEmails(token, { q: `in:sent rfc822msgid:${outboundIdFor(item.id).slice(1, -1)}`, maxResults: 1 });
    const found = emails[0];
    if (found?.threadId) await prisma.hexCase.updateMany({
      where: { id: item.id, status: "sending" }, data: { status: "waiting", threads: { [found.threadId]: [found.id] } },
    });
    return;
  }
  if (item.status === "sending") {
    if (!threads.flat().some(message => message.labelIds?.includes("SENT") && message.internetMessageId === outboundIdFor(item.id))) return;
    await prisma.hexCase.updateMany({ where: { id: item.id, status: "sending", nextCheckAt: item.nextCheckAt },
      data: { status: "waiting" } });
  }
  const knownUpdates = new Set(item.updates.map(update => update.id));
  const updates = threads.flatMap((messages, index) => {
    const seen = new Set(entries[index][1]);
    return messages.filter(message => !seen.has(message.id) && !knownUpdates.has(message.id)
      && !message.labelIds?.some(label => ["SENT", "DRAFT", "SPAM", "TRASH"].includes(label))
      && message.internalDate >= item.createdAt.getTime())
      .map(message => ({ id: message.id, subject: message.subject, from: message.from?.email, snippet: message.snippet }));
  });
  if (updates.length) await prisma.hexCase.updateMany({
    where: { id: item.id, status: { in: ["waiting", "responded"] }, nextCheckAt: item.nextCheckAt },
    data: { status: "responded", updates: [...item.updates, ...updates].slice(-30) },
  });
}

export async function refreshCase(req, user) {
  const item = await ownCase(req, user);
  if (["waiting", "responded", "sending"].includes(item.status)) await checkCase(item, req.accessToken);
  return ownCase(req, user);
}

export function startHexTracking({ keepAlive = false } = {}) {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      const batch = await prisma.$queryRaw`
        WITH due AS (
          SELECT c.id FROM "HexCase" c JOIN "User" u ON u.id = c."userId"
          WHERE c.status IN ('waiting', 'responded', 'sending') AND c."nextCheckAt" <= CURRENT_TIMESTAMP
            AND u."refreshToken" IS NOT NULL
          ORDER BY c."nextCheckAt" LIMIT 10 FOR UPDATE OF c SKIP LOCKED
        )
        UPDATE "HexCase" c SET "nextCheckAt" = CURRENT_TIMESTAMP + INTERVAL '5 minutes'
        FROM due WHERE c.id = due.id RETURNING c.*
      `;
      const tokens = new Map();
      for (const item of batch) {
        try {
          if (!tokens.has(item.userId)) tokens.set(item.userId, await getOfflineGmailToken(item.userId));
          const token = tokens.get(item.userId);
          if (token) await checkCase(item, token);
        } catch (error) {
          console.warn("Hex case check will retry.", error.status || error.code || error.name);
        }
      }
    } catch (error) {
      console.warn("Hex tracking will retry.", error.code || error.name);
    } finally { running = false; }
  }
  const timer = setInterval(tick, 30_000);
  if (!keepAlive) timer.unref();
  void tick();
}
