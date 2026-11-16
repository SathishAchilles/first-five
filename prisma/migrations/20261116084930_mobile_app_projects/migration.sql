/*
  Warnings:

  - A unique constraint covering the columns `[pairingCodeHash]` on the table `sdk_tickets` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('web', 'ios', 'android');

-- AlterTable
ALTER TABLE "event_records" ADD COLUMN     "appVersion" TEXT,
ADD COLUMN     "platform" "Platform" NOT NULL DEFAULT 'web';

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "platform" "Platform" NOT NULL DEFAULT 'web';

-- AlterTable
ALTER TABLE "sdk_tickets" ADD COLUMN     "pairingCodeHash" TEXT,
ADD COLUMN     "pairingFailures" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "project_apps" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "platform" "Platform" NOT NULL,
    "appId" TEXT NOT NULL,
    "launchLinkBase" TEXT,
    "customScheme" TEXT,
    "installInstructions" TEXT,
    "installUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_apps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "project_apps_projectId_key" ON "project_apps"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "sdk_tickets_pairingCodeHash_key" ON "sdk_tickets"("pairingCodeHash");

-- AddForeignKey
ALTER TABLE "project_apps" ADD CONSTRAINT "project_apps_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
