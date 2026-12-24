// Is there enough light, not too much, and has it a colour of its own?
import type { CheckResult } from '../../../../shared/types.ts';
import { type Lab, palette } from '../colour.ts';
import { ascending, quantile, say } from './check.ts';
import type { SmallCopy } from './garment-area.ts';

export interface Light {
  /** lightness of the brightest things, of the middle of the picture's range, and of the middle of the garment's */
  bright: number;
  mid: number;
  own: number;
  /** share of the garment that is burnt out */
  burnt: number;
}

export function measureLight({ rgb, lab }: SmallCopy, area: Uint8Array): Light {
  const lightness = new Float32Array(area.length);
  const inside: number[] = [];
  let burnt = 0;
  for (let i = 0; i < area.length; i++) {
    lightness[i] = lab[i * 3];
    if (area[i]) {
      inside.push(lightness[i]);
      if (rgb[i * 3] > 250 && rgb[i * 3 + 1] > 250 && rgb[i * 3 + 2] > 248) {
        burnt++;
      }
    }
  }
  const all = lightness.sort();
  return {
    bright: quantile(all, 0.95),
    mid: quantile(all, 0.5),
    own: quantile(inside.sort(ascending), 0.5),
    burnt: burnt / Math.max(1, inside.length),
  };
}

/** A label is white and may be burnt out much further than cloth. */
const MOST_BURNT = {
  label: { warn: 0.3, bad: 0.5 },
  cloth: { warn: 0.035, bad: 0.12 },
};

export function checkLight({ bright, mid, burnt }: Light, isLabel: boolean): CheckResult {
  const limit = isLabel ? MOST_BURNT.label : MOST_BURNT.cloth;
  // a black jumper on a black chair is dark in good light too, so the brightest things in the picture decide
  if (bright < 38 || (mid < 13 && bright < 50)) {
    return say('light', 'bad', 'Too dark', 'Add more light');
  }
  if (burnt > limit.bad) {
    return say('light', 'bad', 'Too bright', 'Turn the flash off');
  }
  if (bright < 52) {
    return say('light', 'warn', 'A little dark', 'Add more light');
  }
  if (burnt > limit.warn) {
    return say('light', 'warn', 'A little bright', 'Turn the flash off');
  }
  return say('light', 'ok', 'Good light');
}

/** Colour of the light: white paper tells for sure, a pale ground is a hint, anything else says nothing. */
export function checkCast(
  lab: Float32Array,
  area: Uint8Array,
  paper: Lab | undefined,
): { cast: number; result?: CheckResult } | null {
  const paleGround = palette(lab, i => !area[i], 9, 3).find(
    colour => colour.share > 0.3 && colour.lab[0] > 68,
  );
  const reference = paper ?? paleGround?.lab;
  if (!reference) {
    return null;
  }
  const cast = Math.hypot(reference[1], reference[2]);
  if (paper) {
    const label = cast > 9 ? 'Colour corrected from the paper' : 'Colours look true';
    return { cast, result: say('cast', 'ok', label) };
  }
  if (cast <= 13) {
    return { cast, result: say('cast', 'ok', 'Colours look true') };
  }
  // the ground has a strong colour of its own
  if (cast >= 30) {
    return { cast };
  }
  return {
    cast,
    result: say('cast', 'warn', `Light looks ${tintName(reference)}`, 'Use daylight'),
  };
}

function tintName([, a, b]: Lab) {
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (hue < 25 || hue > 330) {
    return 'pink';
  }
  if (hue < 60) {
    return 'orange';
  }
  if (hue < 110) {
    return 'yellow';
  }
  return hue < 190 ? 'green' : 'blue';
}
