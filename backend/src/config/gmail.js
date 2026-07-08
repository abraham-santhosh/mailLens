import { google } from "googleapis";

// Helper function to generate a fresh, isolated auth client per request
export function createScopedOAuthClient(accessToken) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET,
    process.env.REDIRECT_URI
  );

  oauth2Client.setCredentials({
    access_token: accessToken,
  });

  return oauth2Client;
}

// 🚀 FIXED: Returns a Gmail instance using a unique client instance
export function getGmail(accessToken) {
  const isolatedClient = createScopedOAuthClient(accessToken);
  return google.gmail({
    version: "v1",
    auth: isolatedClient,
  });
}

// 🚀 FIXED: Returns a separate unique instance for user info lookups
export function getOAuth2Client(accessToken) {
  return createScopedOAuthClient(accessToken);
}