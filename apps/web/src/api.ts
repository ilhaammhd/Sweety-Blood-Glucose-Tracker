const CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 100;
let cacheVersion = 0;
const getCache = new Map<string, { value: unknown; expiresAt: number }>();

/** Clear cached GET responses after writes or when the signed-in user changes. */
export function clearApiCache() {
  cacheVersion += 1;
  getCache.clear();
}

export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  options.signal?.throwIfAborted();

  if (method === 'GET') {
    for (const [key, entry] of getCache) {
      if (entry.expiresAt <= Date.now()) getCache.delete(key);
    }
    const cached = getCache.get(path);
    if (cached && cached.expiresAt > Date.now()) return cached.value as T;
    if (cached) getCache.delete(path);
  } else {
    // The same cache contains account-specific information, so clear it before
    // registration, login, logout, and every reading mutation.
    clearApiCache();
  }

  const requestVersion = cacheVersion;
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || 'Request failed.');

  if (method !== 'GET') clearApiCache();
  if (method === 'GET' && requestVersion === cacheVersion && !options.signal?.aborted) {
    // Bound memory while browsing many history pages or doctor searches.
    if (getCache.size >= MAX_CACHE_ENTRIES) getCache.delete(getCache.keys().next().value!);
    getCache.set(path, { value: body.data, expiresAt: Date.now() + CACHE_TTL_MS });
  }
  return body.data as T;
}
