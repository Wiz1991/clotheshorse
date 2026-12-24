// Shim: the code lives in lib/pose/. The old names stay for the files that still import them from here.
export {
  cropToFrame as cropTo,
  FAULT,
  FRAME,
  findLightHint as light,
  findPlaceHint as place,
  type Hint,
  isTilted as tilted,
  type Kind,
  MAIN,
  measureDetail as detail,
  POSES,
  type Pose,
  type Rect,
} from './pose/index.ts';
