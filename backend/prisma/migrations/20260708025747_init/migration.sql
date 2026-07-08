-- AlterTable
ALTER TABLE "Email" ADD COLUMN     "aiSummary" TEXT,
ADD COLUMN     "hasActionItem" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasDeadline" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasMeeting" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 50;
