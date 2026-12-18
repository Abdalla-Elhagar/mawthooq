import { z } from 'zod';

export const CreateReviewSchema = z.object({
  branchId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  titleAr: z.string().trim().min(1).max(200),
  titleEn: z.string().trim().min(1).max(200),
  contentAr: z.string().trim().max(5000).optional(),
  contentEn: z.string().trim().max(5000).optional(),
});

export const UpdateReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    contentAr: z.string().trim().max(5000),
    contentEn: z.string().trim().max(5000),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const ReportReviewSchema = z.object({
  reason: z.enum(['spam', 'fake', 'inappropriate', 'conflict_of_interest']),
});

export const ReplyReviewSchema = z.object({
  contentAr: z.string().trim().min(1).max(5000),
  contentEn: z.string().trim().max(5000).optional(),
});
