import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../lib/cn.ts';

/** Visible marker on every illustration: the values shown are examples, not anyone's data. */
export function ExampleBadge({
  className,
  tone = 'light',
}: {
  className?: string;
  tone?: 'light' | 'dark';
}) {
  const { t } = useTranslation('landing');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption whitespace-nowrap',
        tone === 'light'
          ? 'border border-border bg-surface text-text-muted'
          : 'border border-white/25 bg-white/10 text-white',
        className,
      )}
    >
      <FlaskConical aria-hidden="true" size={13} />
      {t('example.badge')}
    </span>
  );
}
