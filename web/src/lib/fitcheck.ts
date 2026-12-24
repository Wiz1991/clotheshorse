// Shim: the code lives in lib/fitcheck/. The old names stay for the files that still import them from here.
export {
  canCheckFit as fits,
  chooseSize as bestSize,
  describeDifference as refWords,
  describeLevel as level,
  FIT_SLOTS,
  findReference as refOf,
  hasMeasurements as hasBody,
  type Judged,
  judgeFit as judge,
  listNeighbours as around,
  type Piece,
  parseSizes as readSizes,
  pickSizes as among,
  type RefSlot,
  type Sized,
  writeQuestion as question,
} from './fitcheck/index.ts';
