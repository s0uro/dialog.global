import type { RouteObject } from 'react-router';
import { PublicLayout } from '../layouts/PublicLayout.tsx';
import { LandingPage } from '../features/landing/LandingPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';

/**
 * Application routes. Authenticated routes (dashboard, glucose, …) are added behind a
 * protected-route guard together with the authentication module (development step 5).
 */
export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
