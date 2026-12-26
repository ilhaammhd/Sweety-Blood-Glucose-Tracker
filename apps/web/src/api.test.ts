import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, clearApiCache } from './api';

function jsonResponse(data: unknown) {
  return {
    ok: true,
    json: async () => ({ data }),
  } as Response;
}

describe('API response cache', () => {
  let request: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    clearApiCache();
    request = vi.fn().mockResolvedValue(jsonResponse({ count: 3 }));
    vi.stubGlobal('fetch', request);
  });

  afterEach(() => {
    clearApiCache();
    vi.unstubAllGlobals();
  });

  it('reuses a successful GET response for the same page URL', async () => {
    const first = await api('/readings?page=1&limit=20');
    const second = await api('/readings?page=1&limit=20');

    expect(first).toEqual({ count: 3 });
    expect(second).toEqual(first);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('clears cached pages after a write', async () => {
    await api('/readings?page=1&limit=20');
    await api('/readings/reading-1', { method: 'PATCH', body: '{}' });
    await api('/readings?page=1&limit=20');

    expect(request).toHaveBeenCalledTimes(3);
  });

  it('does not cache an old response after the account changes', async () => {
    let finish!: (response: Response) => void;
    request.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    );
    const previousAccountRequest = api('/readings');
    clearApiCache();
    finish(jsonResponse({ count: 99 }));
    await previousAccountRequest;
    expect(await api('/readings')).toEqual({ count: 3 });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('invalidates responses fetched while a write was pending', async () => {
    let finish!: (response: Response) => void;
    request.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    );
    const write = api('/readings/1', { method: 'PATCH', body: '{}' });
    await api('/readings');
    finish(jsonResponse({ updated: true }));
    await write;
    await api('/readings');
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('rejects an aborted request even when its response is cached', async () => {
    await api('/readings');
    const controller = new AbortController();
    controller.abort();
    await expect(api('/readings', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
