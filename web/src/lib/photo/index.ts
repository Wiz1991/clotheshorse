// Photo checks and barcode reading. Plain image maths on a small copy of the picture: no AI, no server, an answer in well under a second.
export { checkPhoto, findAdvice, type Look } from './check.ts';
export { readCode } from './codes.ts';
export { BadPicture, checkFile, makeSmallCopy, prepareUpload } from './files.ts';
export { type Px } from './pixels.ts';
export type { ShotKind } from './shot.ts';
