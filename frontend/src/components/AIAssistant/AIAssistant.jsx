import { useEffect, useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";

import { requestAI } from "../../services/ai";

const button = "paper-button";
const field = "paper-field";
const defaultPreference = {
  backgroundEnabled: false,
  briefingEnabled: false,
  briefingTime: "08:00",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
};

function Sources({ emails, onOpen }) {
  return (
    <ul className="mt-2 space-y-2">
      {emails.map(email => (
        <li key={email.id}>
          <button type="button" className="text-left text-sm font-medium paper-link hover:underline" onClick={() => onOpen(email.id)}>
            {email.subject || "(No subject)"}
          </button>
          {email.snippet && <p className="line-clamp-2 text-xs ink-muted">{email.snippet}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function AIAssistant({ onOpen, tool }) {
  const mode = tool;
  const showConversation = ["search", "chat"].includes(tool);
  const showWorkspace = ["priority", "actions", "briefing"].includes(tool);
  const [questions, setQuestions] = useState({});
  const question = questions[mode] || "";
  const setQuestion = value => setQuestions(current => ({ ...current, [mode]: value }));
  const [results, setResults] = useState(null);
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [workspace, setWorkspace] = useState(null);
  const [workspaceError, setWorkspaceError] = useState("");
  const [preference, setPreference] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const settings = preference || workspace?.preference || defaultPreference;

  useEffect(() => {
    if (!showWorkspace) return;
    let controller;
    async function refresh() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const data = await requestAI("/workspace", { signal });
        if (!signal.aborted) {
          setWorkspace(data);
          setWorkspaceError("");
        }
      } catch (requestError) {
        if (!signal.aborted) setWorkspaceError(requestError.message);
      }
    }

    void refresh();
    const timer = setInterval(refresh, 90_000);
    return () => {
      controller?.abort();
      clearInterval(timer);
    };
  }, [showWorkspace]);

  async function submit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "search") {
        setResults(await requestAI("/search", { body: { question: text } }));
      } else {
        const history = turns.slice(-6).map(({ role, text: turnText }) => ({ role, text: turnText }));
        const answer = await requestAI("/chat", { body: { question: text, history } });
        setTurns(previous => [...previous, { role: "user", text }, { role: "assistant", text: answer.answer, sources: answer.sources }]);
        setQuestion("");
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function changeSetting(name, value) {
    setPreference({ ...settings, [name]: value });
    setSaved(false);
  }

  async function savePreferences(event) {
    event.preventDefault();
    setSaving(true);
    setWorkspaceError("");
    try {
      const updated = await requestAI("/preferences", { method: "PUT", body: settings });
      setPreference(updated);
      setSaved(true);
    } catch (requestError) {
      setWorkspaceError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function setOfflineConnection(code) {
    setConnecting(true);
    setWorkspaceError("");
    try {
      const { offlineConnected } = await requestAI("/briefing-gmail", code
        ? { body: { code } }
        : { method: "DELETE" });
      setWorkspace(previous => ({ ...previous, offlineConnected }));
    } catch (requestError) {
      setWorkspaceError(requestError.message);
    } finally {
      setConnecting(false);
    }
  }

  const connectGmail = useGoogleLogin({
    flow: "auth-code",
    scope: "https://www.googleapis.com/auth/gmail.readonly",
    include_granted_scopes: false,
    onSuccess: ({ code }) => {
      if (code) void setOfflineConnection(code);
      else setWorkspaceError("Google didn't return an authorization code.");
    },
    onError: () => setWorkspaceError("Google didn't complete the offline connection."),
    onNonOAuthError: () => setWorkspaceError("Google sign-in was closed or unavailable."),
  });

  if (!showWorkspace && !showConversation) return null;

  const showBriefing = settings.briefingEnabled && workspace?.briefing;
  const overview = workspace?.analyzed || [];

  return (
    <div className="paper-assistant space-y-4">
      {showConversation && <>
        <p className="ink-muted text-xs">AI uses relevant email text and your question to respond.</p>
      {mode === "chat" && turns.length > 0 && (
        <div className="max-h-72 space-y-4 overflow-y-auto" aria-live="polite">
          {turns.map((turn, index) => (
            <div key={index} className="paper-entry">
              <p className="text-xs font-semibold ink-muted">{turn.role === "user" ? "You" : "MailLens"}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{turn.text}</p>
              {turn.sources?.length > 0 && <Sources emails={turn.sources} onOpen={onOpen} />}
            </div>
          ))}
        </div>
      )}
      <form className="flex gap-2" onSubmit={submit}>
        <input aria-label={mode === "search" ? "Natural-language search" : "Question about your inbox"} className={`${field} flex-1`} maxLength={1000}
          placeholder={mode === "search" ? "Find emails about payment deadlines" : "What did I miss this week?"}
          value={question} onChange={event => setQuestion(event.target.value)} />
        <button className={button} disabled={busy || !question.trim()}>{busy ? "Working…" : mode === "search" ? "Search" : "Ask"}</button>
      </form>
      {error && <p className="text-sm ink-error" role="alert">{error}</p>}
      {mode === "search" && results && (
        <div aria-live="polite">
          <p className="break-words text-xs ink-muted">Gmail query · {results.query}</p>
          {results.emails.length ? <Sources emails={results.emails} onOpen={onOpen} /> : <p className="mt-2 text-sm">No matching emails.</p>}
        </div>
      )}
      </>}
      {["priority", "actions"].includes(tool) && <section className="space-y-3">
        <h3 className="font-semibold">From your recent inbox</h3>
        {overview.length ? (
          <ul className="max-h-72 space-y-3 overflow-y-auto text-sm">
            {overview.map(email => (
              <li key={email.id} className="paper-entry">
                <button type="button" className="text-left font-medium paper-link hover:underline" onClick={() => onOpen(email.id)}>
                  {email.subject}
                </button>
                <p className="mt-1 text-xs ink-muted">Priority · {email.priority} · {email.priorityReason}</p>
                {email.actions.map((action, index) => <p className="mt-1" key={index}>{action.task}{action.deadline && ` · ${action.deadline}`}</p>)}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm ink-muted">{settings.backgroundEnabled ? "Analysis appears here as synced emails are processed." : "Enable background analysis to track tasks and priority in synced inbox previews."}</p>}
      </section>}
      {showWorkspace && <section className="space-y-3 border-t border-paper pt-4">
        <h3 className="font-semibold">{tool === "briefing" ? "Briefing schedule" : "Background analysis"}</h3>
        {tool === "briefing" && showBriefing && (
          <div>
            <time className="text-xs ink-muted">{showBriefing.date}</time>
            <p className="mt-2 whitespace-pre-wrap text-sm">{showBriefing.overview}</p>
            <Sources emails={showBriefing.sources} onOpen={onOpen} />
          </div>
        )}
        <form className="space-y-3 text-sm" onSubmit={savePreferences}>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.backgroundEnabled} disabled={saving || !workspace} onChange={event => changeSetting("backgroundEnabled", event.target.checked)} />
            Analyze synced inbox previews in the background
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.briefingEnabled} disabled={saving || !workspace} onChange={event => changeSetting("briefingEnabled", event.target.checked)} />
            Prepare a daily inbox briefing
          </label>
          <div className="flex flex-wrap gap-2">
            <label className="grid gap-1">Time<input className={field} type="time" required value={settings.briefingTime} disabled={saving || !workspace} onChange={event => changeSetting("briefingTime", event.target.value)} /></label>
            <label className="grid gap-1">Timezone<input className={field} placeholder="Asia/Kolkata" required value={settings.timezone} disabled={saving || !workspace} onChange={event => changeSetting("timezone", event.target.value)} /></label>
          </div>
          <button className={button} disabled={saving || !workspace}>{saving ? "Saving…" : "Save preferences"}</button>
          {saved && <p className="text-xs ink-muted" role="status">Preferences saved.</p>}
        </form>
        {workspace && (
          <div className="space-y-2">
            <p className="text-xs ink-muted">{workspace.offlineConnected
              ? "Gmail is connected for fresh briefings when this tab is closed."
              : "Connect Gmail to include fresh mail with the tab closed. Otherwise briefings use synced previews."}</p>
            <button type="button" className={button} disabled={connecting} onClick={() => {
              if (workspace.offlineConnected) void setOfflineConnection();
              else connectGmail();
            }}>{workspace.offlineConnected ? "Disconnect offline Gmail" : "Connect offline Gmail"}</button>
          </div>
        )}
        {workspaceError && <p role="alert" className="text-sm ink-error">{workspaceError}</p>}
      </section>}
    </div>
  );
}
