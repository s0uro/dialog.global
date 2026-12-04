import {
  Activity,
  Droplet,
  Lightbulb,
  Pill,
  Syringe,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { useInView } from '../motion/useInView.ts';

type Status = 'inDevelopment' | 'planned';

/** Honest delivery status per area; never mark one available before it ships (ROADMAP.md). */
const items: { key: string; Icon: LucideIcon; status: Status }[] = [
  { key: 'glucose', Icon: Droplet, status: 'inDevelopment' },
  { key: 'nutrition', Icon: Utensils, status: 'planned' },
  { key: 'insulin', Icon: Syringe, status: 'planned' },
  { key: 'medication', Icon: Pill, status: 'planned' },
  { key: 'activity', Icon: Activity, status: 'planned' },
  { key: 'insights', Icon: Lightbulb, status: 'planned' },
];

export function ProductIntro() {
  const { t } = useTranslation('landing');
  const [lineRef, lineVisible] = useInView<HTMLDivElement>();

  return (
    <section
      id="product"
      aria-labelledby="product-heading"
      className="scroll-mt-20 bg-surface py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <ScrollReveal className="lg:col-span-7">
            <p className="text-label tracking-wide text-teal-text uppercase">
              {t('intro.eyebrow')}
            </p>
            <h2
              id="product-heading"
              className="mt-4 text-[clamp(2rem,4.6vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-navy"
            >
              {t('intro.title')}
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={150} className="lg:col-span-5 lg:pt-12">
            <p className="text-lg leading-relaxed text-text-secondary">{t('intro.body')}</p>
          </ScrollReveal>
        </div>

        {/* One connected timeline instead of a grid of cards. */}
        <div ref={lineRef} data-visible={lineVisible || undefined} className="relative mt-20">
          <div
            aria-hidden="true"
            className="absolute top-[1.375rem] left-0 hidden h-px w-full origin-left bg-gradient-to-r from-clinical-blue via-teal to-clinical-blue/20 transition-transform duration-[1.6s] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none lg:block"
            style={{ transform: lineVisible ? 'scaleX(1)' : 'scaleX(0)' }}
          />
          <ol className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-6 lg:gap-x-6">
            {items.map(({ key, Icon, status }, index) => (
              <ScrollReveal as="li" key={key} delay={200 + index * 90} className="relative">
                <span className="relative z-10 flex size-11 items-center justify-center rounded-full border border-border bg-surface text-navy ring-8 ring-surface transition-colors duration-300 hover:border-clinical-blue">
                  <Icon aria-hidden="true" size={19} />
                </span>
                <h3 className="mt-5 text-h3 text-navy">{t(`intro.items.${key}.name`)}</h3>
                <p className="mt-1.5 text-body-sm text-text-secondary">
                  {t(`intro.items.${key}.body`)}
                </p>
                <p className="mt-3 text-caption text-text-muted">
                  <span
                    aria-hidden="true"
                    className={`mr-1.5 inline-block size-1.5 rounded-full align-middle ${status === 'inDevelopment' ? 'bg-clinical-blue' : 'border border-text-muted'}`}
                  />
                  {t(`status.${status}`)}
                </p>
              </ScrollReveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
