import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { Providers } from '../app/Providers.tsx';
import { createQueryClient } from '../app/queryClient.ts';
import { routes } from '../app/routes.tsx';
import { initI18n } from '../i18n/i18n.ts';

function testQueryClient() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false, staleTime: Infinity } });
  return client;
}

export function renderWithProviders(ui: ReactElement, { language = 'en' } = {}) {
  const i18n = initI18n(language);
  return {
    i18n,
    ...render(
      <Providers queryClient={testQueryClient()} i18n={i18n}>
        {ui}
      </Providers>,
    ),
  };
}

export function renderRoute(path: string, { language = 'en' } = {}) {
  const i18n = initI18n(language);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return {
    i18n,
    router,
    ...render(
      <Providers queryClient={testQueryClient()} i18n={i18n}>
        <RouterProvider router={router} flushSync={(fn) => void flushSync(fn)} />
      </Providers>,
    ),
  };
}
