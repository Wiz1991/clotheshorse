// A shim: this moved to features/body, with words for names. New code imports it from there.
export { BodyPhotos } from '../features/body/BodyPhotos.tsx';
export {
  findLatestPhoto as latestShot,
  PHOTO_KINDS as SHOTS,
} from '../features/body/body-photos.ts';
export { TakePhotos } from '../features/body/TakePhotos.tsx';
