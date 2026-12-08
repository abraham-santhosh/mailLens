import { useEffect, useRef, useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import { ArrowUpRight, Clock3, ScanLine } from "lucide-react";
import { requestAI } from "../../services/ai";

const pathFor = (item, action) => `/hex/cases/${item.id}/${action}`;

function Sources({ items, onOpen }) {
  return Boolean(items?.length) && <ul className="hex-sources">
    {items.map(item => <li key={item.id}>
      <button type="button" className="paper-link text-left" onClick={() => onOpen(item.id)}>{item.subject || "(No subject)"}</button>
      {item.snippet && <p className="ink-muted text-sm break-words">{item.snippet}</p>}
    </li>)}
  </ul>;
}

function Due({ value }) {
  return value && <time dateTime={value}>{new Date(value).toLocaleDateString(undefined, { timeZone: "UTC", dateStyle: "medium" })}</time>;
}

function CleanupReview({ item, onOpen }) {
  const [selected, setSelected] = useState([]);
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const authorize = useGoogleLogin({
    scope: "openid email profile https://www.googleapis.com/auth/gmail.modify",
    onSuccess: ({ access_token, expires_in }) => { setToken({ value: access_token, until: Date.now() + expires_in * 1000 }); setBusy(false); },
    onError: () => { setError("Gmail did not grant permission to move messages."); setBusy(false); },
    onNonOAuthError: () => { setError("The Google permission window closed."); setBusy(false); },
  });

  async function approve() {
    setError("");
    setBusy(true);
    if (!token || token.until <= Date.now()) {
      authorize();
      return;
    }
    try {
      const next = await requestAI(pathFor(item, "trash"), {
        body: { approved: true, ids: selected }, accessToken: token.value,
      });
      if (next.status === "trashing") {
        setError("A previous request is still processing. Check Gmail before trying again.");
      } else {
        setReport(next.plan);
      }
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  const messages = item.plan.messages;
  const action = item.plan.label || "Move to Trash";
  return <article className="paper-work space-y-3">
    <h2 className="hex-title">{item.plan.sender ? `Review messages from ${item.plan.sender}` : "Review matching messages"}</h2>
    <p className="ink-muted text-sm">{messages.length} matches in this batch. Select which messages to change.{item.plan.more && " Run the search again after this batch to review remaining matches."}</p>
    {report ? <div role="status">
      <p>{action} · {report.moved.length} messages updated.</p>
      {report.failed.length > 0 && <p className="ink-error">{report.failed.length} could not be updated. Check Gmail, then run the search again to review any remaining messages.</p>}
    </div> : <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={selected.length === messages.length} disabled={busy}
          onChange={event => setSelected(event.target.checked ? messages.map(message => message.id) : [])} /> Select all in this batch
      </label>
      <ul className="space-y-2">
        {messages.map(message => <li key={message.id} className="paper-entry flex flex-wrap items-start gap-3">
          <input type="checkbox" className="mt-1" aria-label={`Select ${message.subject}`} disabled={busy}
            checked={selected.includes(message.id)} onChange={event => {
              const checked = event.target.checked;
              setSelected(previous => checked ? [...previous, message.id] : previous.filter(id => id !== message.id));
            }} />
          <div className="min-w-0 break-words">
            <button type="button" className="paper-link text-left" onClick={() => onOpen(message.id)}>{message.subject}</button>
            <p className="ink-muted text-sm">{message.fromEmail || message.from}</p>
          </div>
        </li>)}
      </ul>
      <button type="button" className="paper-button hex-primary" disabled={!selected.length || busy} onClick={approve}>
        {busy ? "Working…" : token ? `Approve: ${action.toLowerCase()} (${selected.length})` : "Enable Gmail changes"}
      </button>
    </>}
    {error && <p role="alert" className="ink-error">{error}</p>}
  </article>;
}

export function AskHex({ onOpen, onTrack }) {
  const [goal, setGoal] = useState("");
  const [result, setResult] = useState(null);
  const [turns, setTurns] = useState([]);
  const historyRef = useRef(null);
  useEffect(() => {
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [turns]);
  const [due, setDue] = useState("");
  const [conversationId, setConversationId] = useState(() => sessionStorage.getItem("maillens_hex_conversation") || "");
  useEffect(() => {
    const id = sessionStorage.getItem("maillens_hex_conversation");
    if (!id) return;
    const controller = new AbortController();
    requestAI(`/hex/conversations/${encodeURIComponent(id)}`, { signal: controller.signal }).then(saved => {
      if (controller.signal.aborted) return;
      setTurns(saved.turns);
      setResult(saved.latest);
      setDue(saved.latest?.dueAt?.slice(0, 10) || "");
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  const [sendToken, setSendToken] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const authorizeSend = useGoogleLogin({
    scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send",
    onSuccess: ({ access_token, expires_in }) => {
      setSendToken({ value: access_token, expires: Date.now() + expires_in * 1000 });
      setBusy("");
    },
    onError: () => { setBusy(""); setError("Google did not grant sending permission."); },
    onNonOAuthError: () => { setBusy(""); setError("The Google permission window closed."); },
  });

  async function investigate(searchOnly = false, contact) {
    const message = contact ? "Use " + contact : goal.trim();
    if (!message || busy) return;
    setDue("");
    setError("");
    setBusy(searchOnly ? "search" : "investigate");
    try {
      const next = await requestAI("/hex/conversations", {
        body: { goal: message, searchOnly, conversationId, contact }, signal: AbortSignal.timeout(390_000),
      });
      setConversationId(next.id);
      sessionStorage.setItem("maillens_hex_conversation", next.id);
      setTurns(next.turns);
      setResult(next.latest);
      setDue(next.latest?.dueAt?.slice(0, 10) || "");
      setGoal("");
    } catch (failure) { setError(failure.message); }
    finally { setBusy(""); }
  }

  async function takeAction(send) {
    setError("");
    if (send && (!sendToken || sendToken.expires <= Date.now())) {
      setBusy("authorize");
      authorizeSend();
      return;
    }
    setBusy(send ? "send" : "track");
    try {
      const updated = await requestAI(pathFor(result, send ? "send" : "track"), {
        body: { approved: send, due }, accessToken: send ? sendToken.value : undefined,
      });
      setResult(updated);
      onTrack();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(""); }
  }

  function newConversation() {
    sessionStorage.removeItem("maillens_hex_conversation");
    setConversationId("");
    setTurns([]);
    setResult(null);
    setGoal("");
    setDue("");
    setError("");
  }

  const plan = result?.plan?.kind === "cleanup" ? null : result?.plan;
  const isNewDraft = plan?.reply?.mode === "new";
  return <section className="hex-home" aria-labelledby="hex-heading">
    <header className="notebook-tools-title">
      <span className="stamp-icon"><ScanLine size={23} /></span>
      <div><h1 id="hex-heading">Ask Hex</h1><p>Tell Hex what you need to get done in your email.</p></div>
    </header>
    {turns.length > 0 && <div className="paper-work space-y-3 mb-4" aria-label="Conversation">
      <button type="button" className="paper-button" disabled={Boolean(busy)} onClick={newConversation}>New conversation</button>
      <ol ref={historyRef} className="max-h-56 overflow-y-auto space-y-3">
        {turns.map((turn, index) => <li key={index} className="paper-entry">
          <strong>{turn.role === "user" ? "You" : "Hex"}</strong>
          <p className="whitespace-pre-wrap break-words">{turn.text}</p>
        </li>)}
      </ol>
    </div>}
    {busy === "investigate" && <p role="status" className="ink-muted mt-3 text-sm">Hex is working on your request…</p>}
    {error && <p className="ink-error mt-3" role="alert">{error}</p>}
    {busy === "search" && <p role="status" className="ink-muted mt-3 text-sm">Searching Gmail…</p>}
    {result?.contacts?.length > 0 && <div className="paper-work flex flex-wrap gap-2">
      {result.contacts.map(contact => <button type="button" key={contact.email} className="paper-button" disabled={Boolean(busy)} onClick={() => investigate(false, contact.email)}>{contact.name} · {contact.email}</button>)}
    </div>}
    {result?.searchOnly && <article className="paper-work space-y-2"><p role="status">{result.message}</p><Sources items={result.sources} onOpen={onOpen} /></article>}
    {result?.empty && <p role="status" className="mt-3">{result.message}</p>}
    {result?.plan?.kind === "cleanup" && <CleanupReview key={result.id} item={result} onOpen={onOpen} />}
    {plan && <article className="paper-work space-y-4" aria-live="polite">
      <h2 className="hex-title">{plan.title}</h2>
      <p className="whitespace-pre-wrap">{plan.summary}</p>
      <dl className="hex-facts">
        {plan.amount && <div><dt>Amount</dt><dd>{plan.amount}</dd></div>}
        {result.dueAt && <div><dt>Expected by</dt><dd><Due value={result.dueAt} /></dd></div>}
        {plan.reference && <div><dt>Reference</dt><dd>{plan.reference}</dd></div>}
      </dl>
      {plan.sources?.length > 0 && <><h3 className="font-semibold">Email evidence</h3><Sources items={plan.sources} onOpen={onOpen} /></>}
      {plan.checklist.length > 0 && <div><h3 className="font-semibold">Next steps</h3>
        <ul className="list-disc pl-5">{plan.checklist.map((step, index) => <li key={index}>{step}</li>)}</ul></div>}
      {plan.reminder && <p><strong>Suggested reminder</strong> · {plan.reminder}</p>}
      {plan.reply && <div className="paper-entry space-y-2">
        <h3 className="font-semibold">{isNewDraft ? "Review new email" : "Review follow-up"}</h3>
        <p className="break-words text-sm"><strong>To</strong> · {plan.reply.to}<br /><strong>Subject</strong> · {plan.reply.subject}</p>
        <p className="whitespace-pre-wrap break-words text-sm">{plan.reply.body}</p>
      </div>}
      {result.status === "waiting" && isNewDraft && <p role="status">Email sent. Follow replies in Waiting for.</p>}
      {result.status === "draft" && <>
        <label className="grid gap-1 text-sm w-fit">Follow-up date<input className="paper-field" type="date" value={due} onChange={event => setDue(event.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          {plan.reply && <button type="button" className="paper-button hex-primary" disabled={Boolean(busy)} onClick={() => takeAction(true)}>
            {busy === "send" ? "Sending…" : sendToken ? "Approve and send" : "Enable Gmail sending"}
          </button>}
          {!isNewDraft && <button type="button" className="paper-button" disabled={Boolean(busy)} onClick={() => takeAction(false)}>Track in Waiting for</button>}
        </div>
        {plan.reply && <p className="ink-muted text-xs">Sending requires your approval of this exact recipient, subject, and message.</p>}
      </>}
    </article>}
    <form className="hex-prompt mt-4" onSubmit={event => { event.preventDefault(); void investigate(); }}>
      <textarea className="paper-field" aria-label="Goal for Hex" rows={3} maxLength={1000}
        value={goal} onChange={event => setGoal(event.target.value)} placeholder={turns.length ? "Reply to Hex…" : "Send Anitha Thomas thank you"} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="paper-button hex-primary" disabled={Boolean(busy) || !goal.trim()}>{turns.length ? "Send to Hex" : "Ask Hex"} <ArrowUpRight size={16} /></button>
        <button type="button" className="paper-button" disabled={Boolean(busy) || !goal.trim()} onClick={() => investigate(true)}>Search Gmail directly</button>
      </div>
    </form>
  </section>;
}

const statuses = { waiting: "Waiting for reply", responded: "Reply to review", resolved: "Resolved", sending: "Delivery unconfirmed" };

export function WaitingFor({ onOpen }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [showResolved, setShowResolved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    function refresh() {
      requestAI("/hex/cases?check=1", { signal: controller.signal }).then(setData).catch(failure => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    }
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);

  async function connect(code) {
    try {
      const result = await requestAI("/briefing-gmail", { body: { code } });
      setData(previous => ({ ...previous, offlineConnected: result.offlineConnected }));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(""); }
  }

  const authorize = useGoogleLogin({
    flow: "auth-code", scope: "https://www.googleapis.com/auth/gmail.readonly", include_granted_scopes: false,
    onSuccess: ({ code }) => void connect(code),
    onError: () => { setBusy(""); setError("Google did not grant background access."); },
    onNonOAuthError: () => { setBusy(""); setError("The Google permission window closed."); },
  });

  async function act(item, action) {
    setBusy(item.id);
    setError("");
    try {
      const updated = await requestAI(pathFor(item, action), { body: {} });
      setData(previous => ({ ...previous, cases: previous.cases.map(record => record.id === item.id ? { ...updated, overdue: updated.dueAt && Date.parse(updated.dueAt) < Date.now() } : record) }));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(""); }
  }

  const cases = data?.cases.filter(item => showResolved || item.status !== "resolved") || [];
  return <section className="hex-home" aria-labelledby="waiting-heading">
    <header className="notebook-tools-title">
      <span className="stamp-icon"><Clock3 size={23} /></span>
      <div><h1 id="waiting-heading">Waiting for</h1><p>Refunds, replies, and promises you’re tracking.</p></div>
    </header>
    {data && <div className="hex-watch">
      <p>{data.offlineConnected ? "Hex checks your tracked Gmail threads while the server is running." : "Hex checks for replies while this view is open. Connect Gmail to keep checking after you close it."}</p>
      {!data.offlineConnected && <button type="button" className="paper-button" disabled={Boolean(busy)} onClick={() => {
        setBusy("connect"); setError(""); authorize();
      }}>Connect background Gmail access</button>}
    </div>}
    {error && <p className="ink-error mt-3" role="alert">{error}</p>}
    {data?.checkedWithErrors && <p className="ink-muted text-sm mt-3">Some reply checks failed. Sign in again if the problem continues.</p>}
    <label className="flex items-center gap-2 mt-4 text-sm"><input type="checkbox" checked={showResolved} onChange={event => setShowResolved(event.target.checked)} /> Show resolved</label>
    {!data ? <p className="mt-4" role="status">Loading tracked cases…</p>
      : !cases.length && <p className="paper-work">No tracked cases yet. Ask Hex about something you’re waiting on.</p>}
    {cases.map(item => <article key={item.id} className="paper-work space-y-3">
      <h2 className="hex-title">{item.plan.reply?.mode === "new" ? item.plan.reply.subject : item.plan.title}</h2>
      <p className="text-sm font-semibold">{item.status === "waiting" && item.overdue
        ? "Overdue · Waiting for reply" : statuses[item.status] || item.status}
      {item.dueAt && <> · <Due value={item.dueAt} /></>}</p>
      <p className="whitespace-pre-wrap">{item.plan.reply?.mode === "new" ? `To · ${item.plan.reply.to}` : item.plan.summary}</p>
      {item.plan.sources?.length > 0 && <div><h3 className="font-semibold">Email evidence</h3><Sources items={item.plan.sources} onOpen={onOpen} /></div>}
      {item.updates.length > 0 && <div className="paper-entry">
        <h3 className="font-semibold">Replies since you started tracking</h3>
        <Sources items={[...item.updates].reverse()} onOpen={onOpen} />
      </div>}
      {item.status === "sending" && <p className="ink-error">Gmail did not confirm delivery. Check your Sent folder before contacting this address again.</p>}
      {["waiting", "responded", "sending"].includes(item.status) && <div className="flex flex-wrap gap-2">
        <button type="button" className="paper-button" disabled={Boolean(busy)} onClick={() => act(item, "refresh")}>{busy === item.id ? "Checking…" : "Check for replies"}</button>
        <button type="button" className="paper-button" disabled={Boolean(busy)} onClick={() => act(item, "resolve")}>Mark resolved</button>
      </div>}
    </article>)}
  </section>;
}
