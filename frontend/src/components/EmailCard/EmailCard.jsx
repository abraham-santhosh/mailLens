import { Star } from "lucide-react";
import { decodeHTMLEntities, getSenderInitials } from "../../utils/textUtils";

export default function EmailCard({ email, onClick, onToggleStar }) {
  const sender = decodeHTMLEntities(email.from || "Unknown sender");
  const date = new Date(email.internalDate || email.date);
  return (
    <article className="mail-note" data-unread={email.unread || undefined}>
      <button type="button" className="mail-note-open" onClick={onClick}>
        <span className="mail-initial" aria-hidden="true">{getSenderInitials(sender, email.fromEmail)}</span>
        <span className="mail-note-text">
          <span className="mail-sender">{sender}{email.unread && <span aria-label="Unread" className="unread-mark" />}</span>
          <strong>{decodeHTMLEntities(email.subject || "(No subject)")}</strong>
          <small>{decodeHTMLEntities(email.snippet || "")}</small>
        </span>
        {!Number.isNaN(date.getTime()) && <time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>}
      </button>
      <button type="button" className="paper-icon star-button" aria-label={email.starred ? "Unstar email" : "Star email"}
        aria-pressed={Boolean(email.starred)} onClick={() => onToggleStar(email.id)}>
        <Star size={18} fill={email.starred ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
