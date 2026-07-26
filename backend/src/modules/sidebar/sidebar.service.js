import { ARCHIVE_QUERY } from "../../constants/mailboxConstants.js";

export async function getSidebarCounts(accessToken) {
  // Fetch label metadata for labels whose counts we display
  // Only request what we actually show in the sidebar
  async function getLabelCount(accessToken, labelId, field) {
    try {
      const url = `https://gmail.googleapis.com/gmail/v1/users/me/labels/${labelId}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        // Graceful fallback to 0 if label fetch fails
        return 0;
      }

      const label = await response.json();
      return label[field] || 0;
    } catch (err) {
      // Do not let one failed request crash the entire sidebar
      return 0;
    }
  }

  // Fetch only the counts we display (matching Gmail UI)
  const [inbox, drafts, spam] = await Promise.all([
    // Inbox: show unread thread count
    getLabelCount(accessToken, "INBOX", "threadsUnread"),
    // Drafts: show total draft thread count
    getLabelCount(accessToken, "DRAFT", "threadsTotal"),
    // Spam: show unread spam thread count
    getLabelCount(accessToken, "SPAM", "threadsUnread"),
  ]);

  return {
    inbox,
    archive: null,  // No count for Archive (virtual mailbox)
    starred: null,   // No count for Starred (matches Gmail UI)
    important: null, // No count for Important (matches Gmail UI)
    sent: null,       // No count for Sent
    drafts,
    spam,
    trash: null,      // No count for Trash
  };
}