-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "nickname" TEXT,
    "originLocation" TEXT,
    "occupation" TEXT,
    "keyDecision" TEXT NOT NULL,
    "regret" TEXT,
    "ambition" TEXT,
    "signature" TEXT NOT NULL,
    "biography" TEXT NOT NULL,
    "originalExistenceSummary" TEXT NOT NULL,
    "departmentNote" TEXT NOT NULL,
    "portraitSeed" TEXT NOT NULL,
    "originRealityCode" TEXT NOT NULL DEFAULT 'R01',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "observationStatus" TEXT NOT NULL DEFAULT 'ONGOING',
    "visitedRealities" JSONB NOT NULL DEFAULT '["R01"]',
    "personalTimeline" JSONB NOT NULL DEFAULT '[]',
    "discoveries" JSONB NOT NULL DEFAULT '[]',
    "lastWorldTickAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reality" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "atmosphereTheme" TEXT NOT NULL,
    "paletteAccent" TEXT NOT NULL,
    "lightingMood" TEXT NOT NULL,
    "architectureStyle" TEXT NOT NULL,
    "soundProfile" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "rules" JSONB NOT NULL,
    "population" TEXT NOT NULL,
    "history" TEXT NOT NULL,
    "knownAnomalies" JSONB NOT NULL,
    "accessStatus" TEXT NOT NULL DEFAULT 'ACCESSIBLE',
    "restrictionReason" TEXT,
    "globalState" TEXT NOT NULL DEFAULT 'STABLE',
    "depthTier" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reality_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RealityConnection" (
    "id" UUID NOT NULL,
    "fromRealityId" UUID NOT NULL,
    "toRealityId" UUID NOT NULL,
    "connectionType" TEXT NOT NULL,
    "stability" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RealityConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlternateLife" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "realityCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "biography" TEXT NOT NULL,
    "personality" TEXT NOT NULL,
    "lifeEvents" JSONB NOT NULL,
    "regrets" JSONB NOT NULL,
    "secrets" JSONB NOT NULL,
    "relationshipToOriginal" TEXT NOT NULL,
    "divergencePoint" TEXT NOT NULL,
    "portraitConfig" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlternateLife_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Character" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "realityCode" TEXT NOT NULL,
    "alternateLifeId" UUID,
    "isCanonical" BOOLEAN NOT NULL DEFAULT false,
    "caseCode" TEXT,
    "personaPrompt" TEXT NOT NULL,
    "biography" TEXT NOT NULL,
    "appearanceConfig" JSONB NOT NULL,
    "secrecyLevel" TEXT NOT NULL DEFAULT 'CONFIDENTIAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CharacterMemory" (
    "id" UUID NOT NULL,
    "characterId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "memoryType" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CharacterMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "characterId" UUID,
    "alternateLifeId" UUID,
    "isWatson" BOOLEAN NOT NULL DEFAULT false,
    "title" TEXT NOT NULL,
    "contextTag" TEXT NOT NULL DEFAULT 'office',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "sender" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "expression" TEXT,
    "suggestedReplies" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Case" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "classification" TEXT NOT NULL DEFAULT 'CONFIDENTIAL',
    "priority" TEXT NOT NULL DEFAULT 'HIGH',
    "summary" TEXT NOT NULL,
    "openingBrief" TEXT NOT NULL,
    "connectedRealities" JSONB NOT NULL,
    "decisionOptions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Case_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectCase" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "progress" INTEGER NOT NULL DEFAULT 15,
    "discoveredEvidenceIds" JSONB NOT NULL DEFAULT '[]',
    "interviewedWitnessIds" JSONB NOT NULL DEFAULT '[]',
    "boardLinks" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT NOT NULL DEFAULT '',
    "outcomeSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubjectCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evidence" (
    "id" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "evidenceType" TEXT NOT NULL,
    "realityCode" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "inspectableDetails" JSONB NOT NULL,
    "hiddenClue" TEXT NOT NULL,
    "redactionText" TEXT,
    "isClassified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaseDecision" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "optionKey" TEXT NOT NULL,
    "choiceLabel" TEXT NOT NULL,
    "rationale" TEXT,
    "consequenceSummary" TEXT NOT NULL,
    "worldImpactTag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CaseDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorldEvent" (
    "id" UUID NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'GLOBAL',
    "subjectId" UUID,
    "realityCode" TEXT,
    "eventType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "payload" JSONB,
    "scheduledFor" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorldEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GlobalIncident" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'INVESTIGATING',
    "severity" TEXT NOT NULL DEFAULT 'ELEVATED',
    "affectedRealities" JSONB NOT NULL,
    "timeline" JSONB NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 20,
    "targetContributions" INTEGER NOT NULL DEFAULT 5,
    "canonicalResolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GlobalIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncidentContribution" (
    "id" UUID NOT NULL,
    "incidentId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "subjectCodeSnapshot" TEXT NOT NULL,
    "realityCode" TEXT NOT NULL,
    "evidenceCode" TEXT NOT NULL,
    "findingSummary" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "verifiedBy" TEXT NOT NULL DEFAULT 'CONTINUITY_CHECKER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IncidentContribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatsonRelationship" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "trustScore" INTEGER NOT NULL DEFAULT 55,
    "suspicionScore" INTEGER NOT NULL DEFAULT 20,
    "currentMood" TEXT NOT NULL DEFAULT 'curious',
    "lastExpression" TEXT NOT NULL DEFAULT 'curious',
    "lastProactiveAt" TIMESTAMP(3),
    "greetedCount" INTEGER NOT NULL DEFAULT 0,
    "rememberedFacts" JSONB NOT NULL DEFAULT '[]',
    "activeContext" TEXT NOT NULL DEFAULT 'office',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WatsonRelationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "linkTarget" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorldClock" (
    "id" UUID NOT NULL,
    "singletonKey" TEXT NOT NULL DEFAULT 'CANONICAL',
    "cycleNumber" INTEGER NOT NULL DEFAULT 418,
    "eraLabel" TEXT NOT NULL DEFAULT 'EPOCH IV — MERIDIAN DRIFT',
    "anomalyIndex" INTEGER NOT NULL DEFAULT 37,
    "lastTickAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorldClock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_userId_key" ON "Subject"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_subjectCode_key" ON "Subject"("subjectCode");

-- CreateIndex
CREATE UNIQUE INDEX "Reality_code_key" ON "Reality"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Reality_orderIndex_key" ON "Reality"("orderIndex");

-- CreateIndex
CREATE INDEX "RealityConnection_fromRealityId_idx" ON "RealityConnection"("fromRealityId");

-- CreateIndex
CREATE INDEX "RealityConnection_toRealityId_idx" ON "RealityConnection"("toRealityId");

-- CreateIndex
CREATE UNIQUE INDEX "RealityConnection_fromRealityId_toRealityId_key" ON "RealityConnection"("fromRealityId", "toRealityId");

-- CreateIndex
CREATE INDEX "AlternateLife_subjectId_idx" ON "AlternateLife"("subjectId");

-- CreateIndex
CREATE INDEX "AlternateLife_realityCode_idx" ON "AlternateLife"("realityCode");

-- CreateIndex
CREATE UNIQUE INDEX "Character_code_key" ON "Character"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Character_alternateLifeId_key" ON "Character"("alternateLifeId");

-- CreateIndex
CREATE INDEX "Character_realityCode_idx" ON "Character"("realityCode");

-- CreateIndex
CREATE INDEX "Character_caseCode_idx" ON "Character"("caseCode");

-- CreateIndex
CREATE INDEX "CharacterMemory_characterId_subjectId_idx" ON "CharacterMemory"("characterId", "subjectId");

-- CreateIndex
CREATE INDEX "Conversation_subjectId_isWatson_idx" ON "Conversation"("subjectId", "isWatson");

-- CreateIndex
CREATE INDEX "Conversation_subjectId_characterId_idx" ON "Conversation"("subjectId", "characterId");

-- CreateIndex
CREATE INDEX "Conversation_subjectId_alternateLifeId_idx" ON "Conversation"("subjectId", "alternateLifeId");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Case_code_key" ON "Case"("code");

-- CreateIndex
CREATE INDEX "SubjectCase_subjectId_idx" ON "SubjectCase"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "SubjectCase_subjectId_caseId_key" ON "SubjectCase"("subjectId", "caseId");

-- CreateIndex
CREATE UNIQUE INDEX "Evidence_code_key" ON "Evidence"("code");

-- CreateIndex
CREATE INDEX "Evidence_caseId_idx" ON "Evidence"("caseId");

-- CreateIndex
CREATE INDEX "Evidence_realityCode_idx" ON "Evidence"("realityCode");

-- CreateIndex
CREATE INDEX "CaseDecision_subjectId_idx" ON "CaseDecision"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "CaseDecision_subjectId_caseId_key" ON "CaseDecision"("subjectId", "caseId");

-- CreateIndex
CREATE INDEX "WorldEvent_scope_scheduledFor_idx" ON "WorldEvent"("scope", "scheduledFor");

-- CreateIndex
CREATE INDEX "WorldEvent_subjectId_processedAt_idx" ON "WorldEvent"("subjectId", "processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GlobalIncident_code_key" ON "GlobalIncident"("code");

-- CreateIndex
CREATE INDEX "IncidentContribution_incidentId_createdAt_idx" ON "IncidentContribution"("incidentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "IncidentContribution_incidentId_subjectId_evidenceCode_key" ON "IncidentContribution"("incidentId", "subjectId", "evidenceCode");

-- CreateIndex
CREATE UNIQUE INDEX "WatsonRelationship_subjectId_key" ON "WatsonRelationship"("subjectId");

-- CreateIndex
CREATE INDEX "Notification_subjectId_isRead_createdAt_idx" ON "Notification"("subjectId", "isRead", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorldClock_singletonKey_key" ON "WorldClock"("singletonKey");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RealityConnection" ADD CONSTRAINT "RealityConnection_fromRealityId_fkey" FOREIGN KEY ("fromRealityId") REFERENCES "Reality"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RealityConnection" ADD CONSTRAINT "RealityConnection_toRealityId_fkey" FOREIGN KEY ("toRealityId") REFERENCES "Reality"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlternateLife" ADD CONSTRAINT "AlternateLife_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_alternateLifeId_fkey" FOREIGN KEY ("alternateLifeId") REFERENCES "AlternateLife"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_alternateLifeId_fkey" FOREIGN KEY ("alternateLifeId") REFERENCES "AlternateLife"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectCase" ADD CONSTRAINT "SubjectCase_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectCase" ADD CONSTRAINT "SubjectCase_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evidence" ADD CONSTRAINT "Evidence_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseDecision" ADD CONSTRAINT "CaseDecision_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseDecision" ADD CONSTRAINT "CaseDecision_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorldEvent" ADD CONSTRAINT "WorldEvent_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentContribution" ADD CONSTRAINT "IncidentContribution_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "GlobalIncident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentContribution" ADD CONSTRAINT "IncidentContribution_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatsonRelationship" ADD CONSTRAINT "WatsonRelationship_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

