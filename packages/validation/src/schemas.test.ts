import { describe, expect, it } from 'vitest';
import { loginSchema, newPasswordSchema, registerSchema, totpCodeSchema } from './schemas.ts';

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((i) => i.message) ?? [];

describe('auth schemas', () => {
  it('accepts a long passphrase and rejects short or repetitive passwords', () => {
    expect(newPasswordSchema.safeParse('correct horse battery').success).toBe(true);
    expect(messages(newPasswordSchema.safeParse('short'))).toContain(
      'validation:password.tooShort',
    );
    expect(messages(newPasswordSchema.safeParse('aaaaaaaaaaaa'))).toContain(
      'validation:password.tooSimple',
    );
    expect(messages(newPasswordSchema.safeParse('x'.repeat(129)))).toContain(
      'validation:password.tooLong',
    );
  });

  it('trims and validates email on login', () => {
    const ok = loginSchema.safeParse({ email: '  a@b.test ', password: 'x', rememberMe: false });
    expect(ok.success && ok.data.email).toBe('a@b.test');
    expect(
      messages(loginSchema.safeParse({ email: 'nope', password: 'x', rememberMe: false })),
    ).toContain('validation:email');
  });

  it('requires matching passwords and accepted terms on registration', () => {
    const base = {
      email: 'a@b.test',
      displayName: '',
      password: 'correct horse battery',
      confirmPassword: 'correct horse battery',
      acceptDisclaimer: true,
    };
    expect(registerSchema.safeParse(base).success).toBe(true);
    expect(messages(registerSchema.safeParse({ ...base, confirmPassword: 'other' }))).toContain(
      'validation:password.mismatch',
    );
    expect(messages(registerSchema.safeParse({ ...base, acceptDisclaimer: false }))).toContain(
      'validation:acceptDisclaimer',
    );
  });

  it('normalizes authenticator codes', () => {
    expect(totpCodeSchema.parse({ code: '123 456' }).code).toBe('123456');
    expect(messages(totpCodeSchema.safeParse({ code: '12345' }))).toContain('validation:totp');
  });
});
