import type { RouteObject } from 'react-router';
import { AccountDeletedPage } from '../features/account/AccountDeletedPage.tsx';
import { AppLayout } from '../features/account/AppLayout.tsx';
import { HomePage } from '../features/account/HomePage.tsx';
import { SettingsPage } from '../features/account/SettingsPage.tsx';
import { ConfirmEmailPage } from '../features/auth/ConfirmEmailPage.tsx';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage.tsx';
import { LoginPage } from '../features/auth/LoginPage.tsx';
import { RegisterPage } from '../features/auth/RegisterPage.tsx';
import { RedirectIfSignedIn, RequireAuth } from '../features/auth/RequireAuth.tsx';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage.tsx';
import { LandingPage } from '../features/landing/LandingPage.tsx';
import { PublicLayout } from '../layouts/PublicLayout.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';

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
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'app',
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
];
