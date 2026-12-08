ALTER TABLE "ColloquiumApplication"
  ADD COLUMN "plansSavedAt" TIMESTAMP(3),
  ADD COLUMN "expectedArrival" TEXT,
  ADD COLUMN "needsHostel" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "galaDinner" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "willPresent" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "appliedWorkshops" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "workshopChoices" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "acceptedAttendeeInvite" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "presentationVerifiedAt" TIMESTAMP(3);

ALTER TABLE "Session_" ADD COLUMN "workshopKey" TEXT;
CREATE UNIQUE INDEX "Session__editionId_workshopKey_key" ON "Session_" ("editionId", "workshopKey");
