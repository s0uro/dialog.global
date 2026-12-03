import { z } from 'zod';
import { GLUCOSE_UNITS, SUPPORTED_LANGUAGES } from '@glucotrack/shared-types';
import { isPlausibleGlucose } from './glucose.ts';

/**
 * Zod schemas used by client forms. Error messages are translation keys (namespace
 * `validation`), resolved by the UI so validation errors are localized.
 */
export const glucoseUnitSchema = z.enum(GLUCOSE_UNITS);

export const languageSchema = z.enum(SUPPORTED_LANGUAGES);

export const glucoseValueSchema = z
  .object({
    value: z.number({ error: 'validation:required' }).finite({ error: 'validation:number' }),
    unit: glucoseUnitSchema,
  })
  .refine((reading) => isPlausibleGlucose(reading.value, reading.unit), {
    message: 'validation:glucose.outOfRange',
    path: ['value'],
  });

export type GlucoseValueInput = z.infer<typeof glucoseValueSchema>;

/** Password rules mirror the API (ASP.NET Core Identity options): 10–128 characters, 4 distinct. */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const emailSchema = z
  .string()
  .trim()
  .min(1, { error: 'validation:required' })
  .max(256, { error: 'validation:email' })
  .pipe(z.email({ error: 'validation:email' }));

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, { error: 'validation:password.tooShort' })
  .max(PASSWORD_MAX_LENGTH, { error: 'validation:password.tooLong' })
  .refine((value) => new Set(value).size >= 4, { error: 'validation:password.tooSimple' });

const requiredText = z.string().min(1, { error: 'validation:required' });

/**
 * "Passwords match" check that runs as soon as both password fields are filled, even while
 * other fields of the form are still invalid (zod skips object refinements by default then).
 */
const passwordsMatch = {
  message: 'validation:password.mismatch',
  path: ['confirmPassword'],
  when: (payload: { value: unknown }) => {
    const v = payload.value as { password?: unknown; confirmPassword?: unknown };
    return (
      typeof v.password === 'string' &&
      typeof v.confirmPassword === 'string' &&
      v.confirmPassword !== ''
    );
  },
};

export const loginSchema = z.object({
  email: emailSchema,
  password: requiredText,
  rememberMe: z.boolean(),
});
export type LoginFormInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: emailSchema,
    displayName: z.string().trim().max(100, { error: 'validation:tooLong' }),
    password: newPasswordSchema,
    confirmPassword: z.string(),
    acceptDisclaimer: z.literal(true, { error: 'validation:acceptDisclaimer' }),
  })
  .refine((v) => v.password === v.confirmPassword, passwordsMatch);
export type RegisterFormInput = z.infer<typeof registerSchema>;

export const emailOnlySchema = z.object({ email: emailSchema });
export type EmailOnlyInput = z.infer<typeof emailOnlySchema>;

export const resetPasswordSchema = z
  .object({ password: newPasswordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, passwordsMatch);
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: requiredText,
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, passwordsMatch);
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const passwordConfirmationSchema = z.object({ password: requiredText });
export type PasswordConfirmationInput = z.infer<typeof passwordConfirmationSchema>;

/** A 6-digit authenticator code; spaces are ignored. */
export const totpCodeSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/\s+/g, ''))
    .pipe(z.string().regex(/^\d{6}$/, { error: 'validation:totp' })),
});
export type TotpCodeInput = z.input<typeof totpCodeSchema>;
