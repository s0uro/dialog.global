import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SectionHeading } from '../FeatureStory.tsx';
import { DailyMockup, type DailyPanel } from '../mockups/DailyMockup.tsx';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { StickyShowcase } from '../StickyShowcase.tsx';

const keys: DailyPanel[] = ['meals', 'insulin', 'medication'];

export function DailyManagement() {
  const { t } = useTranslation('landing');
  return (
    <section
      id="daily"
      aria-labelledby="daily-heading"
      className="bg-surface py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="daily-heading"
          eyebrow={t('daily.eyebrow')}
          title={t('daily.title')}
          body={t('daily.body')}
          align="center"
        />
        <div className="mt-12 lg:mt-4">
          <StickyShowcase
            steps={keys.map((key) => ({
              key,
              content: (
                <>
                  <h3 className="text-h2 text-navy">{t(`daily.steps.${key}.title`)}</h3>
                  <p className="mt-3 max-w-md text-lg leading-relaxed text-text-secondary">
                    {t(`daily.steps.${key}.body`)}
                  </p>
                </>
              ),
            }))}
            renderVisual={(active) => <DailyMockup active={active} />}
            renderInlineVisual={(key) => <DailyMockup only={key} />}
          />
        </div>
        <ScrollReveal className="mx-auto mt-10 flex max-w-3xl items-start gap-3 border-t border-border pt-6 lg:mt-0">
          <ShieldCheck aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-teal-text" />
          <p className="text-body text-text">{t('daily.safety')}</p>
        </ScrollReveal>
        <p className="mt-3 text-caption text-text-secondary">{t('example.caption')}</p>
      </div>
    </section>
  );
}
