import {
  Activity,
  ArrowRight,
  ChartLine,
  Droplet,
  FileText,
  Gift,
  HeartPulse,
  Languages,
  MessageCircle,
  NotebookPen,
  Pill,
  Share2,
  ShieldCheck,
  Smartphone,
  Utensils,
  Watch,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, Badge, type BadgeTone } from '../../components/ui/index.ts';
import { ServiceStatus } from '../system/ServiceStatus.tsx';
import { AppPreview } from './AppPreview.tsx';

type ModuleStatus = 'available' | 'inDevelopment' | 'planned';

/**
 * Honest delivery status per module. Update this list as modules ship; never mark a module
 * available before it meets the Definition of Done (docs/product/ROADMAP.md).
 */
const modules: { key: string; status: ModuleStatus; Icon: LucideIcon }[] = [
  { key: 'glucose', status: 'inDevelopment', Icon: Droplet },
  { key: 'analytics', status: 'inDevelopment', Icon: ChartLine },
  { key: 'nutrition', status: 'planned', Icon: Utensils },
  { key: 'insulin', status: 'planned', Icon: Pill },
  { key: 'activity', status: 'planned', Icon: Activity },
  { key: 'reports', status: 'planned', Icon: FileText },
  { key: 'assistant', status: 'planned', Icon: MessageCircle },
  { key: 'devices', status: 'planned', Icon: Watch },
];

const statusTone: Record<ModuleStatus, BadgeTone> = {
  available: 'success',
  inDevelopment: 'info',
  planned: 'neutral',
};

const principles: { key: string; Icon: LucideIcon }[] = [
  { key: 'free', Icon: Gift },
  { key: 'privacy', Icon: ShieldCheck },
  { key: 'safety', Icon: HeartPulse },
];

const trust: { key: string; Icon: LucideIcon }[] = [
  { key: 'free', Icon: Gift },
  { key: 'noAds', Icon: ShieldCheck },
  { key: 'bilingual', Icon: Languages },
  { key: 'platforms', Icon: Smartphone },
];

const steps: { key: string; Icon: LucideIcon }[] = [
  { key: 'record', Icon: NotebookPen },
  { key: 'understand', Icon: ChartLine },
  { key: 'share', Icon: Share2 },
];

function Container({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

function IconBubble({ Icon }: { Icon: LucideIcon }) {
  return (
    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-info-surface text-clinical-blue-text">
      <Icon aria-hidden="true" size={22} />
    </span>
  );
}

export function LandingPage() {
  const { t } = useTranslation(['landing', 'common']);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-32 size-[34rem] rounded-full bg-info-surface blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-40 size-[30rem] rounded-full bg-success-surface blur-3xl"
        />
        <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-sm font-semibold text-teal-text">
              <HeartPulse aria-hidden="true" size={16} />
              {t('hero.badge')}
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-navy sm:text-5xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-3 text-lg font-semibold text-teal-text">{t('common:tagline')}</p>
            <p className="mt-5 max-w-xl text-lg leading-relaxed">{t('heroBody')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#modules"
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-navy px-5 font-semibold text-on-primary shadow-card transition-colors hover:bg-navy-hover"
              >
                {t('hero.ctaPrimary')}
                <ArrowRight aria-hidden="true" size={18} />
              </a>
              <a
                href="#commitments"
                className="inline-flex min-h-12 items-center rounded-md border border-border-strong bg-surface px-5 font-semibold text-navy transition-colors hover:bg-background"
              >
                {t('hero.ctaSecondary')}
              </a>
            </div>
          </div>
          <AppPreview />
        </Container>
      </section>

      {/* Trust strip */}
      <section aria-label={t('principlesTitle')} className="border-b border-border bg-background">
        <Container>
          <ul className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
            {trust.map(({ key, Icon }) => (
              <li key={key} className="flex items-center gap-3 font-medium">
                <Icon aria-hidden="true" size={20} className="shrink-0 text-teal-text" />
                {t(`trust.${key}`)}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Container className="flex flex-col gap-20 py-16 lg:py-20">
        <Alert tone="info" title={t('developmentNotice.title')}>
          {t('developmentNotice.body')}
        </Alert>

        {/* How it will work */}
        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-3xl font-bold text-navy">
            {t('how.title')}
          </h2>
          <p className="mt-2 text-lg text-text-muted">{t('how.subtitle')}</p>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map(({ key, Icon }, index) => (
              <li key={key} className="rounded-xl border border-border bg-surface p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <IconBubble Icon={Icon} />
                  <span className="numeric text-sm font-semibold text-text-muted">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold text-navy">{t(`how.${key}.title`)}</h3>
                <p className="mt-2 leading-relaxed">{t(`how.${key}.body`)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Commitments */}
        <section id="commitments" aria-labelledby="principles-heading" className="scroll-mt-24">
          <h2 id="principles-heading" className="text-3xl font-bold text-navy">
            {t('principlesTitle')}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {principles.map(({ key, Icon }) => (
              <div key={key} className="rounded-xl border border-border bg-surface p-6 shadow-card">
                <IconBubble Icon={Icon} />
                <h3 className="mt-4 text-xl font-semibold text-navy">
                  {t(`principles.${key}.title`)}
                </h3>
                <p className="mt-2 leading-relaxed">{t(`principles.${key}.body`)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Modules */}
        <section id="modules" aria-labelledby="modules-heading" className="scroll-mt-24">
          <h2 id="modules-heading" className="text-3xl font-bold text-navy">
            {t('modulesTitle')}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map(({ key, status, Icon }) => (
              <li
                key={key}
                className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card"
              >
                <IconBubble Icon={Icon} />
                <p className="flex-1 leading-snug">{t(`modules.${key}`)}</p>
                <div>
                  <Badge tone={statusTone[status]}>{t(`status.${status}`)}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <ServiceStatus />
      </Container>
    </>
  );
}
