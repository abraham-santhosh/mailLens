import { API_BASE } from "./config";

export async function getEmailList(params = {}) {
  console.log("🔍 gmail.js getEmailList called with params:", params);
  const token = localStorage.getItem("gmail_access_token");
  
  const url = new URL(`${API_BASE}/emails`, window.location.origin);
  console.log("🔍 Request URL:", url.toString());
  
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  console.log("🔍 Backend response status:", response.status);

  if (!response.ok) {
    throw new Error("Failed to fetch emails");
  }

  const result = await response.json();
  console.log("🔍 Backend response data:", result);
  return result;
}

export async function getEmail(id, signal) {
  const token = localStorage.getItem("gmail_access_token");

  const response = await fetch(
    `${API_BASE}/emails/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch email");
  }

  return response.json();
}

export async function getAttachment(messageId, attachmentId, filename) {
  const token = localStorage.getItem("gmail_access_token");

  const url = new URL(`${API_BASE}/emails/${messageId}/attachments/${attachmentId}`, window.location.origin);
  if (filename) {
    url.searchParams.append('filename', filename);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch attachment");
  }

  // TRACE: Log HTTP response headers for debugging
  console.log("ATTACHMENT HTTP RESPONSE", {
    contentType: response.headers.get("content-type"),
    contentDisposition: response.headers.get("content-disposition"),
  });

  const blob = await response.blob();

  // TRACE: Log blob details for debugging
  console.log("ATTACHMENT BLOB", {
    type: blob.type,
    size: blob.size,
  });

  return blob;
}

// -----------------------------
// Find HTML part recursively
// -----------------------------

export function getHtmlBody(payload) {
  if (!payload) return "";

  if (
    payload.mimeType === "text/html" &&
    payload.body &&
    payload.body.data
  ) {
    return payload.body.data;
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const html = getHtmlBody(part);

      if (html) {
        return html;
      }
    }
  }

  return "";
}

// -----------------------------
// Find Plain Text recursively
// -----------------------------

export function getPlainTextBody(payload) {
  if (!payload) return "";

  if (
    payload.mimeType === "text/plain" &&
    payload.body &&
    payload.body.data
  ) {
    return payload.body.data;
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const text = getPlainTextBody(part);

      if (text) {
        return text;
      }
    }
  }

  return "";
}

// -----------------------------
// Decode Gmail Base64URL
// -----------------------------

export function decodeBase64(data) {
  if (!data) return "";

  const base64 = data
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  return decodeURIComponent(
    escape(window.atob(base64))
  );
}
