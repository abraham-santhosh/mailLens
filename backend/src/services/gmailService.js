import { ARCHIVE_QUERY } from "../constants/mailboxConstants.js";

export async function listEmails(accessToken, params = {}) {
  let advancedQuery = params.q || "";

  // Convert categories to standard Gmail search syntax
  if (params.labelIds) {
  const labelStr = String(params.labelIds);

  if (labelStr.startsWith("CATEGORY_")) {
    const category = labelStr
      .replace("CATEGORY_", "")
      .toLowerCase();

    advancedQuery = advancedQuery
      ? `${advancedQuery} category:${category}`
      : `category:${category}`;
  }
}

  // Handle explicit category parameter (for INBOX + category combinations)
  if (params.category && String(params.category).startsWith("CATEGORY_")) {
    const category = String(params.category)
      .replace("CATEGORY_", "")
      .toLowerCase();

    advancedQuery = advancedQuery
      ? `${advancedQuery} category:${category}`
      : `category:${category}`;
  }

  // Build query params
  const urlParams = new URLSearchParams();
  urlParams.append("maxResults", params.maxResults || "50");

  // Handle Archive virtual mailbox
  if (params.labelIds === "ARCHIVE") {
    // Archive is translated to a Gmail query, not a label
    advancedQuery = advancedQuery
      ? `${advancedQuery} ${ARCHIVE_QUERY}`
      : ARCHIVE_QUERY;
  }

  if (advancedQuery) urlParams.append("q", advancedQuery);
  if (params.pageToken) urlParams.append("pageToken", params.pageToken);
  // If it's a standard label (like INBOX, STARRED), append it
  // Note: ARCHIVE is handled above and never sent as labelIds
  if (params.labelIds && !String(params.labelIds).toUpperCase().startsWith("CATEGORY_") && params.labelIds !== "ARCHIVE") {
    urlParams.append("labelIds", params.labelIds);
  }

  const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?${urlParams.toString()}`;
  console.log("🛰️ Fetching list from Google via native network call:", listUrl);

  const listResponse = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!listResponse.ok) {
    const errText = await listResponse.text();
    throw new Error(`Google API list error: ${listResponse.status} - ${errText}`);
  }

  const listData = await listResponse.json();
  const messages = listData.messages || [];
  console.log(`📡 Google list call returned ${messages.length} message references.`);

  // Fetch details for each message concurrently
  const detailedEmails = await Promise.all(
    messages.map(async (message) => {
      try {
        const detailUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`;
        
        const detailResponse = await fetch(detailUrl, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!detailResponse.ok) return null;

        const email = await detailResponse.json();
        const headers = email.payload?.headers || [];
        const getHeader = (name) => headers.find((h) => h.name === name)?.value || "";

        const fromHeader = getHeader("From") || "";
        let senderName = "Unknown Sender";
        let senderEmail = "";

        if (fromHeader.includes("<")) {
          senderName = fromHeader.split("<")[0].replace(/"/g, "").trim() || "Unknown Sender";
          const emailMatch = fromHeader.match(/<(.+?)>/);
          senderEmail = emailMatch ? emailMatch[1] : "";
        } else {
          senderName = fromHeader.replace(/"/g, "").trim() || "Unknown Sender";
          senderEmail = fromHeader;
        }

        const senderDomain = senderEmail.split("@")[1] || "";

        return {
          id: email.id,
          from: senderName,
          avatar: senderDomain
            ? `https://www.google.com/s2/favicons?domain=${senderDomain}&sz=128`
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(senderName)}&background=1F2937&color=ffffff`,
          subject: getHeader("Subject") || "(No Subject)",
          date: getHeader("Date"),
          snippet: email.snippet || "",
          unread: email.labelIds?.includes("UNREAD") || false,
          starred: email.labelIds?.includes("STARRED") || false,
          labels: email.labelIds || [],
          internalDate: Number(email.internalDate) || Date.now(),
        };
      } catch (singleEmailErr) {
        console.error(`Skipped message ID ${message.id}:`, singleEmailErr.message);
        return null;
      }
    })
  );

  const validEmails = detailedEmails.filter(Boolean);

  // Sort chronological order (newest first)
  validEmails.sort((a, b) => b.internalDate - a.internalDate);

  return {
    emails: validEmails,
    nextPageToken: listData.nextPageToken || null,
  };
}

export async function getSingleEmail(accessToken, emailId) {
  const detailUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}?format=full`;
  const response = await fetch(detailUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Google API single fetch error: ${response.status}`);
  }

  return response.json();
}