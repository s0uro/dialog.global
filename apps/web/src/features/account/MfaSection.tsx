import type { AuthenticatorSetup } from '@glucotrack/shared-types';
import { totpCodeSchema } from '@glucotrack/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Badge, Button, Card, Spinner, TextField } from '../../components/ui/index.ts';
import { api } from '../../lib/api.ts';
import { authErrorMessage } from '../auth/errors.ts';
import { handleSessionError, sessionQueryKey } from '../auth/session.ts';
import { useZodForm } from '../auth/useZodForm.ts';
import { PasswordConfirmForm } from './PasswordConfirmForm.tsx';
import { RecoveryCodesPanel } from './RecoveryCodesPanel.tsx';

const mfaQueryKey = ['account', 'mfa'] as const;

/** Renders the otpauth URI as an SVG QR code locally — the secret never leaves the browser. */
function QrCode({ uri, label }: { uri: string; label: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let active = true;
    // The QR library is loaded only when someone actually sets up an authenticator.
    void import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toString(uri, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }),
      )
      .then((svg) => {
        if (active) setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      });
    return () => {
      active = false;
    };
  }, [uri]);
  return src ? (
    <img
      src={src}
      alt={label}
      width={192}
      height={192}
      className="rounded-md border border-border bg-white p-2"
    />
  ) : (
    <Spinner size="sm" />
  );
}

type Mode = 'idle' | 'setup' | 'codes' | 'disable' | 'regenerate';

export function MfaSection() {
  const { t } = useTranslation('account');
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('idle');
  const [setup, setSetup] = useState<AuthenticatorSetup>();
  const [codes, setCodes] = useState<string[]>([]);
  const [notice, setNotice] = useState<string>();

  const status = useQuery({
    queryKey: mfaQueryKey,
    queryFn: ({ signal }) => api.account.mfaStatus(signal),
  });
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: mfaQueryKey }),
      queryClient.invalidateQueries({ queryKey: sessionQueryKey }),
    ]);
  const onError = (error: unknown) => handleSessionError(queryClient, error);

  const start = useMutation({
    mutationFn: () => api.account.setupAuthenticator(),
    onSuccess: (data) => {
      setNotice(undefined);
      setSetup(data);
      setMode('setup');
    },
    onError,
  });
  const codeForm = useZodForm(totpCodeSchema, { code: '' });
  const enable = useMutation({
    mutationFn: (code: string) => api.account.enableMfa(code),
    onSuccess: (data) => {
      setCodes(data.recoveryCodes);
      setMode('codes');
      setNotice(t('settings.mfa.enabledNotice'));
      void refresh();
    },
    onError,
  });
  const disable = useMutation({
    mutationFn: (password: string) => api.account.disableMfa(password),
    onSuccess: () => {
      setMode('idle');
      setNotice(t('settings.mfa.disabledNotice'));
      void refresh();
    },
    onError,
  });
  const regenerate = useMutation({
    mutationFn: (password: string) => api.account.regenerateRecoveryCodes(password),
    onSuccess: (data) => {
      setCodes(data.recoveryCodes);
      setMode('codes');
      void refresh();
    },
    onError,
  });

  const enabled = status.data?.enabled ?? false;

  return (
    <Card id="security" title={t('settings.mfa.title')} className="scroll-mt-24">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-text">{t('settings.mfa.description')}</p>
        {status.data && (
          <Badge tone={enabled ? 'success' : 'neutral'}>
            {enabled ? t('settings.mfa.statusOn') : t('settings.mfa.statusOff')}
          </Badge>
        )}
      </div>

      {notice && mode !== 'codes' && (
        <div className="mt-4">
          <Alert tone="success" title={notice} />
        </div>
      )}
      {status.isPending && <Spinner size="sm" />}
      {status.isError && <Alert tone="critical" title={authErrorMessage(t, status.error)} />}

      {mode === 'codes' && (
        <RecoveryCodesPanel
          codes={codes}
          onDone={() => {
            setCodes([]);
            setMode('idle');
          }}
        />
      )}

      {mode === 'setup' && setup && (
        <div className="mt-4 flex flex-col gap-4">
          <h3 className="font-semibold text-navy">{t('settings.mfa.setupTitle')}</h3>
          <p className="text-text">{t('settings.mfa.step1')}</p>
          <QrCode uri={setup.authenticatorUri} label={t('settings.mfa.qrAlt')} />
          <div>
            <p className="text-sm text-text-muted">{t('settings.mfa.manualKey')}</p>
            <code className="mt-1 inline-block rounded bg-background px-2 py-1 font-mono text-base break-all text-text">
              {setup.sharedKey}
            </code>
          </div>
          <form
            noValidate
            onSubmit={codeForm.handleSubmit((v) => enable.mutate(v.code))}
            className="flex flex-col gap-3"
          >
            <p className="text-text">{t('settings.mfa.step2')}</p>
            {enable.isError && <Alert tone="critical" title={authErrorMessage(t, enable.error)} />}
            <TextField
              label={t('settings.mfa.code')}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              className="max-w-xs"
              error={codeForm.fieldError('code')}
              {...codeForm.register('code')}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={enable.isPending}>
                {t('settings.mfa.verify')}
              </Button>
              <Button variant="secondary" onClick={() => setMode('idle')}>
                {t('common:actions.cancel')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {mode !== 'codes' && mode !== 'setup' && status.data && (
        <div className="mt-4">
          {!enabled ? (
            <>
              {start.isError && <Alert tone="critical" title={authErrorMessage(t, start.error)} />}
              <Button onClick={() => start.mutate()} loading={start.isPending}>
                {t('settings.mfa.enable')}
              </Button>
            </>
          ) : (
            <>
              <p className="text-text">
                {t('settings.mfa.codesLeft', { count: status.data.recoveryCodesLeft })}
              </p>
              {mode === 'idle' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setMode('regenerate')}>
                    {t('settings.mfa.regenerate')}
                  </Button>
                  <Button variant="secondary" onClick={() => setMode('disable')}>
                    {t('settings.mfa.disable')}
                  </Button>
                </div>
              )}
              {mode === 'regenerate' && (
                <>
                  <p className="mt-3 text-sm text-text-muted">{t('settings.mfa.regenerateHint')}</p>
                  <PasswordConfirmForm
                    label={t('settings.mfa.passwordToConfirm')}
                    submitLabel={t('settings.mfa.regenerate')}
                    pending={regenerate.isPending}
                    error={regenerate.error}
                    onSubmit={(password) => regenerate.mutate(password)}
                    onCancel={() => setMode('idle')}
                  />
                </>
              )}
              {mode === 'disable' && (
                <>
                  <p className="mt-3 text-sm text-text-muted">{t('settings.mfa.disableHint')}</p>
                  <PasswordConfirmForm
                    label={t('settings.mfa.passwordToConfirm')}
                    submitLabel={t('settings.mfa.disable')}
                    variant="danger"
                    pending={disable.isPending}
                    error={disable.error}
                    onSubmit={(password) => disable.mutate(password)}
                    onCancel={() => setMode('idle')}
                  />
                </>
              )}
            </>
          )}
        </div>
      )}
    </Card>
  );
}
