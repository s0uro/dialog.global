import { formatDateTime } from '@glucotrack/i18n';
import { changePasswordSchema, type ChangePasswordInput } from '@glucotrack/validation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Alert, Button, Card, Checkbox, PasswordField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { applyServerFieldErrors, authErrorMessage } from '../auth/errors.ts';
import { handleSessionError, useCurrentUser, useLeaveSession } from '../auth/session.ts';
import { useZodForm } from '../auth/useZodForm.ts';
import { MfaSection } from './MfaSection.tsx';
import { PasswordConfirmForm } from './PasswordConfirmForm.tsx';

function ProfileSection() {
  const { t, i18n } = useTranslation(['account', 'common']);
  const { data: user } = useCurrentUser();
  if (!user) return null;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <Card title={t('settings.profile.title')}>
      <dl className="grid gap-3 sm:grid-cols-[max-content_1fr] sm:gap-x-6">
        <dt className="font-medium text-text-muted">{t('settings.profile.email')}</dt>
        <dd className="break-all text-text">{user.email}</dd>
        <dt className="font-medium text-text-muted">{t('settings.profile.memberSince')}</dt>
        <dd className="text-text">
          {formatDateTime(user.createdAtUtc, i18n.resolvedLanguage ?? 'en', timeZone, {
            dateStyle: 'long',
          })}
        </dd>
        <dt className="font-medium text-text-muted">{t('settings.profile.language')}</dt>
        <dd className="text-text">{t(`common:language.${user.preferredLanguage}`)}</dd>
      </dl>
    </Card>
  );
}

function ChangePasswordSection() {
  const { t } = useTranslation('account');
  const queryClient = useQueryClient();
  const form = useZodForm(changePasswordSchema, {
    currentPassword: '',
    password: '',
    confirmPassword: '',
  });
  const change = useMutation({
    mutationFn: (v: ChangePasswordInput) =>
      api.account.changePassword(v.currentPassword, v.password),
    onSuccess: () => form.reset(),
    onError: (error) => {
      handleSessionError(queryClient, error);
      applyServerFieldErrors(error, form.setError, {
        newPassword: 'password',
        currentPassword: 'currentPassword',
      });
    },
  });
  const generalError =
    change.isError && !(change.error as { isValidation?: boolean }).isValidation
      ? change.error
      : undefined;

  return (
    <Card title={t('settings.password.title')}>
      <form
        onSubmit={form.handleSubmit((v) => change.mutate(v))}
        noValidate
        className="flex max-w-md flex-col gap-4"
      >
        {change.isSuccess && <Alert tone="success" title={t('settings.password.success')} />}
        {generalError != null && (
          <Alert tone="critical" title={authErrorMessage(t, generalError)} />
        )}
        <PasswordField
          label={t('settings.password.current')}
          autoComplete="current-password"
          required
          error={form.fieldError('currentPassword')}
          {...form.register('currentPassword')}
        />
        <PasswordField
          label={t('settings.password.new')}
          hint={t('auth:register.passwordHint')}
          autoComplete="new-password"
          required
          error={form.fieldError('password')}
          {...form.register('password')}
        />
        <PasswordField
          label={t('settings.password.confirm')}
          autoComplete="new-password"
          required
          error={form.fieldError('confirmPassword')}
          {...form.register('confirmPassword')}
        />
        <Button type="submit" loading={change.isPending} className="self-start">
          {t('settings.password.submit')}
        </Button>
      </form>
    </Card>
  );
}

function SessionsSection() {
  const { t } = useTranslation('account');
  const leave = useLeaveSession();
  const everywhere = useMutation({
    mutationFn: () => api.auth.logoutEverywhere(),
    onSettled: () => leave('/login'),
  });
  return (
    <Card title={t('settings.sessions.title')}>
      <p className="text-text">{t('settings.sessions.body')}</p>
      <Button
        variant="secondary"
        className="mt-4"
        loading={everywhere.isPending}
        onClick={() => everywhere.mutate()}
      >
        {t('settings.sessions.signOutEverywhere')}
      </Button>
    </Card>
  );
}

function DeleteAccountSection() {
  const { t } = useTranslation('account');
  const queryClient = useQueryClient();
  const leave = useLeaveSession();
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const remove = useMutation({
    mutationFn: (password: string) => api.account.delete(password),
    onSuccess: () => leave('/account-deleted'),
    onError: (error) => handleSessionError(queryClient, error),
  });

  return (
    <Card title={t('settings.delete.title')} className="border-critical">
      <p className="text-text">{t('settings.delete.body')}</p>
      {!open ? (
        <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
          {t('settings.delete.start')}
        </Button>
      ) : (
        <>
          <Checkbox
            className="mt-4"
            label={t('settings.delete.understand')}
            checked={understood}
            onChange={(e) => setUnderstood(e.target.checked)}
          />
          {understood && (
            <PasswordConfirmForm
              label={t('settings.delete.password')}
              submitLabel={t('settings.delete.submit')}
              variant="danger"
              pending={remove.isPending}
              error={remove.error}
              onSubmit={(password) => remove.mutate(password)}
              onCancel={() => {
                setOpen(false);
                setUnderstood(false);
              }}
            />
          )}
        </>
      )}
    </Card>
  );
}

export function SettingsPage() {
  const { t } = useTranslation(['account', 'common']);
  const location = useLocation();
  useEffect(() => {
    document.title = `${t('settings.title')} · ${t('common:appName')}`;
  }, [t]);
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [location.hash]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold text-navy">{t('settings.title')}</h1>
      <ProfileSection />
      <MfaSection />
      <ChangePasswordSection />
      <SessionsSection />
      <DeleteAccountSection />
    </div>
  );
}
