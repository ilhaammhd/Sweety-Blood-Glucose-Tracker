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
});
