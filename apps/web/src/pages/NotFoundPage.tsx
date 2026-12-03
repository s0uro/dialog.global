import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function NotFoundPage() {
  const { t } = useTranslation('errors');
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold text-navy">{t('notFound.title')}</h1>
      <p className="mt-3 text-text-muted">{t('notFound.body')}</p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-navy px-4 font-semibold text-on-primary hover:bg-navy-hover"
      >
        {t('notFound.home')}
      </Link>
    </div>
  );
}
