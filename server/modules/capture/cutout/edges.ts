// How see-through each pixel of the cut-out is. The mask is coarser than the picture, so its outline is moved to where the picture has an edge.
import { boxBlur } from './shapes.ts';

/** `perMaskPixel`: pixels of the picture for one of the mask that `alpha` was made from. Changes `alpha`. */
export function sharpenOutline(
  alpha: Float32Array,
  rgb: Uint8Array,
  width: number,
  height: number,
  perMaskPixel: number,
): Float32Array {
  followPicture(alpha, rgb, width, height, perMaskPixel);
  // steepen, a touch inside the line, so no background colour is left on the rim
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = Math.max(0, Math.min(1, (alpha[i] - 0.42) / 0.4));
  }
  return boxBlur(alpha, width, height, 1);
}

/** A guided filter along the colour direction that best separates garment from background. */
function followPicture(
  alpha: Float32Array,
  rgb: Uint8Array,
  width: number,
  height: number,
  perMaskPixel: number,
) {
  const radius = Math.max(2, Math.min(9, Math.round(2.2 * perMaskPixel)));
  const near = boxBlur(alpha, width, height, radius * 2);
  const atOutline = near.map(value => (value > 0.02 && value < 0.98 ? 1 : 0));
  const direction = separatingColour(alpha, rgb, atOutline);
  if (!direction) {
    return;
  }
  const guide = projectOn(direction, rgb, alpha.length);
  const { slope, offset } = localFit(guide, alpha, width, height, radius);
  for (let i = 0; i < alpha.length; i++) {
    if (atOutline[i]) {
      const fitted = slope[i] * guide[i] + offset[i];
      alpha[i] = 0.35 * alpha[i] + 0.65 * Math.max(0, Math.min(1, fitted));
    }
  }
}

/** From the mean colour just outside the outline to the one just inside. Null when they are too alike to tell. */
function separatingColour(alpha: Float32Array, rgb: Uint8Array, atOutline: Float32Array) {
  const inside = [0, 0, 0];
  const outside = [0, 0, 0];
  let insideCount = 0;
  let outsideCount = 0;
  for (let i = 0; i < alpha.length; i++) {
    if (!atOutline[i]) {
      continue;
    }
    if (alpha[i] > 0.97) {
      insideCount++;
      for (let channel = 0; channel < 3; channel++) {
        inside[channel] += rgb[i * 3 + channel];
      }
    } else if (alpha[i] < 0.03) {
      outsideCount++;
      for (let channel = 0; channel < 3; channel++) {
        outside[channel] += rgb[i * 3 + channel];
      }
    }
  }
  const direction = [0, 1, 2].map(
    channel =>
      inside[channel] / Math.max(1, insideCount) - outside[channel] / Math.max(1, outsideCount),
  );
  const canTell = insideCount > 50 && outsideCount > 50 && Math.hypot(...direction) > 18;
  return canTell ? direction : null;
}

function projectOn(direction: number[], rgb: Uint8Array, count: number) {
  const [red, green, blue] = direction;
  const length = Math.hypot(...direction);
  const guide = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    guide[i] = (rgb[i * 3] * red + rgb[i * 3 + 1] * green + rgb[i * 3 + 2] * blue) / length / 255;
  }
  return guide;
}

/** Around each pixel the straight line that best gives `alpha` from `guide`. */
function localFit(
  guide: Float32Array,
  alpha: Float32Array,
  width: number,
  height: number,
  radius: number,
) {
  const blurred = (values: Float32Array) => boxBlur(values, width, height, radius);
  const meanGuide = blurred(guide);
  const meanAlpha = blurred(alpha);
  const meanSquare = blurred(product(guide, guide));
  const meanProduct = blurred(product(guide, alpha));
  const slope = new Float32Array(alpha.length);
  const offset = new Float32Array(alpha.length);
  const smoothing = 6e-4;
  for (let i = 0; i < alpha.length; i++) {
    slope[i] =
      (meanProduct[i] - meanGuide[i] * meanAlpha[i]) /
      (meanSquare[i] - meanGuide[i] * meanGuide[i] + smoothing);
    offset[i] = meanAlpha[i] - slope[i] * meanGuide[i];
  }
  return { slope: blurred(slope), offset: blurred(offset) };
}

function product(one: Float32Array, other: Float32Array) {
  const out = new Float32Array(one.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = one[i] * other[i];
  }
  return out;
}
