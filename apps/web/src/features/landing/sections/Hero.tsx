import { ArrowRight, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DashboardMockup } from '../mockups/DashboardMockup.tsx';
import { useEntryDemo } from '../mockups/useEntryDemo.ts';
import { ProductShowcase } from '../ProductShowcase.tsx';

export const primaryCta =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-7 font-semibold text-on-primary shadow-[0_10px_30px_-10px_rgb(22_50_79/0.55)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-navy-hover hover:shadow-[0_16px_40px_-12px_rgb(22_50_79/0.6)]';

/** Primary action on navy backgrounds (hero, closing call to action). */
export const primaryCtaOnDark =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy shadow-[0_10px_40px_-10px_rgb(40_120_184/0.7)] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgb(22_140_134/0.8)]';

export function Hero() {
  const { t } = useTranslation('landing');
  const { ref, state, replay, playing } = useEntryDemo();

  return (
    <section aria-labelledby="hero-heading" className="relative -mt-16 bg-navy pt-16 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgb(22_140_134/0.28),transparent_60%)]"
      />
      <div className="relative mx-auto grid max-w-6xl gap-7 px-5 py-9 sm:gap-9 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-4xl text-center">
          <p className="text-caption font-semibold tracking-wider text-white/75 uppercase">
            {t('hero.eyebrow')}
          </p>
          <h1
            id="hero-heading"
            className="mt-4 text-balance text-[clamp(2.25rem,4.4vw,4.2rem)] font-bold leading-[1.05] tracking-[-0.045em]"
          >
            {t('hero.titleLine1')}{' '}
            <span className="hero-gradient block">{t('hero.titleLine2')}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            {t('hero.body')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link to="/register" className={primaryCtaOnDark}>
              {t('hero.ctaPrimary')}
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <a
              href="#product"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-white/85 underline decoration-white/40 underline-offset-4 hover:text-white"
            >
              {t('hero.ctaSecondary')}
            </a>
          </div>
        </div>
        <figure className="mx-auto w-full min-w-0 max-w-4xl">
          <div ref={ref} className="text-text">
            <ProductShowcase>
              <DashboardMockup entry={state} />
            </ProductShowcase>
          </div>
          <figcaption className="mt-2 text-center text-caption text-white/80">
            <div className="flex flex-wrap items-center justify-center gap-x-4">
              <span>{t('example.entryCaption')}</span>
              <button
                type="button"
                onClick={replay}
                disabled={playing}
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-white hover:underline disabled:opacity-60 motion-reduce:hidden"
              >
                <RotateCcw aria-hidden="true" size={14} />
                {t('mockup.replay')}
              </button>
            </div>
            <p className="mt-1">
              <strong>{t('developmentNotice.title')}</strong>
              {' · '}
              {t('developmentNotice.body')}
            </p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
