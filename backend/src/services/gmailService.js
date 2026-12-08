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

  const listResponse = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!listResponse.ok) {

    throw Object.assign(new Error("Gmail search request failed"), { status: listResponse.status });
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
          threadId: email.threadId,
          from: senderName,
          fromEmail: senderEmail,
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

/**
 * Normalize raw Gmail message to MailLens email object
 */
function normalizeEmail(gmailMessage) {
  const payload = gmailMessage.payload;
  const headers = payload.headers || [];

  // Helper to get header value
  const getHeader = (name) => {
    const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
    return header ? header.value : '';
  };

  // Parse sender
  const fromHeader = getHeader('From');
  const from = parseEmailAddress(fromHeader);

  // Parse recipients
  const to = parseEmailAddresses(getHeader('To'));
  const cc = parseEmailAddresses(getHeader('Cc'));
  const bcc = parseEmailAddresses(getHeader('Bcc'));

  // Extract body content
  const body = {
    html: getHtmlBody(payload),
    text: getPlainTextBody(payload)
  };

  // Detect attachments
  const attachments = detectAttachments(payload);

  return {
    id: gmailMessage.id,
    internetMessageId: getHeader('Message-ID'),
    threadId: gmailMessage.threadId,
    labelIds: gmailMessage.labelIds || [],
    snippet: gmailMessage.snippet || '',
    subject: getHeader('Subject') || '(No Subject)',
    from,
    to,
    cc,
    bcc,
    date: getHeader('Date') || '',
    internalDate: Number(gmailMessage.internalDate) || Date.now(),
    body,
    attachments
  };
}

/**
 * Parse email address string into {name, email} objects
 * Handles quoted names with commas: "Doe, John" <john@example.com>
 */
function parseEmailAddress(addressStr) {
  if (!addressStr) {
    return { name: 'Unknown', email: '' };
  }

  // Trim whitespace
  addressStr = addressStr.trim();

  // Handle simple email without name
  if (!addressStr.includes('<')) {
    // Remove surrounding quotes if present
    const name = addressStr.replace(/^"|"$/g, '');
    return { name, email: name };
  }

  // Parse "Name <email>" format
  const angleBracketPos = addressStr.indexOf('<');
  const namePart = addressStr.substring(0, angleBracketPos).trim();

  // Extract email from <...>
  const emailMatch = addressStr.match(/<(.+?)>/);
  const email = emailMatch ? emailMatch[1].trim() : addressStr;

  // Parse name, handling quoted strings
  let name = namePart;

  // Remove surrounding quotes if present
  if (name.startsWith('"') && name.endsWith('"')) {
    name = name.substring(1, name.length - 1);
  }

  // If name is empty after quote removal, use email as name
  if (!name) {
    name = 'Unknown';
  }

  return { name, email };
}

/**
 * Parse multiple email addresses
 * Correctly handles commas inside quoted names
 */
function parseEmailAddresses(addressesStr) {
  if (!addressesStr) return [];

  const addresses = [];
  let current = '';
  let inQuotes = false;
  let inAngleBrackets = false;
  let depth = 0;

  for (let i = 0; i < addressesStr.length; i++) {
    const char = addressesStr[i];

    // Track quote state
    if (char === '"' && (i === 0 || addressesStr[i-1] !== '\\')) {
      inQuotes = !inQuotes;
    }

    // Track angle bracket state
    if (char === '<' && !inQuotes) {
      inAngleBrackets = true;
    } else if (char === '>' && !inQuotes) {
      inAngleBrackets = false;
    }

    // Comma outside quotes and angle brackets is a separator
    if (char === ',' && !inQuotes && !inAngleBrackets) {
      if (current.trim()) {
        addresses.push(current.trim());
      }
      current = '';
      continue;
    }

    current += char;
  }

  // Add the last address
  if (current.trim()) {
    addresses.push(current.trim());
  }

  // Parse each address
  return addresses
    .map(addr => parseEmailAddress(addr))
    .filter(addr => addr.email);
}

/**
 * Detect attachments in MIME structure
 */
function detectAttachments(payload) {
  const attachments = [];

  function traverse(part) {
    if (!part) return;

    // Skip normal body parts
    if (part.mimeType === 'text/plain' || part.mimeType === 'text/html') {
      return;
    }

    // Check for attachment indicators
    if (part.filename || part.body?.attachmentId) {
      // TRACE: Log raw Gmail MIME part for debugging
      console.log("RAW GMAIL ATTACHMENT PART", {
        filename: part.filename,
        mimeType: part.mimeType,
        headers: part.headers,
        attachmentId: part.body?.attachmentId,
      });

      // Extract filename from multiple possible sources
      let extractedFilename = 'unnamed';

      // 1. Try part.filename first
      if (part.filename) {
        extractedFilename = part.filename;
      }
      // 2. Fallback to Content-Disposition header if filename is missing/empty
      else if (part.headers) {
        const dispositionHeader = part.headers.find(h =>
          h.name && h.name.toLowerCase() === 'content-disposition'
        );

        if (dispositionHeader?.value) {
          const filenameMatch = dispositionHeader.value.match(/filename="?([^"]+)"?/i);
          if (filenameMatch && filenameMatch[1]) {
            extractedFilename = filenameMatch[1];
          }
        }
      }

      // Ensure proper file extension based on MIME type
      const finalFilename = ensureFileExtension(extractedFilename, part.mimeType || 'application/octet-stream');

      const normalizedAttachment = {
        attachmentId: part.body?.attachmentId || '',
        filename: finalFilename,
        mimeType: part.mimeType || 'application/octet-stream',
        size: Number(part.body?.size) || 0
      };

      // TRACE: Log normalized attachment for debugging
      console.log("NORMALIZED ATTACHMENT", normalizedAttachment);

      attachments.push(normalizedAttachment);
    }

    // Recurse into parts
    if (part.parts) {
      part.parts.forEach(traverse);
    }
  }

  traverse(payload);
  return attachments;
}

