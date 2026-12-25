// What the share menu of an Android phone sent. The service worker (web/public/sw.js) takes it in before there is a page, and keeps it in this cache until it is read here.
const CACHE = 'dresser-shared';

export interface Shared {
  text: string;
  photos: File[];
}

/** Reads it once: it is gone afterwards. */
export async function takeShared(): Promise<Shared | null> {
  if (!('caches' in window) || !(await caches.has(CACHE))) {
    return null;
  }
  const cache = await caches.open(CACHE);
  const text = (await (await cache.match('/share/text'))?.text()) ?? '';
  const photos: File[] = [];
  for (let answer = await cache.match('/share/0'); answer; ) {
    const picture = await answer.blob();
    photos.push(new File([picture], `shared-${photos.length}`, { type: picture.type }));
    answer = await cache.match(`/share/${photos.length}`);
  }
  await caches.delete(CACHE);
  return { text, photos };
}

/** The first web address in what an app shares: "Look at this shirt https://…". */
export const findLink = (text: string) => /https?:\/\/[^\s<>"']+/i.exec(text)?.[0];
