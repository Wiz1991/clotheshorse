// What the service worker kept from last time. Reading it directly lets the app open at once, while the server is still being asked.
const CACHE = 'dresser-data';

export async function readKeptAnswer<T>(path: '/api/state' | '/api/session'): Promise<T | null> {
  try {
    if (!(await caches.has(CACHE))) {
      return null;
    }
    const cache = await caches.open(CACHE);
    const answer = await cache.match(path);
    return answer ? await answer.json() : null;
  } catch {
    // no https, or storage is switched off
    return null;
  }
}
