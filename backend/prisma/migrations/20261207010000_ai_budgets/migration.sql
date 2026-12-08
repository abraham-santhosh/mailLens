CREATE TABLE "AiBudget" (
  "key" TEXT PRIMARY KEY,
  "hits" INTEGER NOT NULL,
  "tokens" INTEGER NOT NULL,
  "until" TIMESTAMP(3) NOT NULL
);

ALTER TABLE "AiPreference" ADD COLUMN "nextCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX "AiPreference_nextCheckAt_idx" ON "AiPreference" ("nextCheckAt")
  WHERE "briefingEnabled" OR "backgroundEnabled";
