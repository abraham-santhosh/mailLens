import { randomUUID } from "node:crypto";
import prisma from "../prisma/prisma.js";
import { askAI, isNonemptyText, publicError } from "./aiService.js";
import { getSingleEmail, listEmails } from "./gmailService.js";
import { investigate } from "./hex.js";

const address = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const schema = { type: "object", required: ["subject", "body"], properties: {
  subject: { type: "string" }, body: { type: "string" },
} };
const idPattern = /^[a-f0-9-]{36}$/i;
const clean = text => text.replace(/[\r\n]+/g, " ").trim();
const keyFor = id => "hexConversation:" + id;
const scoped = (userId, id) => ({ userId_key: { userId, key: keyFor(id) } });

const composeVerb = /^(?:send|write|compose|draft|email|mail|message|tell|thank)\b/i;

function composeState(recipient, body = "") {
  const message = body.trim().replace(/^["“]([\s\S]*)["”]$/, "$1");
  return {
    recipient: clean(recipient).replace(/^["“]|["”]$/g, "").replace(/^<|>$/g, ""),
    body: message, subject: /^(?:thank you|thanks)\b/i.test(message) ? "Thank you" : "",
  };
}

function parseCompose(goal) {
  const text = goal.replace(/^(?:hey hex[, ]*|please\s+|(?:can|could|would) you\s+)+/i, "").trim();
  if (!composeVerb.test(text)
    || /^(?:send|write|draft)\s+(?:it|that|this|them)\b/i.test(text)
    || /^tell\s+(?:me|us)\b/i.test(text)
    || /^(?:write|draft|compose)\s+(?:an?\s+|the\s+)?(?:reply|follow-up|summary)\b/i.test(text)) return null;

  const thank = text.match(/^thank\s+(.+?)(?:\s+for\s+(.+))?[.!?]*$/i);
  if (thank) return composeState(thank[1], thank[2] ? "Thank you for " + thank[2] : "Thank you!");

  const rest = text.replace(composeVerb, "").trim()
    .replace(/^(?:(?:an?|the)\s+)?(?:e-?mail|mail|message)\s+(?:to\s+)?/i, "").replace(/^to\s+/i, "");
  const explicit = rest.match(/^(.+?)(?:\s+(?:say(?:ing|ong|ng)?|that says|with the message)\s+|:\s*)([\s\S]+)$/i);
  if (explicit) return composeState(explicit[1], explicit[2]);

  // An address, a quoted name, or a common opening phrase provides a clear boundary.
  const inline = rest.match(/^(<[^<>\s]+>|[^\s<>]+@[^\s<>]+|"[^"]+"|“[^”]+”)\s+([\s\S]+)$/u)
    || rest.match(/^(.+?)\s+((?:thank\s+you|thanks|sorry|happy\s+birthday|congratulations|please|can\s+you|could\s+you|would\s+you|i\s+(?:am|will|wanted|can|need|appreciate)|we\s+(?:are|will|need))\b[\s\S]*)$/i);
  if (inline) return composeState(inline[1], inline[2]);

  if (!rest || /^(?:an? |the )?(?:email|mail|message|reply|follow-up)$/i.test(rest)) return composeState("");
  return composeState(rest.replace(/[!?]+$/, ""));
}

async function contactMatches(token, recipient, owner) {
  const name = recipient.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 80);
  if (!name) return [];
  const { emails } = await listEmails(token, { q: `{from:"${name}" to:"${name}"} -in:spam -in:trash`, maxResults: 16 });
  const records = await Promise.all(emails.map(email => getSingleEmail(token, email.id).catch(error => {
    if (error.status === 404) return null;
    throw error;
  })));
  const re = new RegExp("(?:^|\\s)" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:$|\\s)", "i");
  const matches = records.filter(Boolean).flatMap(record => [record.from, ...record.to, ...record.cc])
    .filter(contact => contact && address.test(contact.email) && contact.email.toLowerCase() !== owner.toLowerCase()
      && (re.test(contact.name || "") || contact.email.split("@")[0].toLowerCase() === name.toLowerCase()));
  return [...new Map(matches.map(contact => [contact.email.toLowerCase(), contact])).values()].slice(0, 8);
}

async function draftMessage(user, to, state) {
  if (!address.test(to)) throw publicError(400, "Enter a valid email address.");
  if (!state.body.trim()) return { compose: { ...state, to }, message: "What should the email say?" };
  const subject = clean(state.subject || state.body).slice(0, 140);
  const reply = { to, subject, body: state.body.trim().slice(0, 6000), mode: "new" };
  const result = await prisma.hexCase.create({ data: {
    userId: user.id, goal: "Compose a new email", threads: {},
    plan: { title: "New email", summary: "Review the message before sending.", sources: [], checklist: [], reply },
  } });
  return { ...result, compose: { ...state, to } };
}

