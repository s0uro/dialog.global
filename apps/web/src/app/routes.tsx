import type { RouteObject } from 'react-router';
import type { ShellHandle } from '../components/shell/AppShell.tsx';
import { moduleNav } from '../components/shell/navigation.ts';
import { RedirectIfSignedIn, RequireAuth } from '../features/auth/RequireAuth.tsx';
import { LandingPage } from '../features/landing/LandingPage.tsx';
import { PublicLayout } from '../layouts/PublicLayout.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { RouteError, RouteFallback } from './RouteFallback.tsx';

const handle = (titleKey: string): ShellHandle => ({ titleKey });

/*
 * Code splitting: the landing page (the most visited page and the LCP route) is in the entry
 * bundle. Every other page is loaded on demand, so first-time visitors do not download the
 * forms, validation, the signed-in app or the QR-code library. React Router keeps showing the
 * current page while the next one loads.
 */
export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    hydrateFallbackElement: <RouteFallback />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        element: <RedirectIfSignedIn />,
        children: [
          {
            path: 'login',
            lazy: async () => ({
              Component: (await import('../features/auth/LoginPage.tsx')).LoginPage,
            }),
          },
          {
            path: 'register',
            lazy: async () => ({
              Component: (await import('../features/auth/RegisterPage.tsx')).RegisterPage,
            }),
          },
        ],
      },
      // Links from emails: work whether or not someone is signed in.
      {
        path: 'confirm-email',
        lazy: async () => ({
          Component: (await import('../features/auth/ConfirmEmailPage.tsx')).ConfirmEmailPage,
        }),
      },
      {
        path: 'forgot-password',
        lazy: async () => ({
          Component: (await import('../features/auth/ForgotPasswordPage.tsx')).ForgotPasswordPage,
        }),
      },
      {
        path: 'reset-password',
        lazy: async () => ({
          Component: (await import('../features/auth/ResetPasswordPage.tsx')).ResetPasswordPage,
        }),
      },
      {
        path: 'account-deleted',
        lazy: async () => ({
          Component: (await import('../features/account/AccountDeletedPage.tsx'))
            .AccountDeletedPage,
        }),
      },
      ...(['privacy', 'terms'] as const).map((document) => ({
        path: document,
        lazy: async () => {
          const { LegalPlaceholderPage } =
            await import('../features/legal/LegalPlaceholderPage.tsx');
          return { element: <LegalPlaceholderPage document={document} /> };
        },
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'app',
    element: <RequireAuth />,
    hydrateFallbackElement: <RouteFallback />,
    errorElement: <RouteError />,
    children: [
      {
        lazy: async () => ({
          Component: (await import('../components/shell/AppShell.tsx')).AppShell,
        }),
        children: [
          {
            index: true,
            handle: handle('nav.overview'),
            lazy: async () => ({
              Component: (await import('../features/overview/OverviewPage.tsx')).OverviewPage,
            }),
          },
          {
            path: 'glucose',
            handle: handle('nav.glucose'),
            lazy: async () => ({
              Component: (await import('../features/glucose/GlucosePage.tsx')).GlucosePage,
            }),
          },
          ...moduleNav
            .filter((item) => item.id !== 'glucose')
            .map((item) => ({
              path: item.id,
              handle: handle(`nav.${item.id}`),
              lazy: async () => {
                const { ModulePage } = await import('../features/modules/ModulePage.tsx');
                return { element: <ModulePage module={item.id} /> };
              },
            })),
          {
            path: 'settings',
            handle: handle('nav.settings'),
            lazy: async () => ({
              Component: (await import('../features/account/SettingsPage.tsx')).SettingsPage,
            }),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
