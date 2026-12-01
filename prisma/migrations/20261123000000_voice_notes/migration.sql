-- CreateTable
CREATE TABLE "voice_notes" (
    "id" UUID NOT NULL,
    "studySessionId" UUID,
    "promptId" UUID NOT NULL,
    "objectKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'uploading',
    "deleteAttempts" INTEGER NOT NULL DEFAULT 0,
    "nextDeleteAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "purgeAfter" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "voice_notes_objectKey_key" ON "voice_notes"("objectKey");

-- CreateIndex
CREATE INDEX "voice_notes_purgeAfter_idx" ON "voice_notes"("purgeAfter");

-- CreateIndex
CREATE INDEX "voice_notes_status_nextDeleteAt_idx" ON "voice_notes"("status", "nextDeleteAt");

-- CreateIndex
CREATE UNIQUE INDEX "voice_notes_studySessionId_promptId_key" ON "voice_notes"("studySessionId", "promptId");

-- AddForeignKey
ALTER TABLE "voice_notes" ADD CONSTRAINT "voice_notes_studySessionId_fkey" FOREIGN KEY ("studySessionId") REFERENCES "study_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row level security with no policies, like the other production tables; Prisma connects as the owner and is not affected.
ALTER TABLE "voice_notes" ENABLE ROW LEVEL SECURITY;
