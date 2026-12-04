import { Check, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FeatureStory, SectionHeading } from '../FeatureStory.tsx';
import { AssistantMockup } from '../mockups/AssistantMockup.tsx';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';

/** The assistant is PLANNED (Phase 5). The section says so visibly and lists what it will never do. */
export function Insights() {
  const { t } = useTranslation('landing');
  const can = t('insights.can', { returnObjects: true }) as string[];
  return (
    <section
      id="insights"
      aria-labelledby="insights-heading"
      className="relative overflow-hidden bg-navy py-16 text-white sm:py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/3 right-[-10%] size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgb(40_120_184/0.35),transparent)]"
      />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <FeatureStory
          text={
            <>
              <SectionHeading
                id="insights-heading"
                tone="dark"
                eyebrow={t('insights.eyebrow')}
                title={t('insights.title')}
                body={t('insights.body')}
              />
              <ScrollReveal delay={200}>
                <p className="mt-6 inline-flex rounded-full border border-white/30 px-3 py-1 text-caption text-white">
                  {t('insights.planned')}
                </p>
              </ScrollReveal>
              <ul className="mt-8 space-y-3">
                {can.map((item, i) => (
                  <ScrollReveal
                    as="li"
                    key={item}
                    delay={250 + i * 80}
                    className="flex gap-3 text-body text-white/90"
                  >
                    <Check aria-hidden="true" size={18} className="mt-1 shrink-0 text-white" />
                    {item}
                  </ScrollReveal>
                ))}
              </ul>
              <ScrollReveal delay={500} className="mt-8 flex gap-3 border-t border-white/20 pt-6">
                <ShieldAlert aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-white" />
                <p className="text-body-sm text-white/90">{t('insights.never')}</p>
              </ScrollReveal>
            </>
          }
          visual={
            <figure className="w-full max-w-lg">
              <AssistantMockup />
              <figcaption className="mt-4 text-center text-caption text-white/80">
                {t('example.caption')}
              </figcaption>
            </figure>
          }
        />
      </div>
    </section>
  );
}
