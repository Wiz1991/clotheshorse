// Is there cloth in the mask that looks like the background, where the outline runs through plain cloth instead of along an edge? Such as a red sheet between two trouser legs.
import { palette } from '../colour.ts';
import { nearestDistance } from './settle-looks.ts';
import { type Blobs, blobs, grow, solid } from './shapes.ts';

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Grey sleeves on a grey floor look the same, so this is only a reason to look again. */
export function hasSheetInside(
  garment: Float32Array,
  lab: Float32Array,
  width: number,
  height: number,
): boolean {
  const on = solid(garment);
  const size = Math.min(width, height);
  const near = grow(on, width, height, Math.round(size * 0.012));
  const ground = palette(lab, i => !near[i], 12, 8).filter(colour => colour.share > 0.07);
  if (!ground.length) {
    return false;
  }
  const likeGround = new Uint8Array(on.length);
  let alike = 0;
  let area = 0;
  for (let i = 0; i < on.length; i++) {
    if (on[i]) {
      area++;
      if (nearestDistance(lab, i, ground) < 13) {
        likeGround[i] = 1;
        alike++;
      }
    }
  }
  if (alike < area * 0.004) {
    return false;
  }
  const patches = blobs(likeGround, width, height);
  const gap = Math.max(4, Math.round(size * 0.008));
  const { tries, hits } = countSoftOutline(patches, on, lab, width, height, gap);
  return patches.list.some(
    (patch, k) => k > 0 && patch.n > area * 0.003 && tries[k] >= 12 && hits[k] / tries[k] >= 0.5,
  );
}

/** For each patch: at how many places the outline passes it, and at how many of them the colour is the same on both sides. */
function countSoftOutline(
  { id, list }: Blobs,
  on: Uint8Array,
  lab: Float32Array,
  width: number,
  height: number,
  gap: number,
) {
  const hits = list.map(() => 0);
  const tries = list.map(() => 0);
  for (let y = gap; y < height - gap; y++) {
    for (let x = gap; x < width - gap; x++) {
      const pixel = y * width + x;
      if (!on[pixel]) {
        continue;
      }
      for (const [dx, dy] of SIDES) {
        const outwards = dy * width + dx;
        if (on[pixel + outwards]) {
          continue;
        }
        const inside = pixel - outwards * (gap >> 1);
        const outside = pixel + outwards * gap;
        const patch = id[inside] || id[pixel];
        if (!patch || on[outside]) {
          continue;
        }
        tries[patch]++;
        const difference = Math.hypot(
          lab[inside * 3] - lab[outside * 3],
          lab[inside * 3 + 1] - lab[outside * 3 + 1],
          lab[inside * 3 + 2] - lab[outside * 3 + 2],
        );
        if (difference < 9) {
          hits[patch]++;
        }
      }
    }
  }
  return { tries, hits };
}
