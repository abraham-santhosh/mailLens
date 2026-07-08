export async function toggleStar(emailId, starred) {
  const token = localStorage.getItem("gmail_access_token");

  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${emailId}/modify`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        addLabelIds: starred ? [] : ["STARRED"],
        removeLabelIds: starred ? ["STARRED"] : [],
      }),
    }
  );

  return response.json();
}