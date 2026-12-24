// Shim: the code lives in lib/art/. The old names stay for the files that still import them from here.
export {
  drawGarmentArt as svg,
  drawWeaveTile as tile,
  lightness as lum,
  shadeColour as shade,
} from './art/index.ts';
