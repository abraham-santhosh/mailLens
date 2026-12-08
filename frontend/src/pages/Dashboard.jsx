import { useEffect, useState } from "react";
import { Mail, Search } from "lucide-react";
import Sidebar from "../components/Sidebar/Sidebar";
import CategoryTabs from "../components/CategoryTabs/CategoryTabs";
import Inbox from "../components/Inbox/Inbox";
import EmailViewer from "../components/EmailViewer/EmailViewer";
import { AskHex, WaitingFor } from "../components/Hex/Hex";
import AIAssistant from "../components/AIAssistant/AIAssistant";
import useEmails from "../hooks/useEmails";
import { useMail } from "../context/MailContext";
import { getEmail } from "../services/gmail";
import { fetchAnalytics } from "../services/api";
import Analytics from "../components/Analytics/Analytics";

export default function Dashboard({ onLogout }) {
  const { emails, loading, loadingInitial, loadingMore, hasMore, loadMore, toggleEmailStar } = useEmails();
  const { currentLabel, selectedEmailId, setSelectedEmailId, searchQuery, setSearchQuery,
    searchInput, setSearchInput, openedEmail, setOpenedEmail } = useMail();
  const [view, setView] = useState("home");
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (!selectedEmailId) return;
    const controller = new AbortController();
    getEmail(selectedEmailId, controller.signal).then(email => {
      if (!controller.signal.aborted) setOpenedEmail(email);
    }).catch(() => {
      if (!controller.signal.aborted) setError({ id: selectedEmailId, retry });
    });
    return () => controller.abort();
  }, [selectedEmailId, retry, setOpenedEmail]);

  function openEmail(id) {
    setView("mail");
    if (selectedEmailId !== id) setOpenedEmail(null);
    setSelectedEmailId(id);
  }

  const showError = error?.id === selectedEmailId && error.retry === retry;
  const viewer = openedEmail?.id === selectedEmailId ? openedEmail : null;

  return (
    <div className="mail-notebook">
      <Sidebar view={view} onView={setView} />
      <main className="notebook-main">
        <header className="notebook-top">
          <form className="notebook-search" onSubmit={event => {
            event.preventDefault();
            setSelectedEmailId(null);
            setSearchQuery(searchInput.trim());
            setView("mail");
          }}>
            <Search size={19} aria-hidden="true" />
            <input aria-label="Search Gmail" placeholder="Search your mail" value={searchInput}
              onChange={event => setSearchInput(event.target.value)} />
          </form>
          <button type="button" className="paper-button" onClick={onLogout}>Sign out</button>
        </header>

        <div hidden={view !== "home"}><AskHex onOpen={openEmail} onTrack={() => setView("waiting")} /></div>
        {view === "waiting" && <WaitingFor onOpen={openEmail} />}
        {view === "briefing" && <section className="paper-work"><h1 className="hex-title">Daily briefing</h1><AIAssistant onOpen={openEmail} tool="briefing" /></section>}

        <section hidden={!["home", "mail"].includes(view)} className="notebook-mail" aria-labelledby="mail-heading">
          <h2 id="mail-heading"><Mail size={22} /> {currentLabel === "INBOX" ? "Inbox" : currentLabel.toLowerCase()}</h2>
          {!selectedEmailId && currentLabel === "INBOX" && <CategoryTabs />}
          {viewer ? <div className="paper-reader"><EmailViewer email={viewer} /></div>
            : selectedEmailId ? (
              <div className="paper-reader">
                <button type="button" className="paper-button" onClick={() => setSelectedEmailId(null)}>Back to mail</button>
                {showError ? <p role="alert" className="mt-3">Couldn't open this email. <button className="paper-link" onClick={() => setRetry(value => value + 1)}>Retry</button></p>
                  : <p className="mt-3" role="status">Opening email…</p>}
              </div>
            ) : <Inbox {...{ emails, loading, loadingInitial, loadingMore, hasMore, loadMore, searchQuery }} onEmailClick={openEmail} onToggleStar={toggleEmailStar} />}
        </section>
        <details hidden={!["home", "mail"].includes(view)} className="notebook-analytics" onToggle={event => {
          if (event.currentTarget.open && !analytics) fetchAnalytics().then(setAnalytics).catch(() => {});
        }}>
          <summary>Email analytics</summary>
          {analytics && <div className="analytics-inner"><Analytics analytics={analytics} /></div>}
        </details>
      </main>
    </div>
  );
}
