import { API_BASE } from "./config";

const AI_BASE = API_BASE + "/ai";

export async function requestAI(path, { body, method = body ? "POST" : "GET", signal, accessToken } = {}) {
  const token = accessToken || localStorage.getItem("gmail_access_token");
  const response = await fetch(`${AI_BASE}${path}`, {
    method,
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    signal,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "MailLens AI request failed.");
  return result;
}
