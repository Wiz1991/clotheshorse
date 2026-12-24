// Photo checks and barcode reading. Plain image maths on a small copy of the picture: no AI, no server, an answer in well under a second.
export {
  checkPhoto,
  findAdvice,
  type Look,
  SHARP,
  THREAD,
  WEAVE,
} from './check.ts';
export { type Code, readCode } from './codes.ts';
export { findMainColour, toLab } from './colour.ts';
export { BadPicture, checkFile, makeSmallCopy, openPicture, prepareUpload } from './files.ts';
export { type Found, findGarment } from './garment-finder.ts';
export { halvePicture, type Px } from './pixels.ts';
export { measureSharpness } from './sharpness.ts';
export type { ShotKind } from './shot.ts';
export { measureWeave } from './weave.ts';
