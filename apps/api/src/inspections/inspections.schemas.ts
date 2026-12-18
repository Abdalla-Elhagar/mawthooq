import { z } from 'zod';

const CriterionSchema = z.object({
  id: z.string().trim().min(1).max(100),
  textAr: z.string().trim().min(1).max(1000),
  textEn: z.string().trim().max(1000).optional(),
  weight: z.number().positive().max(100),
  critical: z.boolean().optional(),
});

export const CriteriaSchema = z
  .array(CriterionSchema)
  .min(1)
  .max(200)
  .refine((items) => new Set(items.map((c) => c.id)).size === items.length, { message: 'Criterion ids must be unique' })
  .refine((items) => new Set(items.map((c) => c.textAr)).size === items.length, { message: 'Criterion texts must be unique' });

export const CreateTemplateSchema = z.object({
  nameAr: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  categoryId: z.string().uuid().optional(),
  criteria: CriteriaSchema,
});

export const NewVersionSchema = z.object({ criteria: CriteriaSchema });

export const AssignSchema = z.object({
  branchId: z.string().uuid(),
  templateVersionId: z.string().uuid(),
  inspectorId: z.string().uuid(),
});

export const DraftSchema = z.object({
  notesAr: z.string().trim().max(5000).optional(),
  notesEn: z.string().trim().max(5000).optional(),
  answers: z
    .array(z.object({ criterionId: z.string(), response: z.enum(['pass', 'fail', 'na']) }))
    .max(200)
    .refine((items) => new Set(items.map((a) => a.criterionId)).size === items.length, { message: 'Duplicate answers' }),
});

export const EvidenceSchema = z.object({
  url: z.url({ protocol: /^https$/ }).max(2000),
  key: z.string().trim().min(1).max(255),
  type: z.enum(['photo', 'video', 'note']),
});

export const DecisionSchema = z.object({
  outcome: z.enum(['approve', 'request_changes', 'suspend', 'revoke']),
  reasonAr: z.string().trim().max(5000).optional(),
  reasonEn: z.string().trim().max(5000).optional(),
});

export const CreateAppealSchema = z.object({
  decisionId: z.string().uuid(),
  titleAr: z.string().trim().min(1).max(200),
  titleEn: z.string().trim().min(1).max(200),
  groundsAr: z.string().trim().min(1).max(5000),
  groundsEn: z.string().trim().max(5000).optional(),
});

export const DecideAppealSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminDecision: z.string().trim().min(1).max(5000),
});
