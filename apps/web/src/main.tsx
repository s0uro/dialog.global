import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { RouterProvider, createBrowserRouter } from 'react-router';
import { Providers } from './app/Providers.tsx';
import { createQueryClient } from './app/queryClient.ts';
import { routes } from './app/routes.tsx';
import { initI18n } from './i18n/i18n.ts';
import './styles/index.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root not found.');
}

const i18n = initI18n();
const router = createBrowserRouter(routes);

createRoot(container).render(
  <StrictMode>
    <Providers queryClient={createQueryClient()} i18n={i18n}>
      <RouterProvider router={router} flushSync={(fn) => void flushSync(fn)} />
    </Providers>
  </StrictMode>,
);
