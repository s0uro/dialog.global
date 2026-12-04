import type { RouteObject } from 'react-router';
import { AppShell, type ShellHandle } from '../components/shell/AppShell.tsx';
import { AccountDeletedPage } from '../features/account/AccountDeletedPage.tsx';
import { SettingsPage } from '../features/account/SettingsPage.tsx';
import { ConfirmEmailPage } from '../features/auth/ConfirmEmailPage.tsx';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage.tsx';
import { LoginPage } from '../features/auth/LoginPage.tsx';
import { RegisterPage } from '../features/auth/RegisterPage.tsx';
import { RedirectIfSignedIn, RequireAuth } from '../features/auth/RequireAuth.tsx';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage.tsx';
import { GlucosePage } from '../features/glucose/GlucosePage.tsx';
import { LandingPage } from '../features/landing/LandingPage.tsx';
import { LegalPlaceholderPage } from '../features/legal/LegalPlaceholderPage.tsx';
import { ModulePage } from '../features/modules/ModulePage.tsx';
import { OverviewPage } from '../features/overview/OverviewPage.tsx';
import { moduleNav } from '../components/shell/navigation.ts';
import { PublicLayout } from '../layouts/PublicLayout.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';

const handle = (titleKey: string): ShellHandle => ({ titleKey });

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        element: <RedirectIfSignedIn />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
        ],
      },
      // Links from emails: work whether or not someone is signed in.
      { path: 'confirm-email', element: <ConfirmEmailPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'account-deleted', element: <AccountDeletedPage /> },
      { path: 'privacy', element: <LegalPlaceholderPage document="privacy" /> },
      { path: 'terms', element: <LegalPlaceholderPage document="terms" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'app',
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <OverviewPage />, handle: handle('nav.overview') },
          { path: 'glucose', element: <GlucosePage />, handle: handle('nav.glucose') },
          ...moduleNav
            .filter((item) => item.id !== 'glucose')
            .map((item) => ({
              path: item.id,
              element: <ModulePage module={item.id} />,
              handle: handle(`nav.${item.id}`),
            })),
          { path: 'settings', element: <SettingsPage />, handle: handle('nav.settings') },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
