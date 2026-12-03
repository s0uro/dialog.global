import { describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError, createApiClient } from './index.ts';

function jsonResponse(status: number, body: unknown, contentType = 'application/json') {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } });
}

describe('createApiClient', () => {
  it('calls the versioned endpoint and parses JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(jsonResponse(200, { service: 'GlucoTrack API' }));
    const client = createApiClient({ baseUrl: 'https://api.test/', fetch });

    const info = await client.system.getInfo();

    expect(info.service).toBe('GlucoTrack API');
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
