import { describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError, createApiClient } from './index.ts';

function jsonResponse(status: number, body: unknown, contentType = 'application/json') {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } });
}

describe('createApiClient', () => {
  it('calls the versioned endpoint and parses JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, { service: 'DIALOG API' }));
    const client = createApiClient({ baseUrl: 'https://api.test/', fetch });

    const info = await client.system.getInfo();

    expect(info.service).toBe('DIALOG API');
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.test/api/v1/system/info');
  });

  it('sends language and bearer token headers when available', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, {}));
    const client = createApiClient({
      baseUrl: '',
      fetch,
      getLanguage: () => 'el',
      getAccessToken: async () => 'token-123',
    });

    await client.request('/system/info');

    const headers = fetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers['Accept-Language']).toBe('el');
    expect(headers.Authorization).toBe('Bearer token-123');
  });

  it('omits the Authorization header when signed out', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, {}));
    const client = createApiClient({ baseUrl: '', fetch, getAccessToken: () => undefined });

    await client.request('/system/info');

    const headers = fetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it('serializes JSON bodies', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient({ baseUrl: '', fetch });

    const result = await client.request('/things', { method: 'POST', body: { a: 1 } });

    expect(result).toBeUndefined();
    const init = fetch.mock.calls[0]?.[1] as RequestInit;
    expect(init.body).toBe('{"a":1}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('throws ApiError with problem details on error responses', async () => {
    const problem = {
      status: 400,
      title: 'One or more validation errors occurred.',
      errors: { value: ['Required'] },
    };
    const fetch = vi.fn().mockResolvedValue(jsonResponse(400, problem, 'application/problem+json'));
    const client = createApiClient({ baseUrl: '', fetch });

    const error = await client.request('/x').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
    expect((error as ApiError).isValidation).toBe(true);
    expect((error as ApiError).problem?.errors?.value).toEqual(['Required']);
  });

  it('throws ApiError without problem details for non-JSON errors', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('Bad gateway', { status: 502 }));
    const client = createApiClient({ baseUrl: '', fetch });

    const error = (await client.request('/x').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(502);
    expect(error.problem).toBeUndefined();
  });

  it('wraps transport failures in NetworkError', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = createApiClient({ baseUrl: '', fetch });

    await expect(client.request('/x')).rejects.toBeInstanceOf(NetworkError);
  });

  it('rejects relative paths that do not start with a slash', async () => {
    const client = createApiClient({ baseUrl: '', fetch: vi.fn() });
    await expect(client.request('system/info')).rejects.toThrow();
  });
});

describe('auth endpoints', () => {
  it('cookie sign-in posts credentials with cookies included and accepts an empty body', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('', { status: 200 }));
    const client = createApiClient({ baseUrl: '', fetch });

    await expect(
      client.auth.loginWithCookie({ email: 'a@b.test', password: 'pw' }),
    ).resolves.toBeUndefined();

    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/auth/login?useCookies=true');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    expect(JSON.parse(init.body as string)).toEqual({ email: 'a@b.test', password: 'pw' });
  });

  it('accepts 202 Accepted without a body', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    const client = createApiClient({ baseUrl: '', fetch });
    await expect(client.auth.forgotPassword('a@b.test')).resolves.toBeUndefined();
  });

  it('exposes the problem code and field errors', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          401,
          { status: 401, code: 'auth.two_factor_required' },
          'application/problem+json',
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          400,
          { status: 400, errors: { password: ['Too short'] } },
          'application/problem+json',
        ),
      );
    const client = createApiClient({ baseUrl: '', fetch });

    const login = await client.auth.loginWithCookie({ email: 'a', password: 'b' }).catch((e) => e);
    expect(login).toBeInstanceOf(ApiError);
    expect((login as ApiError).code).toBe('auth.two_factor_required');

    const register = await client.auth
      .register({ email: 'a', password: 'b', preferredLanguage: 'en' })
      .catch((e) => e);
    expect((register as ApiError).isValidation).toBe(true);
    expect((register as ApiError).fieldErrors.password).toEqual(['Too short']);
  });

  it('deletes the account with the password in the body', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient({ baseUrl: '', fetch });
    await client.account.delete('secret');
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/users/me');
    expect(init.method).toBe('DELETE');
    expect(JSON.parse(init.body as string)).toEqual({ password: 'secret' });
  });
});

