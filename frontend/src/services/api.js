const API_BASE = "http://localhost:5000/api";

export async function fetchEmails(params = {}) {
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

  const response = await fetch("http://localhost:5000/api/sidebar", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch sidebar");
  }

  return response.json();
}
export async function fetchAISummary() {
  const token = localStorage.getItem("gmail_access_token");
  
  const response = await fetch(`${API_BASE}/ai/summary`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch AI summary: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchSmartReplies(emailId) {
  const token = localStorage.getItem("gmail_access_token");
  
  const response = await fetch(`${API_BASE}/ai/smart-replies/${emailId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch smart replies: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchDailyDigest() {
  const token = localStorage.getItem("gmail_access_token");
  
  const response = await fetch(`${API_BASE}/ai/daily-digest`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch daily digest: ${response.statusText}`);
  }

  return response.json();
}