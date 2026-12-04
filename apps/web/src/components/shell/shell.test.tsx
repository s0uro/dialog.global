import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.ts';
import { json, mockApi, problem, signedInUser } from '../../test/mockApi.ts';
import { renderRoute } from '../../test/render.tsx';

afterEach(() => vi.unstubAllGlobals());

const signedIn = () =>
  mockApi({
    'GET /users/me': () => json(200, signedInUser),
    'POST /auth/logout': () => json(204),
  });

const desktopNav = () => screen.getAllByRole('navigation', { name: 'Main navigation' })[0]!;

describe('application shell', () => {
  it('lists every module, marking unbuilt ones as planned', async () => {
    signedIn();
    renderRoute('/app');
    await screen.findByRole('heading', { level: 1, name: 'Good to see you, Maria' });
    const nav = within(desktopNav());

    expect(nav.getByRole('link', { name: /Overview/ })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Glucose' })).not.toHaveTextContent('Planned');
    for (const name of [
      'Nutrition',
      'Insulin & Medication',
      'Activity',
      'Reports',
      'AI Assistant',
    ]) {
      const link = nav.getByRole('link', { name: new RegExp(name) });
      expect(link).toHaveTextContent('Planned');
    }
    expect(nav.getByRole('link', { name: 'Settings' })).not.toHaveTextContent('Planned');
  });

  it('module pages state the plan honestly and record nothing', async () => {
    signedIn();
    renderRoute('/app/medication');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Insulin & Medication' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Planned · Phase 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Not available yet' })).toBeInTheDocument();
    expect(screen.getByText(/never calculates or recommends insulin doses/)).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows the current page in the top bar and the document title', async () => {
    signedIn();
    const { router } = renderRoute('/app/activity');
    await screen.findByRole('heading', { level: 1, name: 'Activity' });
    expect(document.title).toBe('Activity · DIALOG');
    await userEvent.setup().click(within(desktopNav()).getByRole('link', { name: /Reports/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Reports' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/reports');
  });

  it('opens the navigation drawer on small screens and closes it after navigating', async () => {
    signedIn();
    renderRoute('/app');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Open navigation' }));
    const drawer = await screen.findByRole('dialog', { name: 'Navigation' });
    await user.click(within(drawer).getByRole('link', { name: /Nutrition/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Nutrition' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument(),
    );
  });

  it('collapses the sidebar to an icon rail and remembers it', async () => {
    signedIn();
    renderRoute('/app');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Collapse sidebar' }));
    expect(localStorage.getItem('dialog.sidebarCollapsed')).toBe('1');
    // Icon-only links keep an accessible name that includes the planned status.
    expect(
      within(desktopNav()).getByRole('link', { name: 'Nutrition (Planned)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('account menu works with the keyboard and signs out', async () => {
    const { calls } = signedIn();
    const { router } = renderRoute('/app');
    const user = userEvent.setup();
    const trigger = await screen.findByRole('button', { name: 'Account menu' });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    const menu = screen.getByRole('menu', { name: 'Account menu' });
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(calls.some((c) => c.key === 'POST /auth/logout')).toBe(true);
  });

  it('notifications explain that there are none yet', async () => {
    signedIn();
    renderRoute('/app');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Notifications' }));
    const dialog = await screen.findByRole('dialog', { name: 'Notifications' });
    expect(within(dialog).getByText('No notifications')).toBeInTheDocument();
  });

  it('unknown app routes show not found inside the shell', async () => {
    signedIn();
    renderRoute('/app/nope');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(desktopNav()).toBeInTheDocument();
  });

  it('redirects to sign-in when the session has expired', async () => {
    mockApi({ 'GET /users/me': () => problem(401, 'unauthorized') });
    const { router } = renderRoute('/app/reports');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});

describe('shell accessibility', () => {
  for (const language of ['en', 'el']) {
    for (const path of ['/app', '/app/nutrition', '/app/medication', '/app/assistant']) {
      it(`${path} has no axe violations (${language})`, async () => {
        signedIn();
        const { container } = renderRoute(path, { language });
        await screen.findByRole('heading', { level: 1 });
        expect(await axeViolations(container)).toEqual([]);
      });
    }
  }
});
