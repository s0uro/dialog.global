import { useTranslation } from 'react-i18next';
import { ServiceStatus } from '../../system/ServiceStatus.tsx';
import { SectionHeading } from '../FeatureStory.tsx';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';

export const commitments = ['free', 'privacy', 'safety'] as const;

/** Commitments as an editorial statement list, plus the live service status. */
export function About() {
  const { t } = useTranslation('landing');
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 bg-surface py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="about-heading"
          align="center"
          eyebrow={t('aboutEyebrow')}
          title={t('principlesTitle')}
        />
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {commitments.map((key, i) => (
            <ScrollReveal as="li" key={key} delay={i * 120} className="border-t-2 border-navy pt-6">
              <span className="numeric text-label text-clinical-blue-text">0{i + 1}</span>
              <h3 className="mt-3 text-h2 text-navy">{t(`principles.${key}.title`)}</h3>
              <p className="mt-3 text-body text-text-secondary">{t(`principles.${key}.body`)}</p>
            </ScrollReveal>
          ))}
        </ol>
        <ScrollReveal className="mx-auto mt-12 max-w-2xl">
          <ServiceStatus />
        </ScrollReveal>
      </div>
    </section>
  );
}
