import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NetworkError } from '@glucotrack/api-client';
import { api } from '../lib/api.ts';
import { axeViolations } from '../test/axe.ts';
import { renderRoute } from '../test/render.tsx';

describe('application routes', () => {
  it('renders the landing page with an honest development notice', async () => {
    vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
    renderRoute('/');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Your diabetes information, in one clear place',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('In early development')).toBeInTheDocument();
    // No module may be presented as available before it is implemented.
    expect(screen.queryByText('Available')).not.toBeInTheDocument();
    expect(
      screen.getByText(/does not diagnose, prescribe or calculate insulin doses/),
    ).toBeInTheDocument();
  });

  it('labels the app illustration as example data, never as real readings', () => {
    vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
    renderRoute('/');

    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(
      screen.getByText('Illustration with example values — not real data.'),
    ).toBeInTheDocument();
  });

  it('switches language to Greek, updates <html lang> and remembers the choice', async () => {
    vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
    renderRoute('/');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'el');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Οι πληροφορίες για τον διαβήτη σας, σε ένα σαφές σημείο',
      }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('el');
    expect(localStorage.getItem('glucotrack.language')).toBe('el');
  });

  it('renders a localized not-found page for unknown routes', () => {
    vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
    renderRoute('/does-not-exist', { language: 'el' });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Η σελίδα δεν βρέθηκε' }),
    ).toBeInTheDocument();
  });

  it.each(['en', 'el'])(
    'landing page has no detectable WCAG A/AA violations (%s)',
    async (language) => {
      vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
      const { container } = renderRoute('/', { language });
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: /try again|δοκιμάστε ξανά/i }),
        ).toBeInTheDocument(),
      );

      expect(await axeViolations(container)).toEqual([]);
    },
  );
});
