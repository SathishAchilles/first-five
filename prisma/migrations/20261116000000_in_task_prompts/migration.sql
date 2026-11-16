-- In-task questions: a per-study switch (on by default) and the one-tap answers generated at launch.
-- AlterTable
ALTER TABLE "studies" ADD COLUMN "promptsEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "study_versions" ADD COLUMN "promptAnswers" JSONB;
