import { CalendarDays, Clock3, FileText, ScanLine, Inbox, Mail, PenLine, Send, ShieldCheck, Star, Trash2, TriangleAlert } from "lucide-react";
import { useMail } from "../../context/MailContext";
import useSidebar from "../../hooks/useSidebar";

const folders = [
  ["INBOX", "Inbox", Inbox, "inbox"], ["ARCHIVE", "Archive", Inbox, "archive"],
  ["STARRED", "Starred", Star, "starred"], ["IMPORTANT", "Important", ShieldCheck, "important"],
  ["SENT", "Sent", Send, "sent"], ["DRAFT", "Drafts", FileText, "drafts"],
  ["SPAM", "Spam", TriangleAlert, "spam"], ["TRASH", "Trash", Trash2, "trash"],
];

export default function Sidebar({ view, onView }) {
  const { currentLabel, setCurrentLabel, setCurrentCategory, setSelectedEmailId } = useMail();
  const { counts } = useSidebar();

  return (
    <aside className="notebook-side">
      <a className="note-brand" href="/"><Mail size={25} /> MailLens</a>
      <a className="paper-button paper-compose" href="https://mail.google.com/mail/?view=cm&fs=1" target="_blank" rel="noreferrer">
        <PenLine size={17} /> Compose <span className="sr-only">in Gmail</span>
      </a>
      <nav className="hex-nav" aria-label="Hex">
        <button type="button" aria-current={view === "home" ? "page" : undefined} onClick={() => onView("home")}><ScanLine size={17} /> <span>Ask Hex</span></button>
        <button type="button" aria-current={view === "waiting" ? "page" : undefined} onClick={() => onView("waiting")}><Clock3 size={17} /> <span>Waiting for</span></button>
      </nav>
      <nav aria-label="Gmail folders">
        {folders.map(([label, title, Icon, key]) => (
          <button key={label} type="button" aria-current={view === "mail" && currentLabel === label ? "page" : undefined} onClick={() => {
            setCurrentLabel(label);
            setCurrentCategory(null);
            setSelectedEmailId(null);
            onView("mail");
          }}>
            <Icon size={17} /> <span>{title}</span>{counts[key] > 0 && <small>{counts[key]}</small>}
          </button>
        ))}
      </nav>
      <nav className="note-shortcuts" aria-label="AI shortcuts">
        <button type="button" onClick={() => onView("briefing")}><CalendarDays size={17} /> <span>Daily briefing</span></button>
      </nav>
    </aside>
  );
}
