import { ArrowRight, RotateCcw } from 'lucide-react';
import { Fragment, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DashboardMockup } from '../mockups/DashboardMockup.tsx';
import { useEntryDemo } from '../mockups/useEntryDemo.ts';
import { useParallax } from '../motion/useParallax.ts';
import { useScrollProgress } from '../motion/useScrollProgress.ts';
import { ProductShowcase } from '../ProductShowcase.tsx';

const delay = (ms: number) => ({ '--hero-delay': `${ms}ms` }) as CSSProperties;

export const primaryCta =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-7 font-semibold text-on-primary shadow-[0_10px_30px_-10px_rgb(22_50_79/0.55)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-navy-hover hover:shadow-[0_16px_40px_-12px_rgb(22_50_79/0.6)]';

/** Primary action on navy backgrounds (hero, closing call to action). */
export const primaryCtaOnDark =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy shadow-[0_10px_40px_-10px_rgb(40_120_184/0.7)] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgb(22_140_134/0.8)]';

export const secondaryCta =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-7 font-semibold text-white transition-colors duration-300 hover:border-white/60 hover:bg-white/10';

/** Headline words rise one after another, each out of its own mask. */
function RisingWords({
  text,
  from,
  className,
}: {
  text: string;
  from: number;
  className?: string;
}) {
  return text.split(' ').map((word, index) => (
    <Fragment key={index}>
      {index > 0 && ' '}
      <span className="hero-word">
        <span style={delay(from + index * 70)} className={className}>
          {word}
        </span>
      </span>
    </Fragment>
  ));
}

export function Hero() {
  const { t } = useTranslation('landing');
  const glow = useParallax<HTMLDivElement>(-0.15);
  const tilt = useScrollProgress<HTMLDivElement>({ start: 1, end: 0.3 });
  const { ref: demoRef, state: demoState, replay, playing } = useEntryDemo();
  const line1 = t('hero.titleLine1');

  return (
    // Pulled up under the transparent header so the navy runs to the top of the page.
    <section
      aria-labelledby="hero-heading"
      className="relative -mt-16 overflow-x-clip bg-navy pt-16 text-white"
    >
      <div ref={glow} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="hero-aurora absolute -top-1/4 left-[-10%] size-[48rem] max-w-none rounded-full bg-[radial-gradient(closest-side,rgb(40_120_184/0.55),transparent)]" />
        <div className="hero-aurora absolute top-[10%] right-[-15%] size-[40rem] max-w-none rounded-full bg-[radial-gradient(closest-side,rgb(22_140_134/0.45),transparent)] [animation-delay:-9s]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_65%)]"
      />

      <div className="relative mx-auto max-w-7xl px-5 pt-14 text-center sm:px-8 sm:pt-20 lg:pt-24">
        <p
          className="hero-in inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-label tracking-wide text-white/85 uppercase backdrop-blur"
          style={delay(0)}
        >
          <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-teal" />
          {t('hero.eyebrow')}
        </p>
        <h1
          id="hero-heading"
          className="mx-auto mt-7 text-[clamp(2.6rem,7.2vw,5.75rem)] font-bold leading-[0.98] tracking-[-0.045em]"
        >
          <span className="block">
            <RisingWords text={line1} from={120} />
          </span>{' '}
          <span className="block">
            <RisingWords
              text={t('hero.titleLine2')}
              from={120 + line1.split(' ').length * 70 + 80}
              className="hero-gradient"
            />
          </span>
        </h1>
        <p
          className="hero-in mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl"
          style={delay(700)}
        >
          {t('hero.body')}
        </p>
        <div
          className="hero-in mt-10 flex flex-col justify-center gap-3 sm:flex-row"
          style={delay(850)}
        >
          <Link to="/register" className={primaryCtaOnDark}>
            {t('hero.ctaPrimary')}
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
          <a href="#product" className={secondaryCta}>
            {t('hero.ctaSecondary')}
          </a>
        </div>
        <p className="hero-in mx-auto mt-7 max-w-xl text-body-sm text-white/70" style={delay(1000)}>
          <strong className="font-semibold text-white">{t('developmentNotice.title')}</strong>
          {' · '}
          {t('developmentNotice.body')}
        </p>
      </div>

      {/* The product preview straightens up from a 3D tilt as the page scrolls, and overlaps
          the boundary with the next (white) section. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[34%] bg-surface" />
      <figure className="relative mx-auto mt-16 max-w-6xl px-3 sm:mt-20 sm:px-8">
        <div className="hero-visual" style={delay(900)}>
          <div ref={tilt} className="scroll-tilt">
            <div ref={demoRef}>
              <ProductShowcase>
                <DashboardMockup entry={demoState} />
              </ProductShowcase>
            </div>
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
