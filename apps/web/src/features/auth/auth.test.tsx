import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.ts';
import { json, mockApi, problem, signedInUser } from '../../test/mockApi.ts';
import { renderRoute } from '../../test/render.tsx';

afterEach(() => vi.unstubAllGlobals());

describe('protected routes', () => {
  it('redirects signed-out visitors to sign-in and returns them afterwards', async () => {
    let signedIn = false;
    const { calls } = mockApi({
      'GET /users/me': () => (signedIn ? json(200, signedInUser) : problem(401, 'unauthorized')),
      'POST /auth/login?useCookies=true': () => {
        signedIn = true;
        return new Response('', { status: 200 });
      },
      'GET /users/me/mfa': () =>
        json(200, { enabled: false, hasAuthenticator: false, recoveryCodesLeft: 0 }),
    });
    const { router } = renderRoute('/app/settings');

    expect(
      await screen.findByRole('heading', { name: 'Sign in to GlucoTrack' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?returnTo=%2Fapp%2Fsettings');

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Email/), ' maria@example.test ');
    await user.type(screen.getByLabelText(/^Password/), 'correct horse battery');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/settings');
    expect(calls.find((c) => c.key.startsWith('POST /auth/login'))?.body).toEqual({
      email: 'maria@example.test',
      password: 'correct horse battery',
      rememberMe: false,
    });
  });

  it('ignores external return addresses', async () => {
    let signedIn = false;
    mockApi({
      'GET /users/me': () => (signedIn ? json(200, signedInUser) : problem(401, 'unauthorized')),
      'POST /auth/login?useCookies=true': () => {
        signedIn = true;
        return new Response('', { status: 200 });
      },
    });
    const { router } = renderRoute('/login?returnTo=%2F%2Fevil.example');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Email/), 'maria@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'pw');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });
});

describe('sign in', () => {
  it('asks for an authenticator code when two-step verification is on', async () => {
    let signedIn = false;
    const { calls } = mockApi({
      'GET /users/me': () => (signedIn ? json(200, signedInUser) : problem(401, 'unauthorized')),
      'POST /auth/login?useCookies=true': (body) => {
        const { twoFactorCode } = body as { twoFactorCode?: string };
        if (!twoFactorCode) return problem(401, 'auth.two_factor_required');
        if (twoFactorCode !== '123456') return problem(401, 'auth.invalid_two_factor_code');
        signedIn = true;
        return new Response('', { status: 200 });
      },
    });
    renderRoute('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Email/), 'maria@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'pw');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const code = await screen.findByLabelText(/^Verification code/);
    await user.type(code, '000000');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("That code isn't valid");

    await user.clear(code);
    await user.type(code, '123456');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByRole('heading', { name: 'Welcome, Maria' })).toBeInTheDocument();
    expect(calls.at(-2)?.body).toMatchObject({
      email: 'maria@example.test',
      twoFactorCode: '123456',
    });
  });

  it('offers to resend the confirmation link for unconfirmed accounts', async () => {
    const { calls } = mockApi({
      'GET /users/me': () => problem(401, 'unauthorized'),
      'POST /auth/login?useCookies=true': () => problem(403, 'auth.email_not_confirmed'),
      'POST /auth/resend-confirmation': () => json(202),
    });
    renderRoute('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Email/), 'maria@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'pw');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await user.click(await screen.findByRole('button', { name: 'Send the link again' }));
    expect(await screen.findByText(/a new link is on its way/)).toBeInTheDocument();
    expect(calls.at(-1)).toEqual({
      key: 'POST /auth/resend-confirmation',
      body: { email: 'maria@example.test' },
    });
  });

  it('explains when no service is reachable', async () => {
    mockApi({
      'GET /users/me': () => problem(401, 'unauthorized'),
      'POST /auth/login?useCookies=true': () => new Response('Not found', { status: 404 }),
    });
    renderRoute('/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Email/), 'maria@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'pw');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Sign-in isn't available right now");
  });
});

describe('registration', () => {
  it('validates on the client, then registers in the current language', async () => {
    const { calls } = mockApi({
      'GET /users/me': () => problem(401, 'unauthorized'),
      'POST /auth/register': () => json(202),
    });
    renderRoute('/register', { language: 'el' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Δημιουργία λογαριασμού' }));
    expect(screen.getByLabelText(/^Email/)).toHaveAccessibleDescription(
      /Το πεδίο είναι υποχρεωτικό/,
    );
    expect(calls.some((c) => c.key === 'POST /auth/register')).toBe(false);

    await user.type(screen.getByLabelText(/^Email/), 'maria@example.test');
    await user.type(screen.getByLabelText(/^Κωδικός πρόσβασης/), 'correct horse battery');
    await user.type(screen.getByLabelText(/^Επιβεβαίωση κωδικού/), 'correct horse battery');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Δημιουργία λογαριασμού' }));

    expect(
      await screen.findByRole('heading', { name: 'Ελέγξτε το email σας' }),
    ).toBeInTheDocument();
    expect(calls.at(-1)?.body).toEqual({
      email: 'maria@example.test',
      password: 'correct horse battery',
      preferredLanguage: 'el',
    });
  });

  it('shows the password mismatch next to the confirmation field', async () => {
    mockApi({ 'GET /users/me': () => problem(401, 'unauthorized') });
    renderRoute('/register');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Password/), 'correct horse battery');
    await user.type(screen.getByLabelText(/^Confirm password/), 'something else');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByLabelText(/^Confirm password/)).toHaveAccessibleDescription(
      /The passwords do not match/,
    );
  });
});