async function composeTurn(req, user, goal, previous) {
  const fresh = parseCompose(goal);
  const state = previous?.compose;
  if (fresh) {
    if (!fresh.recipient) return { compose: fresh, message: "Who should receive the email? Enter a name or address." };
    if (address.test(fresh.recipient)) return draftMessage(user, fresh.recipient, fresh);
    const contacts = await contactMatches(req.accessToken, fresh.recipient, user.email).catch(error => {
      if (error.status === 401) throw error;
      return [];
    });
    return { compose: fresh, contacts, message: contacts.length
      ? `Choose the email address for ${fresh.recipient}.`
      : `I couldn't verify an address for ${fresh.recipient} from Gmail headers. Reply with their email address.` };
  }
  if (!state) return null;
  if (!state.recipient && !state.to && !address.test(goal)) return composeTurn(req, user, "Email " + goal, null);
  const providedAddress = goal.match(/^(?:(?:use|their email is|her email is|his email is)\s+)?([^\s<>]+@[^\s<>]+)$/i)?.[1];
  if (!state.to && providedAddress && address.test(providedAddress)) return draftMessage(user, providedAddress, state);
  if (!state.to && (/^the (?:first|second|third)\b/i.test(goal) || req.body?.contact)) {
    const selected = req.body?.contact || previous.contacts?.[
      /^the second/i.test(goal) ? 1 : /^the third/i.test(goal) ? 2 : 0
    ]?.email;
    if (previous.contacts?.some(contact => contact.email === selected)) return draftMessage(user, selected, state);
    return { ...previous, message: "Choose a listed address or enter the full email address." };
  }
  if (!state.to && /@/.test(goal)) return { ...previous, message: "Enter the full email address on its own." };
  if (state.to && !state.body && !/^(?:find|search|show|check|investigate)\b/i.test(goal)) {
    return draftMessage(user, state.to, { ...state, body: goal });
  }
  if (/^(?:send it|send that|go ahead|yes[,]? send)[.! ]*$/i.test(goal) && state.to && previous.status === "waiting") {
    return { ...previous, message: "This email was already sent. You can check for replies in Waiting for." };
  }
  const subject = goal.match(/^(?:change|set|make) (?:the )?subject (?:to|as)\s+([\s\S]+)$/i)?.[1];
  const body = goal.match(/^(?:change|set|make|replace) (?:the )?(?:body|message|email|draft) (?:to|with|say)\s+([\s\S]+)$/i)?.[1];
  if (state.to && (subject || body) && previous.status === "draft") {
    return draftMessage(user, state.to, { ...state, subject: subject || state.subject, body: body || state.body });
  }
  if (state.to && previous.status === "draft" && /^(?:make (?:it|the draft)|rewrite|rephrase|shorten|revise|add |remove |use a |try a |shorter\b)/i.test(goal)) {
    const reply = previous.plan.reply;
    if (/^(?:shorten it|make it shorter|shorter)[.! ]*$/i.test(goal)) {
      const sentence = reply.body.match(/[^.!?\n]+[.!?]*/)?.[0]?.trim();
      if (sentence && sentence.length < reply.body.trim().length) {
        return draftMessage(user, state.to, { ...state, subject: reply.subject, body: sentence });
      }
      return { ...previous, message: "The draft is already one sentence. You can replace it with “change the message to …”." };
    }
    const revised = await askAI("Revise the approved-for-review draft text only. Return a subject and body. Do not add facts or recipients.", {
      request: goal, subject: reply.subject, body: reply.body,
    }, output => isNonemptyText(output?.subject) && isNonemptyText(output?.body), schema, {localTimeoutMs: 45_000}).catch(error => {
      if (error.status !== 503) throw error;
      return null;
    });
    if (!revised) return { ...previous, message: "AI drafting is unavailable. Try “change the message to” followed by exactly what you want to say." };
    return draftMessage(user, state.to, { ...state, ...revised });
  }
  if (/^(?:send it|send that|go ahead|yes[,]? send)[.! ]*$/i.test(goal) && state.to && previous.status === "draft") {
    return { ...previous, message: "Use Approve and send below to confirm the exact message." };
  }
  if (!state.to && !/^(?:find|search|show|check|investigate|send|write|compose|draft)\b/i.test(goal)) {
    return { ...previous, message: "Which email address should I use? Pick a match or enter the full address." };
  }
  return null;
}

export async function getConversation(req, user) {
  const id = req.params.id;
  if (!idPattern.test(id)) throw publicError(400, "Invalid conversation.");
  const entry = await prisma.aiResult.findUnique({ where: scoped(user.id, id) });
  let latest = entry?.result.latest || null;
  if (latest?.id) {
    const current = await prisma.hexCase.findFirst({ where: { id: latest.id, userId: user.id } });
    if (current) latest = { ...latest, ...current };
  }
  return { id, turns: entry?.result.turns || [], latest };
}

export async function hexTurn(req, user) {
  const goal = typeof req.body?.goal === "string" ? req.body.goal.trim() : "";
  if (!goal || goal.length > 1000) throw publicError(400, "Enter a message under 1,000 characters.");
  const id = req.body?.conversationId || randomUUID();
  if (typeof id !== "string" || !idPattern.test(id)) throw publicError(400, "Invalid conversation.");

  const where = scoped(user.id, id);
  const saved = (await prisma.aiResult.findUnique({ where }))?.result;
  let previous = saved?.latest;
  if (previous?.id && previous.status === "draft") {
    const record = await prisma.hexCase.findFirst({ where: { id: previous.id, userId: user.id } });
    if (record) previous = { ...previous, status: record.status };
  }
  const history = (saved?.turns || []).slice(-6);
  const next = (!req.body.searchOnly && await composeTurn(req, user, goal, previous))
    || await investigate({ ...req, body: { ...req.body, goal, history } }, user);
  const answer = next.message || next.plan?.summary || (next.plan?.kind === "cleanup" ? "Review the matching messages below." : "Review the result below.");
  const turns = [...(saved?.turns || []), { role: "user", text: goal }, { role: "assistant", text: answer }].slice(-24);
  const result = JSON.parse(JSON.stringify({ turns, latest: next }));
  await prisma.aiResult.upsert({ where, create: { userId: user.id, key: keyFor(id), result }, update: { result } });
  return { id, ...result };
}
