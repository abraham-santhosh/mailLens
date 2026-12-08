import { useState } from "react";
import { Sparkles } from "lucide-react";
import { requestAI } from "../../services/ai";

const tones = [["professional", "Professional"], ["friendly", "Friendly"], ["direct", "Short and direct"], ["formal", "Formal"]];
const button = "paper-button";

export default function EmailAI({ email, feature }) {
  const [insights, setInsights] = useState(null);
  const [scope, setScope] = useState("message");
  const [tone, setTone] = useState("professional");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function run(feature) {
    setBusy(feature);
    setError("");
    try {
      const id = encodeURIComponent(email.id);
      if (feature === "insights") {
        const result = await requestAI(`/insights/${id}`, { body: { thread: scope === "thread" } });
        setInsights(result);
      } else {
        const { reply } = await requestAI(`/reply/${id}`, { body: { tone } });
        setDraft(reply);
        setCopied(false);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy("");
    }
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setError("Clipboard unavailable. Select the reply text and copy it manually.");
    }
  }

  const show = name => !feature || feature === name;
  const analyzeLabel = { summary: "Summarize", priority: "Check priority", sentiment: "Analyze tone", actions: "Find action items" }[feature] || "Summarize";
  return (
    <section className={feature ? "space-y-4" : "paper-work mb-8 space-y-4"}>
      {!feature && <h3 className="flex items-center gap-2 text-lg font-semibold">
        <Sparkles size={18} className="" /> Quick actions
      </h3>}
      <p className="text-xs ink-muted">AI requests share the relevant email text with the configured model providers.</p>
      {feature !== "reply" && <div className="flex flex-wrap gap-2">
        <select aria-label="Analysis scope" value={scope} disabled={Boolean(busy)} onChange={event => {
          setScope(event.target.value);
          setInsights(null);
        }} className="paper-field">
          <option value="message">This email</option>
          <option value="thread">Conversation</option>
        </select>
        <button type="button" className={button} disabled={Boolean(busy)} onClick={() => run("insights")}>
          {busy === "insights" ? "Analyzing…" : analyzeLabel}
        </button>
      </div>}
      {insights && (
        <div className="space-y-3 text-sm">
          {show("summary") && <p className="whitespace-pre-wrap">{insights.summary}</p>}
          <dl className="grid gap-2 sm:grid-cols-2">
            {show("priority") && <div><dt className="font-medium">Priority · {insights.priority}</dt><dd className="ink-muted">{insights.priorityReason}</dd></div>}
            {show("sentiment") && <div><dt className="font-medium">Sentiment · {insights.sentiment}</dt><dd className="ink-muted">{insights.sentimentReason}</dd></div>}
          </dl>
          {show("actions") && <><h4 className="font-medium">Action items</h4>
          {insights.actions.length ? (
            <ul className="list-disc space-y-1 pl-5 ">
              {insights.actions.map((action, index) => (
                <li key={index}>
                  {action.task}{action.deadline && <span className="ink-muted"> · {action.deadline}</span>}
                  {action.sourceId && <a className="ml-2 paper-link" href={`https://mail.google.com/mail/#all/${encodeURIComponent(action.sourceId)}`} target="_blank" rel="noreferrer">Source email</a>}
                </li>
              ))}
            </ul>
          ) : <p className="ink-muted">No action items found.</p>}</>}
        </div>
      )}
      {show("reply") && <div className="flex flex-wrap gap-2">
        <select aria-label="Reply tone" value={tone} disabled={Boolean(busy)} onChange={event => setTone(event.target.value)} className="paper-field">
          {tones.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type="button" className={button} disabled={Boolean(busy)} onClick={() => run("reply")}>
          {busy === "reply" ? "Drafting…" : "Draft reply"}
        </button>
      </div>}
      {draft && (
        <div className="space-y-2">
          <textarea aria-label="Edit reply draft" className="paper-field min-h-28 w-full" value={draft} onChange={event => {
            setDraft(event.target.value);
            setCopied(false);
          }} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} onClick={copyDraft}>{copied ? "Copied" : "Copy reply"}</button>
            <a className={button} href={`https://mail.google.com/mail/#all/${encodeURIComponent(email.id)}`} target="_blank" rel="noreferrer">Open in Gmail</a>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm ink-error">{error}</p>}
    </section>
  );
}
