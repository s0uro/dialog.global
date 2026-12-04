import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { useScrollProgress } from '../motion/useScrollProgress.ts';
import { primaryCtaOnDark } from './Hero.tsx';

export function FinalCTA() {
  const { t } = useTranslation('landing');
  const panel = useScrollProgress<HTMLElement>({ start: 1, end: 0.25 });
  return (
    // A navy panel that grows from an inset card to the full width as it scrolls into view.
    <section
      ref={panel}
      aria-labelledby="final-heading"
      className="scroll-expand relative overflow-hidden bg-navy py-28 text-white sm:py-44"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_115%,rgb(22_140_134/0.5),transparent_70%)]" />
        <div className="hero-aurora absolute -top-1/3 left-[-10%] size-[36rem] max-w-none rounded-full bg-[radial-gradient(closest-side,rgb(40_120_184/0.4),transparent)] [animation-delay:-6s]" />
      </div>
      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
        <ScrollReveal variant="clip">
          <h2
            id="final-heading"
            className="text-[clamp(2.5rem,7vw,5.75rem)] font-bold leading-[1] tracking-[-0.045em] text-white"
          >
            {t('final.title')}
          </h2>
        </ScrollReveal>
        <ScrollReveal delay={150}>
          <p className="mx-auto mt-6 max-w-xl text-lg text-white/80 sm:text-xl">
            {t('final.body')}
          </p>
        </ScrollReveal>
        <ScrollReveal delay={250} className="mt-10 flex flex-col items-center gap-4">
          <Link to="/register" className={primaryCtaOnDark}>
            {t('final.cta')}
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
          <p className="text-body-sm text-white/70">{t('final.note')}</p>
        </ScrollReveal>
      </div>
    </section>
  );
}
