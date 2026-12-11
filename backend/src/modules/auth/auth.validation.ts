import { z } from 'zod';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z
      .string()
      .regex(
        PASSWORD_REGEX,
        'Password must be 8-72 characters and include uppercase, lowercase, and a number'
      ),
  })
  .strip();

export const loginSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  })
  .strip();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
    email: z.string().trim().email('Valid email is required').toLowerCase().optional(),
    currentPassword: z.string().min(1, 'Current password is required').optional(),
    newPassword: z
      .string()
      .regex(
        PASSWORD_REGEX,
        'New password must be 8-72 characters and include uppercase, lowercase, and a number'
      )
      .optional(),
  })
  .strip()
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: 'Current password is required to set a new password',
    path: ['currentPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'Verification token is required'),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email('Valid email address is required').transform((v) => v.toLowerCase()),
});
