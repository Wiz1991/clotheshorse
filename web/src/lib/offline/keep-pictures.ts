// Fetches the pictures of everything that is owned ahead of time, so that the whole wardrobe can be seen without a connection. The service worker stores what passes through it.
import type { Item, State } from '../../../../shared/types.ts';
import { findShownPhoto, getMediaUrl, getTileUrl, hasBackground } from '../garment.ts';

const CACHE = 'dresser-media';
/** The width of a picture in the wardrobe. Where a larger one is missing, the service worker gives this one. */
const WIDTH = 480;
/** The words on it have to be readable. */
const LABEL_WIDTH = 960;
/** A wardrobe of any size fits, and it stays well below what the service worker stores at most. */
const MOST_PICTURES = 2000;
const MOST_TRY_ONS = 12;
const AT_ONCE = 2;
/** What the person looks at comes first. */
const START_AFTER = 3000;

const isPhotoId = (id: unknown): id is string => typeof id === 'string' && id.length > 0;

function listOtherPhotos({ photos }: Item) {
  const { flat, cut, front, back, texture, shop, more = [] } = photos;
  return [flat, cut, front, back, texture, shop, ...more].filter(isPhotoId);
}

/** The most important ones first: how each garment looks, then its label, then the rest. */
export function listPicturesToKeep({ items, tryons }: Pick<State, 'items' | 'tryons'>): string[] {
  const shown = items.flatMap(item => findShownPhoto(item) ?? []);
  const labels = items.map(item => item.photos.label).filter(isPhotoId);
  const triedOn = tryons.map(tried => tried.media).filter(isPhotoId);
  const urls = [
    ...shown.map(photo =>
      hasBackground(photo) ? getTileUrl(photo.id, WIDTH) : getMediaUrl(photo.id, WIDTH),
    ),
    ...shown.map(({ id }) => getMediaUrl(id, WIDTH)),
    ...labels.map(id => getMediaUrl(id, LABEL_WIDTH)),
    ...items.flatMap(listOtherPhotos).map(id => getMediaUrl(id, WIDTH)),
    ...triedOn.slice(0, MOST_TRY_ONS).map(id => getMediaUrl(id, WIDTH)),
  ];
  return [...new Set(urls)].slice(0, MOST_PICTURES);
}

async function listMissing(urls: string[]) {
  const cache = await caches.open(CACHE);
  const kept = new Set((await cache.keys()).map(({ url }) => url.slice(location.origin.length)));
  return urls.filter(url => !kept.has(url));
}

async function fetchAll(urls: string[]) {
  const left = [...urls];
  const fetchNext = async () => {
    for (let url = left.shift(); url; url = left.shift()) {
      const answer = await fetch(url, { priority: 'low' });
      await answer.blob();
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, fetchNext));
}

const wantsLittleData = () =>
  !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

let timer = 0;
let isBusy = false;
/** What was asked for last, so that a change of something else costs nothing. */
let doneFor = '';

/** Call it with every new state. */
export function keepPictures(state: State) {
  if (!navigator.serviceWorker?.controller || wantsLittleData()) {
    return;
  }
  clearTimeout(timer);
  timer = window.setTimeout(async () => {
    const urls = listPicturesToKeep(state);
    const wanted = urls.join();
    if (isBusy || wanted === doneFor) {
      return;
    }
    isBusy = true;
    try {
      await fetchAll(await listMissing(urls));
      doneFor = wanted;
    } catch {
      // no connection any more: the next state tries again
    }
    isBusy = false;
  }, START_AFTER);
}
