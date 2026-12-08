CREATE TABLE "HexCase" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "goal" TEXT NOT NULL,
  "plan" JSONB NOT NULL,
  "threads" JSONB NOT NULL,
  "updates" JSONB NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'draft',
  "dueAt" TIMESTAMP(3),
  "nextCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "HexCase_userId_status_idx" ON "HexCase"("userId", "status");
CREATE INDEX "HexCase_status_nextCheckAt_idx" ON "HexCase"("status", "nextCheckAt");
