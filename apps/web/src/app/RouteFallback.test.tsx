import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { axeViolations } from '../test/axe.ts';
import { renderWithProviders } from '../test/render.tsx';
import { RouteError } from './RouteFallback.tsx';

afterEach(() => vi.restoreAllMocks());

describe('route error boundary', () => {
  it('shows a translated recovery message without the error details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const router = createMemoryRouter([
      {
        path: '/',
        errorElement: <RouteError />,
        lazy: () => Promise.reject(new Error('chunk failed: secret-detail')),
      },
    ]);
    const { container } = renderWithProviders(<RouterProvider router={router} />, {
      language: 'el',
    });
    expect(
      await screen.findByText('Η σελίδα δεν φορτώθηκε. Ελέγξτε τη σύνδεσή σας και δοκιμάστε ξανά.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Δοκιμάστε ξανά' })).toBeInTheDocument();
    expect(container.textContent).not.toContain('secret-detail');
    expect(await axeViolations(container)).toEqual([]);
  });
});