/**
 * Extract HTML body from MIME structure
 */
function getHtmlBody(payload) {
  if (!payload) return null;

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const html = getHtmlBody(part);
      if (html) return html;
    }
  }

  return null;
}

/**
 * Extract plain text body from MIME structure
 */
function getPlainTextBody(payload) {
  if (!payload) return null;

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const text = getPlainTextBody(part);
      if (text) return text;
    }
  }

  return null;
}

/**
 * Decode Gmail base64url encoding for text email bodies
 * Returns UTF-8 string for email body content
 */
export function decodeBase64(data) {
  if (!data) return null;

  try {
    // Convert base64url to base64
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');

    // Add padding if needed
    const padding = base64.length % 4;
    const base64Padded = padding ? base64 + '='.repeat(4 - padding) : base64;

    // Validate base64 format
    if (!/^[A-Za-z0-9+\/]+={0,3}$/.test(base64Padded)) {
      return null;
    }

    return Buffer.from(base64Padded, 'base64').toString('utf8');
  } catch (err) {
    // If decoding fails, return null instead of crashing
    return null;
  }
}

/**
 * Decode Gmail base64url encoding for binary attachments
 * Returns Buffer for attachment content (PDF, JPEG, etc.)
 */
/**
 * Ensure filename has appropriate extension based on MIME type
 * Adds extension if missing, preserves existing valid extensions
 */
