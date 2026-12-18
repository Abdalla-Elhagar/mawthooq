ALTER TABLE "branches"
  ADD COLUMN "reinspection_requested_at" TIMESTAMPTZ(6),
  ADD COLUMN "reinspection_reason" TEXT;