describe('glucose endpoints', () => {
  it('builds list queries from defined values only', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(jsonResponse(200, { items: [], page: 1, pageSize: 20, totalCount: 0 }));
    const client = createApiClient({ baseUrl: '', fetch });

    await client.glucose.list({ from: '2026-12-01T00:00:00.000Z', context: 'fasting', page: 2 });

    expect(fetch.mock.calls[0]?.[0]).toBe(
      '/api/v1/glucose-readings?from=2026-12-01T00%3A00%3A00.000Z&context=fasting&page=2',
    );
  });

  it('encodes reading ids in paths and sends PUT bodies', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, {}));
    const client = createApiClient({ baseUrl: '', fetch });

    await client.glucose.update('a/b', { value: 5.5, unit: 'mmolPerL', measuredAt: 'x' });

    expect(fetch.mock.calls[0]?.[0]).toBe('/api/v1/glucose-readings/a%2Fb');
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('PUT');
  });
});

describe('dashboard, meals, health profile and consent endpoints', () => {
  function setup() {
    const fetch = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(200, {})));
    return { fetch, client: createApiClient({ baseUrl: '', fetch }) };
  }
  const call = (fetch: ReturnType<typeof vi.fn>, index = 0) => [
    fetch.mock.calls[index]?.[0],
    (fetch.mock.calls[index]?.[1] as RequestInit).method,
  ];

  it('uses the expected paths and methods', async () => {
    const { fetch, client } = setup();
    const meal = { eatenAt: '2026-12-04T08:00:00Z', type: 'breakfast' as const, items: [] };

    await client.dashboard.get();
    await client.meals.list({ page: 2 });
    await client.meals.create(meal);
    await client.meals.update('a/b', meal);
    await client.meals.delete('id1');
    await client.meals.dailyTotals('2026-12-04');
    await client.meals.dailyTotals();
    await client.healthProfile.get();
    await client.healthProfile.update({ usesInsulin: false, usesGlucoseMonitor: true });
    await client.consents.list();
    await client.consents.history();
    await client.consents.record({ type: 'productEmails', granted: true, version: '1' });

    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => call(fetch, i))).toEqual([
      ['/api/v1/dashboard', 'GET'],
      ['/api/v1/meals?page=2', 'GET'],
      ['/api/v1/meals', 'POST'],
      ['/api/v1/meals/a%2Fb', 'PUT'],
      ['/api/v1/meals/id1', 'DELETE'],
      ['/api/v1/meals/daily-totals?date=2026-12-04', 'GET'],
      ['/api/v1/meals/daily-totals', 'GET'],
      ['/api/v1/users/me/health-profile', 'GET'],
      ['/api/v1/users/me/health-profile', 'PUT'],
      ['/api/v1/users/me/consents', 'GET'],
      ['/api/v1/users/me/consents/history', 'GET'],
      ['/api/v1/users/me/consents', 'POST'],
    ]);
  });
});

describe('account profile and guardian endpoints', () => {
  it('uses the expected paths and methods', async () => {
    const fetch = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(200, {})));
    const client = createApiClient({ baseUrl: '', fetch });

    await client.auth.guardianConsent('u1', 'c1');
    await client.auth.resendGuardianConsent('child@example.test');
    await client.auth.usernameAvailable('maria.k');
    await client.account.updateProfile({ username: 'maria', preferredLanguage: 'el' });

    const calls = fetch.mock.calls.map((c) => [c[0], (c[1] as RequestInit).method]);
    expect(calls).toEqual([
      ['/api/v1/auth/guardian-consent', 'POST'],
      ['/api/v1/auth/resend-guardian-consent', 'POST'],
      ['/api/v1/auth/username-available?username=maria.k', 'GET'],
      ['/api/v1/users/me/profile', 'PUT'],
    ]);
  });
});
