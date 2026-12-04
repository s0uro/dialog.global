import { Monitor, Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SectionHeading } from '../FeatureStory.tsx';
import { DashboardMockup } from '../mockups/DashboardMockup.tsx';
import { PhoneMockup } from '../mockups/PhoneMockup.tsx';
import { ScrollReveal } from '../motion/ScrollReveal.tsx';
import { useScrollProgress } from '../motion/useScrollProgress.ts';
import { ProductShowcase } from '../ProductShowcase.tsx';

export function Devices() {
  const { t } = useTranslation('landing');
  const phone = useScrollProgress<HTMLDivElement>({ start: 1.05, end: 0.45 });
  return (
    <section
      id="devices"
      aria-labelledby="devices-heading"
      className="overflow-x-clip py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          id="devices-heading"
          align="center"
          eyebrow={t('devices.eyebrow')}
          title={t('devices.title')}
          body={t('devices.body')}
        />

        {/* One scene: the desktop dashboard with the phone in front of it. */}
        <figure className="relative mt-16 sm:mt-20">
          <ScrollReveal variant="scale" className="mx-auto max-w-4xl md:mr-24 lg:mr-36">
            <ProductShowcase>
              <DashboardMockup variant="compact" />
            </ProductShowcase>
          </ScrollReveal>
          <ScrollReveal
            variant="fade"
            delay={150}
            className="relative z-10 -mt-24 flex justify-center sm:-mt-32 md:absolute md:right-0 md:-bottom-16 md:mt-0 lg:-bottom-20"
          >
            <div ref={phone} aria-hidden="true" className="scroll-slide">
              <PhoneMockup />
            </div>
          </ScrollReveal>
          <figcaption className="mt-10 text-center text-caption text-text-muted md:mt-24">
            {t('example.caption')}
          </figcaption>
        </figure>

        <ul className="mt-12 flex flex-col items-center justify-center gap-4 text-body-sm text-text sm:flex-row sm:gap-10">
          <li className="flex items-center gap-2">
            <Monitor aria-hidden="true" size={18} className="text-clinical-blue-text" />{' '}
            {t('devices.web')}
          </li>
          <li className="flex items-center gap-2">
            <Smartphone aria-hidden="true" size={18} className="text-clinical-blue-text" />{' '}
            {t('devices.mobile')}
          </li>
        </ul>
      </div>
    </section>
  );
}
