-- الـ claim بيتقدم قبل ما صاحبه يبقى manager، فبنربطه بالمستخدم والنشاط مباشرة.
ALTER TABLE "claims" ALTER COLUMN "business_manager_id" DROP NOT NULL;
ALTER TABLE "claims" ADD COLUMN "claimant_id" UUID, ADD COLUMN "business_id" UUID;
ALTER TABLE "claims" ADD CONSTRAINT "claims_claimant_id_fkey"
  FOREIGN KEY ("claimant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "claims" ADD CONSTRAINT "claims_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- الأدوار الأساسية اللي الكود بيعتمد عليها.
INSERT INTO "roles" ("id", "name", "name_ar", "code") VALUES
  (gen_random_uuid(), 'Admin', 'مدير', 'admin'),
  (gen_random_uuid(), 'Reviewer', 'مراجع', 'reviewer'),
  (gen_random_uuid(), 'Inspector', 'مفتش', 'inspector')
ON CONFLICT DO NOTHING;
