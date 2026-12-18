ALTER TABLE "branches"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "phone" VARCHAR(50),
  ADD COLUMN "whatsapp" VARCHAR(50),
  ADD COLUMN "opening_hours" TEXT;

CREATE TABLE "review_history" (
  "id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "edited_by_id" UUID,
  "old_rating" INTEGER NOT NULL,
  "old_content_ar" TEXT,
  "old_content_en" TEXT,
  "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "review_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "review_history_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_history_edited_by_id_fkey" FOREIGN KEY ("edited_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "review_history_review_id_idx" ON "review_history"("review_id");