describe('email links', () => {
  it('confirms the email address from the link', async () => {
    const { calls } = mockApi({
      'GET /users/me': () => problem(401, 'unauthorized'),
      'POST /auth/confirm-email': () => json(204),
    });
    renderRoute('/confirm-email?userId=abc&code=xyz');
    expect(await screen.findByText('Your email is confirmed')).toBeInTheDocument();
    expect(calls.filter((c) => c.key === 'POST /auth/confirm-email')).toEqual([
      { key: 'POST /auth/confirm-email', body: { userId: 'abc', code: 'xyz' } },
    ]);
  });

  it('reports an expired reset link', async () => {
    mockApi({
      'GET /users/me': () => problem(401, 'unauthorized'),
      'POST /auth/reset-password': () => problem(400, 'auth.invalid_token'),
    });
    renderRoute('/reset-password?email=maria%40example.test&code=old');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^New password/), 'a brand new passphrase');
    await user.type(screen.getByLabelText(/^Confirm new password/), 'a brand new passphrase');
    await user.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(await screen.findByText("This link doesn't work")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });
});

describe('account settings', () => {
  it('turns on two-step verification and shows recovery codes once', async () => {
    let enabled = false;
    mockApi({
      'GET /users/me': () => json(200, { ...signedInUser, twoFactorEnabled: enabled }),
      'GET /users/me/mfa': () =>
        json(200, { enabled, hasAuthenticator: enabled, recoveryCodesLeft: enabled ? 10 : 0 }),
      'POST /users/me/mfa/authenticator': () =>
        json(200, {
          sharedKey: 'jbsw y3dp ehpk 3pxp',
          authenticatorUri:
            'otpauth://totp/GlucoTrack:maria%40example.test?secret=JBSWY3DPEHPK3PXP&issuer=GlucoTrack&digits=6',
        }),
      'POST /users/me/mfa/enable': () => {
        enabled = true;
        return json(200, { recoveryCodes: ['aaaa1-bbbb1', 'aaaa2-bbbb2'] });
      },
    });
    renderRoute('/app/settings');
    const user = userEvent.setup();
    const section = await screen.findByRole('region', { name: 'Two-step verification' });
    await user.click(await within(section).findByRole('button', { name: 'Turn on' }));

    expect(await within(section).findByRole('img', { name: /QR code/ })).toBeInTheDocument();
    expect(within(section).getByText('jbsw y3dp ehpk 3pxp')).toBeInTheDocument();
    await user.type(within(section).getByLabelText(/^Verification code/), '123 456');
    await user.click(within(section).getByRole('button', { name: 'Verify and turn on' }));

    expect(await within(section).findByText('aaaa1-bbbb1')).toBeInTheDocument();
    await user.click(within(section).getByRole('button', { name: "I've saved my codes" }));
    expect(screen.queryByText('aaaa1-bbbb1')).not.toBeInTheDocument();
    expect(await within(section).findByText('10 recovery codes left')).toBeInTheDocument();
  });

  it('deletes the account only after acknowledgement and password', async () => {
    const { calls } = mockApi({
      'GET /users/me': () => json(200, signedInUser),
      'GET /users/me/mfa': () =>
        json(200, { enabled: false, hasAuthenticator: false, recoveryCodesLeft: 0 }),
      'DELETE /users/me': (body) =>
        (body as { password: string }).password === 'right password'
          ? json(204)
          : problem(400, 'auth.invalid_password'),
    });
    const { router } = renderRoute('/app/settings');
    const user = userEvent.setup();
    const section = await screen.findByRole('region', { name: 'Delete account' });
    await user.click(within(section).getByRole('button', { name: 'Delete my account' }));
    expect(within(section).queryByLabelText(/Enter your password/)).not.toBeInTheDocument();
    await user.click(within(section).getByRole('checkbox'));

    await user.type(within(section).getByLabelText(/Enter your password/), 'wrong');
    await user.click(within(section).getByRole('button', { name: 'Permanently delete account' }));
    expect(await within(section).findByRole('alert')).toHaveTextContent(
      'The password is incorrect.',
    );

    await user.clear(within(section).getByLabelText(/Enter your password/));
    await user.type(within(section).getByLabelText(/Enter your password/), 'right password');
    await user.click(within(section).getByRole('button', { name: 'Permanently delete account' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/account-deleted'));
    expect(calls.filter((c) => c.key === 'DELETE /users/me')).toHaveLength(2);
  });
});

describe('accessibility', () => {
  for (const language of ['en', 'el']) {
    for (const path of ['/login', '/register', '/forgot-password', '/app/settings']) {
      it(`${path} has no axe violations (${language})`, async () => {
        mockApi({
          'GET /users/me': () =>
            path.startsWith('/app') ? json(200, signedInUser) : problem(401, 'unauthorized'),
          'GET /users/me/mfa': () =>
            json(200, { enabled: false, hasAuthenticator: false, recoveryCodesLeft: 0 }),
        });
        const { container } = renderRoute(path, { language });
        await screen.findByRole('heading', { level: 1 });
        if (path === '/app/settings')
          await screen.findByRole('button', { name: /Turn on|Ενεργοποίηση/ });
        expect(await axeViolations(container)).toEqual([]);
      });
    }
  }
});
