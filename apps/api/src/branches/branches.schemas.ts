import { z } from 'zod';
import { PaginationSchema } from '../validation/index.js';

export const BranchFieldsSchema = z.object({
  nameAr: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  address: z.string().trim().min(3).max(1000),
  governorateId: z.string().uuid(),
  cityId: z.string().uuid(),
  areaId: z.string().uuid().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().trim().max(3000).nullable().optional(),
  phone: z.string().trim().max(50).regex(/^\+?[0-9\s-]+$/).nullable().optional(),
  whatsapp: z.string().trim().max(50).regex(/^\+?[0-9\s-]+$/).nullable().optional(),
  openingHours: z.string().trim().max(1000).nullable().optional(),
});

export const CreateBranchSchema = BranchFieldsSchema.extend({ businessId: z.string().uuid() });

export const UpdateBranchSchema = BranchFieldsSchema.partial()
  .extend({ status: z.enum(['active', 'inactive', 'pending']).optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const BranchSearchSchema = PaginationSchema.extend({
  sort: z
    .enum(['relevance', 'community_rating', 'inspection_score', 'distance', 'newest', 'most_reviewed'])
    .default('relevance'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  businessId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  governorateId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  areaId: z.string().uuid().optional(),
  openNow: z.coerce.boolean().optional(),
  verificationStatus: z
    .enum(['pending', 'verified', 'suspended', 'revoked', 'expired', 'under_review'])
    .optional(),
});

export const ReinspectionRequestSchema = z.object({
  reason: z.string().trim().min(5).max(2000),
});

export const CreateBranchRequestSchema = z.object({
  businessId: z.string().uuid(),
  reason: z.string().trim().min(5).max(2000),
});

export const DecideBranchRequestSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminNotes: z.string().trim().max(2000).optional(),
});
