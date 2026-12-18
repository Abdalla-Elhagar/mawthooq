import { z } from 'zod';

export const SignupSchema = z.object({
  email: z.string().trim().email().max(254),
  // bcrypt بيتجاهل أي حاجة بعد 72 بايت، فنحدد الحد الأقصى.
  password: z.string().min(8).max(72),
  nameAr: z.string().trim().min(2).max(100),
  nameEn: z.string().trim().min(2).max(100),
});
