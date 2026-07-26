import { ARCHIVE_QUERY } from "../../constants/mailboxConstants.js";

export async function getSidebarCounts(accessToken) {
  async function getCount(labelId, query = "") {
    const params = new URLSearchParams();
    params.set("maxResults", "1");

    if (labelId) {
      params.set("labelIds", labelId);
    }

    if (query) {
      params.set("q", query);
    }

    const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `Failed to fetch Gmail count for ${labelId || query}: ${response.status} - ${errText}`
      );
    }

    const data = await response.json();
    return Number(data.resultSizeEstimate || 0);
  }

  const [inbox, starred, important, sent, drafts, spam, trash, unread, archive] =
    await Promise.all([
      getCount("INBOX"),
      getCount("STARRED"),
      getCount("IMPORTANT"),
      getCount("SENT"),
      getCount("DRAFT"),
      getCount("SPAM"),
      getCount("TRASH"),
      getCount(null, "is:unread"),
      // Archive: emails not in INBOX, TRASH, SPAM, SENT, or DRAFTS
      getCount(null, ARCHIVE_QUERY),
    ]);

  return {
    inbox,
    starred,
    important,
    sent,
    drafts,
    spam,
    trash,
    unread,
    archive,
  };
}