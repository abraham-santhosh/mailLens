const API_BASE = "http://localhost:5000/api";

export async function getEmailList(params = {}) {
  const token = localStorage.getItem("gmail_access_token");
  
  const url = new URL(`${API_BASE}/emails`);
  
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch emails");
  }

  return response.json();
}

export async function getEmail(id) {
  const token = localStorage.getItem("gmail_access_token");

  const response = await fetch(
    `${API_BASE}/emails/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch email");
  }

  return response.json();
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
