import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LanguageSwitcher } from '../../components/LanguageSwitcher.tsx';
import { navSections } from './navigation.ts';
import { SectionLink } from './SectionLink.tsx';

const linkClass =
  'inline-flex min-h-9 items-center text-body-sm text-white/85 transition-colors hover:text-white';

export function PublicFooter() {
  const { t } = useTranslation(['landing', 'common', 'auth']);
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-10 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight"
            >
              <img
                src="/favicon.svg"
                alt=""
                width={30}
                height={30}
                className="rounded-md ring-1 ring-white/30"
              />
              {t('common:appName')}
            </Link>
            <p className="mt-4 max-w-sm text-body-sm leading-relaxed text-white/85">
              {t('footer.description')}
            </p>
          </div>
          <nav aria-labelledby="footer-product" className="md:col-span-2">
            <h2 id="footer-product" className="text-label text-white">
              {t('footer.product')}
            </h2>
            <ul className="mt-3">
              {navSections.slice(0, 2).map(({ section, labelKey }) => (
                <li key={section}>
                  <SectionLink section={section} className={linkClass}>
                    {t(labelKey)}
                  </SectionLink>
                </li>
              ))}
              <li>
                <Link to="/register" className={linkClass}>
                  {t('nav.getStarted')}
                </Link>
              </li>
              <li>
                <Link to="/login" className={linkClass}>
                  {t('nav.login')}
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-company" className="md:col-span-2">
            <h2 id="footer-company" className="text-label text-white">
              {t('footer.company')}
            </h2>
            <ul className="mt-3">
              <li>
                <SectionLink section="about" className={linkClass}>
                  {t('nav.about')}
                </SectionLink>
              </li>
              <li>
                <Link to="/privacy" className={linkClass}>
                  {t('footer.privacy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className={linkClass}>
                  {t('footer.terms')}
                </Link>
              </li>
            </ul>
          </nav>
          <div className="md:col-span-3">
            {/* SelectField styles assume a light surface; keep it on one. */}
            <div className="max-w-48 rounded-md bg-surface text-text">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
        <p className="mt-14 max-w-3xl text-caption leading-relaxed text-white/80">
          {t('common:medicalDisclaimer')}
        </p>
        <p className="mt-6 border-t border-white/20 pt-6 text-caption text-white/80">
          {t('footer.rights', { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}
