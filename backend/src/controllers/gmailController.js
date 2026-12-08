import { listEmails, getSingleEmail, decodeBase64ToBuffer } from "../services/gmailService.js";
import { syncUser, syncEmailsToDatabase } from "../services/syncService.js";
import { analyzeInboxPreviews } from "../services/aiResults.js";

export async function getEmails(req, res) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return res.status(401).json({ error: "Missing access token" });

  try {
    const { maxResults, labelIds, category, q, pageToken } = req.query;
    const limit = Math.max(1, Math.min(50, Number.parseInt(maxResults, 10) || 20));
    const { emails, nextPageToken } = await listEmails(token, {
      maxResults: limit, labelIds, category, q, pageToken,
    });
    const uniqueEmails = [...new Map(emails.map(email => [email.id, email])).values()];
    res.json({ emails: uniqueEmails, nextPageToken });

    // Persist metadata and enrich opted-in inboxes after returning the Gmail page.
    if (uniqueEmails.length) {
      void syncUser(token).then(async user => {
        await syncEmailsToDatabase(user.id, uniqueEmails);
        if (process.env.RUN_AI_WORKER !== "false") await analyzeInboxPreviews(user.id);
      }).catch(error => {
        console.warn("MailLens background sync will retry.", error.status || error.code || error.name);
      });
    }
  } catch (error) {
    const status = [401, 403, 429].includes(error.status) ? error.status : 502;
    res.status(status).json({ error: "Couldn't load Gmail messages." });
  }
}

// Single Email
export async function getEmailById(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!accessToken) {
      return res.status(401).json({
        error: "Missing access token",
      });
    }

    const { id } = req.params;

    console.log(`📨 Fetching email ${id}`);

    // Always fetch the full email from Gmail
const fullEmail = await getSingleEmail(accessToken, id);

return res.json(fullEmail);

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: err.message,
    });
  }
}

export async function getAttachment(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!accessToken) {
      return res.status(401).json({
        error: "Missing access token",
      });
    }

    const { messageId, attachmentId } = req.params;

    // Validate inputs
    if (!messageId || !attachmentId) {
      return res.status(400).json({
        error: "Missing messageId or attachmentId",
      });
    }

    console.log(`📎 Fetching attachment ${attachmentId} from message ${messageId}`);

    // Fetch attachment from Gmail API
    const attachmentUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/attachments/${attachmentId}`;

    const response = await fetch(attachmentUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Gmail API attachment error: ${response.status} - ${errorText}`);
      return res.status(response.status).json({
        error: `Failed to fetch attachment: ${response.statusText}`,
      });
    }

    const attachmentData = await response.json();

    // Decode base64url data to Buffer for binary attachments
    const binaryData = decodeBase64ToBuffer(attachmentData.data);

    if (!binaryData) {
      return res.status(500).json({
        error: "Failed to decode attachment data",
      });
    }

    // Use filename from query parameter if provided, otherwise fall back to Gmail's filename
    const filename = req.query.filename || attachmentData.filename || 'attachment.bin';
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // TRACE: Log attachment response details for debugging
    console.log("ATTACHMENT RESPONSE", {
      requestedFilename: req.query.filename,
      resolvedFilename: filename,
      contentDisposition: `attachment; filename="${filename}"`,
      byteLength: binaryData.length,
    });

    res.send(binaryData);

  } catch (err) {
    console.error('❌ Attachment fetch error:', err);

    return res.status(500).json({
      error: err.message,
    });
  }
}