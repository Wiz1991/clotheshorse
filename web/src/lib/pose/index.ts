// The poses of the camera screen: an outline of each, where it stands in the picture, and the image maths that compares the live picture with it.
// No DOM in here, so all of it can be tested.
export { cropToFrame, type Rect } from './framing.ts';
export { FAULT, findLightHint, findPlaceHint, type Hint, isTilted } from './hints.ts';
export { FRAME, type Kind, MAIN, POSES, type Pose } from './outlines.ts';
export { measureDetail } from './sharpest.ts';
