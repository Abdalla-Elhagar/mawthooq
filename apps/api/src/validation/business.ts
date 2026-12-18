import { z } from 'zod';

export const CreateBusinessSchema = z.object({
  nameAr: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  categoryId: z.string().uuid().optional(),
  ownerContact: z.string().trim().max(500).optional(),
});

export const UpdateBusinessSchema = z
  .object({
    nameAr: z.string().trim().min(2).max(200),
    nameEn: z.string().trim().min(2).max(200),
    categoryId: z.string().uuid(),
    status: z.enum(['pending', 'active', 'suspended']),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });
