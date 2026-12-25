// Recreated flat lays, body photos and try-on. Pictures are proposals: the real photo is never replaced or removed by any of this.
import type { Module } from '../../core/context.ts';
import { bodyPhotos } from './body-photos.ts';
import { flatLays } from './flat-lays.ts';
import { pictureOrders } from './picture-orders.ts';
import { studioPhotos } from './studio-photo.ts';
import { tidyPictures } from './tidy-pictures.ts';
import { tryOns } from './try-ons.ts';

const TIDY_EVERY = 5 * 60_000;
const FIRST_TIDY = 20_000;

export const images: Module = r => {
  let isClosing = false;
  r.app.addHook('preClose', async () => {
    isClosing = true;
  });
  flatLays(
    r,
    pictureOrders(r, 'flatlay', () => isClosing),
  );
  bodyPhotos(r);
  studioPhotos(r);
  tryOns(
    r,
    pictureOrders(r, 'tryon', () => isClosing),
  );
  r.jobs.every(TIDY_EVERY, () => tidyPictures(r), FIRST_TIDY);
};
