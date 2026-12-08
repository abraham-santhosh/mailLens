import { API_BASE } from "./config";

export async function fetchEmails(params = {}, signal) {
  const token = localStorage.getItem("gmail_access_token");

  const url = new URL(`${API_BASE}/emails`, window.location.origin);

  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.append(key, value);
  });

  const response = await fetch(url.toString(), {
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch emails: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchEmailById(id) {
  const token = localStorage.getItem("gmail_access_token");
  
  const response = await fetch(`${API_BASE}/emails/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch email: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchAnalytics() {
  const token = localStorage.getItem("gmail_access_token");
  
  const response = await fetch(`${API_BASE}/analytics`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch analytics: ${response.statusText}`);
  }

  return response.json();
}
export async function fetchSidebar() {
  const token = localStorage.getItem("gmail_access_token");

  const response = await fetch(API_BASE + "/sidebar", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch sidebar");
  }

  return response.json();
}