function ensureFileExtension(filename, mimeType) {
  if (!filename || filename === 'unnamed') {
    // Handle basic cases for unnamed files
    switch (mimeType) {
      case 'application/pdf': return 'document.pdf';
      case 'image/jpeg': return 'image.jpg';
      case 'image/png': return 'image.png';
      case 'application/msword': return 'document.doc';
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': return 'document.docx';
      case 'application/vnd.ms-excel': return 'spreadsheet.xls';
      case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': return 'spreadsheet.xlsx';
      case 'application/vnd.ms-powerpoint': return 'presentation.ppt';
      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation': return 'presentation.pptx';
      case 'text/plain': return 'document.txt';
      case 'text/csv': return 'data.csv';
      case 'application/zip': return 'archive.zip';
      default: return 'attachment.bin';
    }
  }

  // If filename already has an extension, keep it as-is
  if (filename.includes('.')) {
    return filename;
  }

  // Add appropriate extension based on MIME type
  switch (mimeType) {
    case 'application/pdf':
      return filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    case 'image/jpeg':
    case 'image/jpg':
      return filename.endsWith('.jpg') || filename.endsWith('.jpeg') ? filename : `${filename}.jpg`;
    case 'image/png':
      return filename.endsWith('.png') ? filename : `${filename}.png`;
    case 'image/gif':
      return filename.endsWith('.gif') ? filename : `${filename}.gif`;
    case 'image/bmp':
      return filename.endsWith('.bmp') ? filename : `${filename}.bmp`;
    case 'image/webp':
      return filename.endsWith('.webp') ? filename : `${filename}.webp`;
    case 'image/svg+xml':
      return filename.endsWith('.svg') ? filename : `${filename}.svg`;
    case 'application/msword':
      return filename.endsWith('.doc') ? filename : `${filename}.doc`;
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return filename.endsWith('.docx') ? filename : `${filename}.docx`;
    case 'application/vnd.ms-excel':
      return filename.endsWith('.xls') ? filename : `${filename}.xls`;
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
    case 'application/vnd.ms-powerpoint':
      return filename.endsWith('.ppt') ? filename : `${filename}.ppt`;
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return filename.endsWith('.pptx') ? filename : `${filename}.pptx`;
    case 'text/plain':
      return filename.endsWith('.txt') ? filename : `${filename}.txt`;
    case 'text/csv':
      return filename.endsWith('.csv') ? filename : `${filename}.csv`;
    case 'application/json':
      return filename.endsWith('.json') ? filename : `${filename}.json`;
    case 'application/xml':
    case 'text/xml':
      return filename.endsWith('.xml') ? filename : `${filename}.xml`;
    case 'application/zip':
      return filename.endsWith('.zip') ? filename : `${filename}.zip`;
    case 'application/x-rar-compressed':
      return filename.endsWith('.rar') ? filename : `${filename}.rar`;
    case 'application/x-7z-compressed':
      return filename.endsWith('.7z') ? filename : `${filename}.7z`;
    case 'application/x-tar':
      return filename.endsWith('.tar') ? filename : `${filename}.tar`;
    case 'application/x-gzip':
    case 'application/gzip':
      return filename.endsWith('.gz') ? filename : `${filename}.gz`;
    default:
      return filename; // Don't modify if we don't know the type
  }
}

/**
 * Decode Gmail base64url encoding for binary attachments
 * Returns Buffer for attachment content (PDF, JPEG, etc.)
 */
export function decodeBase64ToBuffer(data) {
  if (!data) return null;

  try {
    // Convert base64url to base64
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');

    // Add padding if needed
    const padding = base64.length % 4;
    const base64Padded = padding ? base64 + '='.repeat(4 - padding) : base64;

    // Validate base64 format
    if (!/^[A-Za-z0-9+\/]+={0,3}$/.test(base64Padded)) {
      return null;
    }

    // Return Buffer directly for binary attachments
    return Buffer.from(base64Padded, 'base64');
  } catch (err) {
    // If decoding fails, return null instead of crashing
    return null;
  }
}

export async function getSingleEmail(accessToken, emailId) {
  const detailUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(emailId)}?format=full`;
  const response = await fetch(detailUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw Object.assign(new Error("Gmail message request failed"), { status: response.status });
  }

  const gmailMessage = await response.json();

  // Normalize to MailLens format
  return normalizeEmail(gmailMessage);
}
export async function getEmailThread(accessToken, threadId, limit = 12) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!response.ok) {
    throw Object.assign(new Error("Gmail thread request failed"), { status: response.status });
  }

  const thread = await response.json();
  return (thread.messages || []).slice(-limit).map(normalizeEmail);
}
