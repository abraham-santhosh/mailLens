-- Scope Gmail message IDs and AI results to the authenticated account.
ALTER TABLE IF EXISTS "AISummary" DROP CONSTRAINT IF EXISTS "AISummary_gmailId_fkey";
DROP INDEX "Email_gmailId_key";
CREATE UNIQUE INDEX "Email_userId_gmailId_key" ON "Email"("userId", "gmailId");
CREATE INDEX "Email_userId_receivedAt_idx" ON "Email"("userId", "receivedAt");

CREATE TABLE "AiResult" (
  "userId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "key" TEXT NOT NULL,
  "result" JSONB NOT NULL,
  PRIMARY KEY ("userId", "key")
);

CREATE TABLE "AiPreference" (
  "userId" INTEGER PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "backgroundEnabled" BOOLEAN NOT NULL DEFAULT false,
  "briefingEnabled" BOOLEAN NOT NULL DEFAULT false,
  "briefingTime" TEXT NOT NULL DEFAULT '08:00',
  "timezone" TEXT NOT NULL DEFAULT 'UTC'
);
