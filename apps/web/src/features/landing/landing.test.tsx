import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NetworkError } from '@glucotrack/api-client';
import { api } from '../../lib/api.ts';
import { axeViolations } from '../../test/axe.ts';
import { renderRoute } from '../../test/render.tsx';

beforeEach(() => {
  vi.spyOn(api.system, 'getInfo').mockRejectedValue(new NetworkError('offline'));
});
afterEach(() => vi.restoreAllMocks());

describe('homepage', () => {
  it('tells the story in order with one h1 and a heading per section', () => {
    renderRoute('/');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const sections = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(sections.filter((h) => h !== 'Service status').slice(0, 7)).toEqual([
      'Everything connected. One clearer picture.',
      'See the patterns behind your numbers.',
      'Make everyday tracking simpler.',
      'Your data, easier to understand.',
      'Your health information, wherever you are.',
      'Our commitments',
      'Start building a clearer picture of your health.',
    ]);
  });

  it('points every call to action at a real destination', () => {
    renderRoute('/');
    for (const link of screen.getAllByRole('link', { name: /^Get started/ })) {
      expect(link).toHaveAttribute('href', '/register');
    }
    expect(screen.getByRole('link', { name: 'Explore DIALOG' })).toHaveAttribute(
      'href',
      '#product',
    );
    const nav = screen.getAllByRole('navigation', { name: 'Primary' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Product' })).toHaveAttribute('href', '#product');
    expect(within(nav).getByRole('link', { name: 'Features' })).toHaveAttribute(
      'href',
      '#features',
    );
    expect(within(nav).getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
    for (const id of ['product', 'features', 'about']) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(screen.getAllByRole('link', { name: 'Log in' })[0]).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: 'Terms of service' })).toHaveAttribute(
      'href',
      '/terms',
    );
  });

  it('marks the assistant as planned and states what it will never do', () => {
    renderRoute('/');
    expect(screen.getByText('Planned for a later phase — not available yet')).toBeInTheDocument();
    expect(
      screen.getByText(
        /never diagnose, prescribe, recommend treatment changes or calculate insulin doses/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never calculates insulin doses or recommends changes/),
    ).toBeInTheDocument();
  });

  it('switches the example chart between day and week', async () => {
    renderRoute('/');
    const user = userEvent.setup();
    const group = screen.getByRole('group', { name: 'Chart period' });
    const week = within(group).getByRole('button', { name: 'Week' });
    expect(within(group).getByRole('button', { name: 'Day' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(week);
    expect(week).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/daily average glucose over one week/)).toBeInTheDocument();
  });

  it('opens and closes the mobile menu with the keyboard', async () => {
    renderRoute('/');
    const user = userEvent.setup();
    const toggle = screen.getByRole('button', { name: 'Open menu' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(within(panel).getByRole('link', { name: 'Features' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
  });

  it('shows content even where IntersectionObserver is unavailable', () => {
    const { container } = renderRoute('/');
    const hidden = [...container.querySelectorAll('.reveal')].filter(
      (el) => !el.hasAttribute('data-visible') && !el.parentElement?.hasAttribute('data-visible'),
    );
    expect(hidden).toHaveLength(0);
  });
});

describe('hero entry demo', () => {
  it('acts out an example manual entry and updates the dashboard', async () => {
    renderRoute('/');
    const replay = screen.getByRole('button', { name: 'Replay the example entry' });
    const hero = replay.closest('figure')!;
    // Before: the latest example reading is the 17:00 CGM value.
    expect(within(hero).getByText('126')).toBeInTheDocument();
    // After saving the example entry of 112 mg/dL at 18:48 the values update.
    await waitFor(() => expect(within(hero).queryByText('126')).not.toBeInTheDocument(), {
      timeout: 6000,
    });
    expect(within(hero).getAllByText('112').length).toBeGreaterThan(0);
    expect(within(hero).getByText(/18:48 · Manual/)).toBeInTheDocument();
    expect(
      within(hero).getByText('Example of a manual entry, with invented values — not real data.'),
    ).toBeInTheDocument();
  }, 10000);
});

describe('legal placeholders', () => {
  it.each([
    ['/privacy', 'Privacy policy'],
    ['/terms', 'Terms of service'],
  ])('%s says the document is in preparation and lists commitments', async (path, title) => {
    const { container } = renderRoute(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText('In preparation')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your data stays yours' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Features' })[0]).toHaveAttribute(
      'href',
      '/#features',
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});
