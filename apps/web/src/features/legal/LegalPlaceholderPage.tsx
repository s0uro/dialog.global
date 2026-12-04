import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '../../components/ui/index.ts';
import { commitments } from '../landing/sections/About.tsx';

/**
 * Honest placeholder until the legal texts exist: says they are in preparation and lists the
 * commitments already made, instead of publishing an unreviewed policy.
 */
export function LegalPlaceholderPage({ document }: { document: 'privacy' | 'terms' }) {
  const { t } = useTranslation('landing');
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <PageHeader eyebrow={t('legal.draft')} title={t(`legal.${document}Title`)} />
      <p className="mt-6 text-lg leading-relaxed text-text">{t(`legal.${document}Body`)}</p>
      <h2 className="mt-12 text-h2 text-navy">{t('legal.commitments')}</h2>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {commitments.map((key) => (
          <li key={key} className="py-5">
            <h3 className="text-h3 text-navy">{t(`principles.${key}.title`)}</h3>
            <p className="mt-1.5 text-body text-text-muted">{t(`principles.${key}.body`)}</p>
          </li>
        ))}
      </ul>
      <Link
        to="/"
        className="mt-10 inline-flex min-h-11 items-center gap-2 font-semibold text-clinical-blue-text hover:underline"
      >
        <ArrowLeft aria-hidden="true" size={18} />
        {t('legal.back')}
      </Link>
    </div>
  );
}
