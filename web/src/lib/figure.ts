// Shim: the code lives in lib/figure/. The old names stay for the files that still import them from here.
export {
  BODY_PARTS,
  type BodyKey,
  completeBody as fullBody,
  drawBodyGuide as bodyGuide,
  drawFigure as figure,
  drawFlatPicture as flatPicture,
  type FigureOpts,
  type FlatKey,
  type FullBody,
  formatDifference as signed,
  formatLength as len,
  guessFit as typical,
  listFlatParts as flatParts,
  type Unit,
} from './figure/index.ts';
