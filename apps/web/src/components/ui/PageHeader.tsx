import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Small line above the title, e.g. today's date. */
  eyebrow?: ReactNode;
  actions?: ReactNode;
}

/** The single h1 of a page; also sets the document title. */
export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('appName')}`;
  }, [title, t]);
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="text-label text-text-muted">{eyebrow}</p>}
        <h1 className="mt-1 text-h1 text-navy">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-body text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
