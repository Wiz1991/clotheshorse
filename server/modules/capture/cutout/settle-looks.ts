// Several looks at one photo, made into one answer. Where they differ, whole patches are judged: by their colour (does it occur in what all looks call garment, or in what all call background?) and by the majority.
import { clothDist, palette, type Swatch } from '../colour.ts';
import { blobs, boxBlur, hollow, isEnclosed } from './shapes.ts';

/** A look says for each pixel how likely it is garment, 0 to 1. */
export type Look = Float32Array;

const FAR = 60;
/** How far a pixel is from the closest of these colours. */
export function nearestDistance(lab: Float32Array, pixel: number, colours: Swatch[]) {
  let nearest = FAR;
  for (const colour of colours) {
    nearest = Math.min(nearest, clothDist(lab, colour.lab, pixel * 3));
  }
  return nearest;
}

interface Agreement {
  least: Float32Array;
  most: Float32Array;
  average: Float32Array;
  /** number of pixels that every look calls garment */
  certain: number;
}

export function settle(looks: Look[], lab: Float32Array, width: number, height: number): Look {
  const agreement = compareLooks(looks, width * height);
  const { least, most, average, certain } = agreement;
  const answer = Float32Array.from(average);
  const garment = palette(lab, i => least[i] > 0.6, 10, 8).filter(colour => colour.share > 0.03);
  const ground = palette(lab, i => most[i] < 0.3, 10, 10).filter(colour => colour.share > 0.03);
  if (!garment.length || !ground.length) {
    return answer;
  }
  const evidence = colourEvidence(most, lab, garment, ground, width, height);
  const thrownOut = judgePatches(answer, agreement, evidence, width, height);
  dropRestOfSheet(answer, lab, thrownOut, certain, width, height);
  fillWrongHoles(answer, lab, garment, width, height);
  return answer;
}

function compareLooks(looks: Look[], total: number): Agreement {
  const least = new Float32Array(total);
  const most = new Float32Array(total);
  const average = new Float32Array(total);
  let certain = 0;
  for (let i = 0; i < total; i++) {
    let low = 1;
    let high = 0;
    let sum = 0;
    for (const look of looks) {
      const value = look[i];
      sum += value;
      if (value < low) {
        low = value;
      }
      if (value > high) {
        high = value;
      }
    }
    least[i] = low;
    most[i] = high;
    average[i] = sum / looks.length;
    if (low > 0.5) {
      certain++;
    }
  }
  return { least, most, average, certain };
}

/** From -1, the colour of the ground, to 1, the colour of the garment. */
function colourEvidence(
  most: Float32Array,
  lab: Float32Array,
  garment: Swatch[],
  ground: Swatch[],
  width: number,
  height: number,
) {
  const evidence = new Float32Array(width * height);
  for (let i = 0; i < evidence.length; i++) {
    if (most[i] > 0.5) {
      const lead = nearestDistance(lab, i, ground) - nearestDistance(lab, i, garment);
      evidence[i] = Math.max(-1, Math.min(1, lead / 14));
    }
  }
  return boxBlur(evidence, width, height, 3);
}

/** Decides each patch the looks disagree about, and marks the large ones that were thrown out. */
function judgePatches(
  answer: Look,
  { least, most, average, certain }: Agreement,
  evidence: Float32Array,
  width: number,
  height: number,
): Uint8Array {
  const total = width * height;
  const thrownOut = new Uint8Array(total);
  for (const side of [1, -1]) {
    const disputed = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      if (least[i] <= 0.5 && most[i] > 0.5 && (evidence[i] >= 0 ? 1 : -1) === side) {
        disputed[i] = 1;
      }
    }
    const { id, list } = blobs(disputed, width, height);
    const votes = list.map(() => 0);
    const colours = list.map(() => 0);
    for (let i = 0; i < total; i++) {
      if (id[i]) {
        votes[id[i]] += average[i];
        colours[id[i]] += evidence[i];
      }
    }
    const keep = list.map((patch, k) => {
      const vote = votes[k] / patch.n - 0.5;
      return patch.n < certain * 0.02 ? vote > 0 : vote * 1.2 + colours[k] / patch.n > 0;
    });
    for (let i = 0; i < total; i++) {
      if (!id[i]) {
        continue;
      }
      if (keep[id[i]]) {
        answer[i] = most[i];
      } else {
        answer[i] = Math.min(least[i], 0.49);
        if (list[id[i]].n >= certain * 0.008) {
          thrownOut[i] = 1;
        }
      }
    }
  }
  return thrownOut;
}

/** More of the sheet that was just thrown out may be left at the outline, where all looks were wrong together. Only when that colour is nowhere near the garment's own. */
function dropRestOfSheet(
  answer: Look,
  lab: Float32Array,
  thrownOut: Uint8Array,
  certain: number,
  width: number,
  height: number,
) {
  const total = width * height;
  const own = palette(lab, i => answer[i] > 0.5, 10, 6).filter(colour => colour.share > 0.12);
  const sheet = palette(lab, i => !!thrownOut[i], 12, 3).filter(
    colour => colour.share > 0.25 && own.every(other => clothDist(other.lab, colour.lab) > 22),
  );
  if (!sheet.length) {
    return;
  }
  const alike = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (answer[i] > 0.5 && nearestDistance(lab, i, sheet) < 15) {
      alike[i] = 1;
    }
  }
  const { id, list } = blobs(alike, width, height);
  const atOutline = new Uint8Array(list.length);
  for (let i = width; i < total - width; i++) {
    if (
      id[i] &&
      (answer[i - 1] <= 0.5 ||
        answer[i + 1] <= 0.5 ||
        answer[i - width] <= 0.5 ||
        answer[i + width] <= 0.5)
    ) {
      atOutline[id[i]] = 1;
    }
  }
  for (let i = 0; i < total; i++) {
    if (id[i] && atOutline[id[i]] && list[id[i]].n < certain * 0.12) {
      answer[i] = Math.min(answer[i], 0.1);
    }
  }
}

/** A hole that has the garment's colours, not those of the ground around it, is a mistake. */
function fillWrongHoles(
  answer: Look,
  lab: Float32Array,
  garment: Swatch[],
  width: number,
  height: number,
) {
  const off = hollow(answer);
  const { id, list } = blobs(off, width, height);
  const reachesEdge = list.map(({ x0, y0, x1, y1 }) => {
    return x0 === 0 || y0 === 0 || x1 === width - 1 || y1 === height - 1;
  });
  const ground = palette(lab, i => !!id[i] && reachesEdge[id[i]], 10, 8).filter(
    colour => colour.share > 0.03,
  );
  const likeGarment = list.map(() => 0);
  for (let i = 0; i < off.length; i++) {
    if (off[i] && nearestDistance(lab, i, garment) < nearestDistance(lab, i, ground) - 2) {
      likeGarment[id[i]]++;
    }
  }
  const isMistake = list.map(
    (hole, k) => k > 0 && isEnclosed(hole, width, height) && likeGarment[k] > hole.n * 0.6,
  );
  for (let i = 0; i < off.length; i++) {
    if (isMistake[id[i]]) {
      answer[i] = 1;
    }
  }
}
