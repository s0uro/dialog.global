import { ArrowRight, RotateCcw } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DashboardMockup } from '../mockups/DashboardMockup.tsx';
import { useEntryDemo } from '../mockups/useEntryDemo.ts';
import { useParallax } from '../motion/useParallax.ts';
import { ProductShowcase } from '../ProductShowcase.tsx';

const delay = (ms: number) => ({ '--hero-delay': `${ms}ms` }) as CSSProperties;

export const primaryCta =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-6 font-semibold text-on-primary shadow-[0_10px_24px_-10px_rgb(22_50_79/0.6)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-navy-hover hover:shadow-[0_14px_28px_-10px_rgb(22_50_79/0.6)]';
export const secondaryCta =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-border-strong bg-surface/70 px-6 font-semibold text-navy backdrop-blur transition-colors duration-300 hover:bg-surface';

export function Hero() {
  const { t } = useTranslation('landing');
  const glow = useParallax<HTMLDivElement>(-0.12);
  const visual = useParallax<HTMLDivElement>(0.04);
  const { ref: demoRef, state: demoState, replay, playing } = useEntryDemo();

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-x-clip">
      {/* Soft clinical light behind the headline; drifts very slightly on scroll (desktop). */}
      <div
        ref={glow}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 h-[52rem]"
      >
        <div className="mx-auto h-full max-w-5xl bg-[radial-gradient(closest-side,rgb(40_120_184/0.16),transparent)]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(22_50_79/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-6xl px-5 pt-14 text-center sm:px-8 sm:pt-20 lg:pt-28">
        <p className="hero-in text-label tracking-wide text-teal-text uppercase" style={delay(0)}>
          {t('hero.eyebrow')}
        </p>
        <h1
          id="hero-heading"
          className="mx-auto mt-5 max-w-5xl text-[clamp(2.4rem,7vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.035em] text-navy"
        >
          <span className="hero-line">
            <span style={delay(100)}>{t('hero.titleLine1')}</span>
          </span>{' '}
          <span className="hero-line">
            <span style={delay(220)} className="text-clinical-blue-text">
              {t('hero.titleLine2')}
            </span>
          </span>
        </h1>
        <p
          className="hero-in mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-text sm:text-xl"
          style={delay(420)}
        >
          {t('hero.body')}
        </p>
        <div
          className="hero-in mt-9 flex flex-col justify-center gap-3 sm:flex-row"
          style={delay(560)}
        >
          <Link to="/register" className={primaryCta}>
            {t('hero.ctaPrimary')}
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
          <a href="#product" className={secondaryCta}>
            {t('hero.ctaSecondary')}
          </a>
        </div>
        <p
          className="hero-in mx-auto mt-6 max-w-xl text-body-sm text-text-muted"
          style={delay(680)}
        >
          <span
            aria-hidden="true"
            className="mr-2 inline-block size-2 rounded-full bg-teal align-middle"
          />
          <strong className="font-semibold text-text">{t('developmentNotice.title')}</strong>
          {' · '}
          {t('developmentNotice.body')}
        </p>
      </div>

      {/* The product preview overlaps the boundary with the next (white) section. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38%] bg-surface" />
      <figure className="relative mx-auto mt-14 max-w-6xl px-3 sm:mt-20 sm:px-8">
        <div ref={visual} className="hero-visual" style={delay(500)}>
          <div ref={demoRef}>
            <ProductShowcase>
              <DashboardMockup entry={demoState} />
            </ProductShowcase>
          </div>
        </div>
        <figcaption className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-caption text-text-secondary">
          <span>{t('example.entryCaption')}</span>
          <button
            type="button"
            onClick={replay}
            disabled={playing}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-clinical-blue-text transition-opacity hover:underline disabled:opacity-50 motion-reduce:hidden"
          >
            <RotateCcw aria-hidden="true" size={14} />
            {t('mockup.replay')}
          </button>
        </figcaption>
      </figure>
    </section>
  );
}
