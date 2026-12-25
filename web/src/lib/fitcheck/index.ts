// Judging a garment before it is bought: one verdict from body measurements or from the best-fitting piece, and which size to take.
export { chooseSize, type Sized } from './best-size.ts';
export { type Judged, judgeFit } from './judge.ts';
export { canCheckFit, FIT_SLOTS, findReference, type RefSlot } from './reference.ts';
export { listNeighbours, parseSizes, pickSizes } from './sizes.ts';
export { describeDifference, writeQuestion } from './wording.ts';
