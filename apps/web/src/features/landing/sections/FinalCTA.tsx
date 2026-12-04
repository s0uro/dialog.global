import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { primaryCta } from './Hero.tsx';

export function FinalCTA() {
  const { t } = useTranslation('landing');
  return (
    <section aria-labelledby="final-heading" className="relative overflow-hidden py-28 sm:py-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-full bg-[radial-gradient(60%_60%_at_50%_100%,rgb(22_140_134/0.12),transparent)]"
      />
      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
        <ScrollReveal variant="clip">
          <h2
            id="final-heading"
            className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.035em] text-navy"
          >
            {t('final.title')}
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={150}>
          <p className="mx-auto mt-6 max-w-xl text-lg text-text-muted">{t('final.body')}</p>
        </ScrollReveal>
        <ScrollReveal delay={250} className="mt-10 flex flex-col items-center gap-4">
          <Link to="/register" className={primaryCta}>
            {t('final.cta')}
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
          <p className="text-body-sm text-text-muted">{t('final.note')}</p>
        </ScrollReveal>
      </div>
    </section>
  );
}
