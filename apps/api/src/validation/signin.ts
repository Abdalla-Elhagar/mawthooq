import { z } from 'zod';

export const SigninSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});
