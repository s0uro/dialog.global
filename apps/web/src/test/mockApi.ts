import { vi } from 'vitest';

type Handler = (body: unknown, init: RequestInit, url: URL) => Response | Promise<Response>;

export const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: body === undefined ? {} : { 'Content-Type': 'application/problem+json' },
  });

export const problem = (status: number, code: string) => json(status, { status, code });

/**
 * Replaces global fetch with route handlers keyed by "METHOD /path" (path after /api/v1,
 * query string included). A key without a query string matches any query for that path.
 * Unhandled requests fail the test loudly.
 */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: { key: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const key = `${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}${url.search}`;
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    calls.push({ key, body });
    const handler =
      handlers[key] ?? handlers[`${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`];
    if (!handler) {
      throw new Error(`Unhandled request: ${key}`);
    }
    return handler(body, init, url);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export const signedInUser = {
  id: '01a23e28-d6c1-7ee7-b0ab-4040c4e8dbd1',
  email: 'maria@example.test',
  emailConfirmed: true,
  displayName: 'Maria',
  preferredLanguage: 'en',
  twoFactorEnabled: false,
  createdAtUtc: '2026-12-01T10:00:00Z',
};
