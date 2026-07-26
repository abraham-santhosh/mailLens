// MailLens Virtual Mailbox Constants
// Centralized definitions for MailLens-specific mailbox semantics
// that don't have direct Gmail label equivalents

// Archive: A virtual mailbox representing emails that are not in INBOX, TRASH, SPAM, SENT, or DRAFTS
// This is the canonical definition used throughout the backend
export const ARCHIVE_QUERY = "-in:inbox -in:trash -in:spam -in:sent -in:drafts";

// Virtual mailbox identifiers (used by frontend and backend)
export const VIRTUAL_MAILBOXES = {
  ARCHIVE: "ARCHIVE",
};
