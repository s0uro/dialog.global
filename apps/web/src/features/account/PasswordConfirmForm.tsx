import { passwordConfirmationSchema } from '@glucotrack/validation';
import { useTranslation } from 'react-i18next';
import { Alert, Button, PasswordField } from '../../components/ui/index.ts';
import { authErrorMessage } from '../auth/errors.ts';
import { useZodForm } from '../auth/useZodForm.ts';

interface Props {
  label: string;
  submitLabel: string;
  variant?: 'primary' | 'danger';
  pending: boolean;
  error: unknown;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

/** Inline "enter your password to confirm" form for sensitive account changes. */
export function PasswordConfirmForm({
  label,
  submitLabel,
  variant = 'primary',
  pending,
  error,
  onSubmit,
  onCancel,
}: Props) {
  const { t } = useTranslation(['account', 'common']);
  const form = useZodForm(passwordConfirmationSchema, { password: '' });
  return (
    <form
      onSubmit={form.handleSubmit((v) => onSubmit(v.password))}
      noValidate
      className="mt-4 flex flex-col gap-3 rounded-md border border-border bg-background p-4"
    >
      {error != null && <Alert tone="critical" title={authErrorMessage(t, error)} />}
      <PasswordField
        label={label}
        autoComplete="current-password"
        required
        autoFocus
        error={form.fieldError('password')}
        {...form.register('password')}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={variant} loading={pending}>
          {submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          {t('common:actions.cancel')}
        </Button>
      </div>
    </form>
  );
}
