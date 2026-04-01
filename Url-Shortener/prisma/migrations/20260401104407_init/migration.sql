-- CreateEnum
CREATE TYPE "SafetyStatus" AS ENUM ('SAFE', 'PENDING_RECHECK', 'BLOCKED');

-- CreateEnum
CREATE TYPE "SafetySource" AS ENUM ('HEURISTIC', 'BLOCKLIST', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "SafetyResult" AS ENUM ('PASS', 'WARN', 'BLOCK');

-- CreateTable
CREATE TABLE "Link" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "originalUrl" TEXT NOT NULL,
    "normalizedUrl" TEXT NOT NULL,
    "isCustomAlias" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "manageTokenHash" TEXT NOT NULL,
    "safetyStatus" "SafetyStatus" NOT NULL DEFAULT 'SAFE',
    "riskScore" INTEGER NOT NULL DEFAULT 0,
    "blockedReason" TEXT,
    "lastScannedAt" TIMESTAMP(3),
    "totalClicks" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClickEvent" (
    "id" BIGSERIAL NOT NULL,
    "linkId" TEXT NOT NULL,
    "clickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipHash" TEXT,
    "referrer" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "ClickEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LinkDailyStat" (
    "linkId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LinkDailyStat_pkey" PRIMARY KEY ("linkId","day")
);

-- CreateTable
CREATE TABLE "BlockedDomain" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "reason" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockedDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyScanLog" (
    "id" BIGSERIAL NOT NULL,
    "linkId" TEXT,
    "source" "SafetySource" NOT NULL,
    "result" "SafetyResult" NOT NULL,
    "reasonCode" TEXT NOT NULL,
    "rawScore" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyScanLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Link_code_key" ON "Link"("code");

-- CreateIndex
CREATE INDEX "ClickEvent_linkId_clickedAt_idx" ON "ClickEvent"("linkId", "clickedAt" DESC);

-- CreateIndex
CREATE INDEX "LinkDailyStat_linkId_day_idx" ON "LinkDailyStat"("linkId", "day" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "BlockedDomain_domain_key" ON "BlockedDomain"("domain");

-- CreateIndex
CREATE INDEX "SafetyScanLog_linkId_createdAt_idx" ON "SafetyScanLog"("linkId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "ClickEvent" ADD CONSTRAINT "ClickEvent_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LinkDailyStat" ADD CONSTRAINT "LinkDailyStat_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyScanLog" ADD CONSTRAINT "SafetyScanLog_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;
