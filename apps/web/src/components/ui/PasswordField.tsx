import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextField, type TextFieldProps } from './TextField.tsx';

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'endAdornment' | 'suffix'>;

/** Password input with a show/hide toggle (helps people with motor or cognitive impairments). */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(props, ref) {
    const { t } = useTranslation('auth');
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;
    return (
      <TextField
        ref={ref}
        {...props}
        type={visible ? 'text' : 'password'}
        spellCheck={false}
        autoCapitalize="none"
        endAdornment={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            aria-label={visible ? t('hidePassword') : t('showPassword')}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-background hover:text-navy"
          >
            <Icon aria-hidden="true" size={20} />
          </button>
        }
      />
    );
  },
);
