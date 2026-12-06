-- CreateEnum
CREATE TYPE "AcquisitionChannel" AS ENUM ('instagram_ads', 'meta_ads', 'google_ads', 'organic_search', 'social', 'referral', 'email', 'direct', 'other');

-- CreateEnum
CREATE TYPE "OpportunityRating" AS ENUM ('low', 'medium', 'high');

-- CreateEnum
CREATE TYPE "OpportunityStatus" AS ENUM ('open', 'planned', 'testing', 'fixed', 'dismissed');

-- CreateEnum
CREATE TYPE "ExperimentStatus" AS ENUM ('draft', 'approved', 'running', 'completed');

-- CreateEnum
CREATE TYPE "ExperimentDecision" AS ENUM ('ship', 'do_not_ship', 'retest');

-- AlterEnum
ALTER TYPE "GrantSource" ADD VALUE 'demo';

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "study_sessions" ADD COLUMN     "acquisitionChannel" "AcquisitionChannel",
ADD COLUMN     "hasFbclid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasGclid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "referrerDomain" TEXT,
ADD COLUMN     "utmCampaign" TEXT,
ADD COLUMN     "utmContent" TEXT,
ADD COLUMN     "utmMedium" TEXT,
ADD COLUMN     "utmSource" TEXT,
ADD COLUMN     "utmTerm" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "guestExpiresAt" TIMESTAMP(3),
ADD COLUMN     "isGuest" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "channel_performance" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "channel" "AcquisitionChannel" NOT NULL,
    "visitors" INTEGER NOT NULL,
    "orders" INTEGER NOT NULL,
    "revenue" DECIMAL(14,2) NOT NULL,
    "spend" DECIMAL(14,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "channel_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opportunities" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "studyId" UUID,
    "findingId" UUID,
    "title" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "suggestion" TEXT,
    "step" TEXT,
    "quotes" JSONB NOT NULL DEFAULT '[]',
    "supportingSessionIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "affectedCount" INTEGER NOT NULL DEFAULT 0,
    "totalSessions" INTEGER NOT NULL DEFAULT 0,
    "evidenceStrength" TEXT NOT NULL DEFAULT 'inconclusive',
    "impact" "OpportunityRating" NOT NULL DEFAULT 'medium',
    "effort" "OpportunityRating" NOT NULL DEFAULT 'medium',
    "impactEdited" BOOLEAN NOT NULL DEFAULT false,
    "effortEdited" BOOLEAN NOT NULL DEFAULT false,
    "status" "OpportunityStatus" NOT NULL DEFAULT 'open',
    "learning" TEXT,
    "ownerAdded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experiments" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "opportunityId" UUID,
    "name" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "hypothesisSource" TEXT NOT NULL DEFAULT 'template',
    "changeDescription" TEXT NOT NULL DEFAULT '',
    "primaryMetric" TEXT,
    "secondaryMetrics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "minSamplePerVariant" INTEGER NOT NULL DEFAULT 1000,
    "status" "ExperimentStatus" NOT NULL DEFAULT 'draft',
    "approvedById" UUID,
    "approvedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "decision" "ExperimentDecision",
    "learning" TEXT,
    "isSimulated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experiments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experiment_variants" (
    "id" UUID NOT NULL,
    "experimentId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    "results" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experiment_variants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "channel_performance_projectId_date_channel_key" ON "channel_performance"("projectId", "date", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "opportunities_findingId_key" ON "opportunities"("findingId");

-- CreateIndex
CREATE INDEX "opportunities_projectId_idx" ON "opportunities"("projectId");

-- CreateIndex
CREATE INDEX "experiments_projectId_idx" ON "experiments"("projectId");

-- CreateIndex
CREATE INDEX "experiments_opportunityId_idx" ON "experiments"("opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "experiment_variants_experimentId_key_key" ON "experiment_variants"("experimentId", "key");

-- CreateIndex
CREATE INDEX "users_isGuest_guestExpiresAt_idx" ON "users"("isGuest", "guestExpiresAt");

-- AddForeignKey
ALTER TABLE "channel_performance" ADD CONSTRAINT "channel_performance_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "experiments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row level security with no policies, like the other production tables; Prisma connects as the owner and is not affected.
ALTER TABLE "channel_performance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "opportunities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "experiments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "experiment_variants" ENABLE ROW LEVEL SECURITY;
