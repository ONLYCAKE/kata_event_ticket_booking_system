import { z } from 'zod';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;

export const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Full name is required').max(100, 'Name is too long'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .regex(
        PASSWORD_REGEX,
        'Password must be 8-72 characters with uppercase, lowercase, and a number'
      ),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Full name is required').max(100, 'Name is too long'),
    email: z.string().trim().email('Please enter a valid email address'),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
    confirmNewPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const wantsPasswordChange = Boolean(
      data.currentPassword || data.newPassword || data.confirmNewPassword
    );
    if (!wantsPasswordChange) return;

    if (!data.currentPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Current password is required to change your password',
        path: ['currentPassword'],
      });
    }
    if (!data.newPassword || !PASSWORD_REGEX.test(data.newPassword)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'New password must be 8-72 characters with uppercase, lowercase, and a number',
        path: ['newPassword'],
      });
    }
    if (data.newPassword !== data.confirmNewPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'New passwords do not match',
        path: ['confirmNewPassword'],
      });
    }
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
