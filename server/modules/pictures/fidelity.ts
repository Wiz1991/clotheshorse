// Is the recreated picture still the same garment? Several narrow measurements against the real cut-out, each with a plain sentence. No single number can be trusted here.
import type { GarmentType, Item } from '../../../shared/types.ts';
import { compareButtons } from './fidelity/buttons.ts';
import { compareCloth } from './fidelity/cloth.ts';
import { compareColour } from './fidelity/colour-check.ts';
import { compareDetails } from './fidelity/details.ts';
import type { Finding } from './fidelity/finding.ts';
import { garmentPixels } from './fidelity/garment-pixels.ts';
import { compareShape, turnBetween } from './fidelity/shape.ts';
import { compareStripes } from './fidelity/stripes.ts';
import { compareWords, type ReadWords } from './fidelity/words.ts';

export interface Check {
  name: string;
  ok: boolean;
  note?: string;
}
export interface Verdict {
  score: number;
  checks: Check[];
}
/** What is known about the garment already. */
export interface Known {
  type?: GarmentType;
  pattern?: Item['pattern'];
  read?: ReadWords;
}

/** Heights the garments are measured at. The weave and buttons need the larger one. */
const SMALL = 480;
const LARGE = 960;

/** Compare the real cut-out with a recreated picture. Both on transparent or plain ground. */
export async function compare(real: Buffer, made: Buffer, known: Known = {}): Promise<Verdict> {
  const asPhotographed = await garmentPixels(real, SMALL);
  const smallMade = await garmentPixels(made, SMALL);
  if (!asPhotographed || !smallMade) {
    return {
      score: 0,
      checks: [{ name: 'Shape', ok: false, note: 'No garment could be found in the picture.' }],
    };
  }
  // a garment photographed at a slant is turned upright before anything is measured
  const turn = turnBetween(asPhotographed, smallMade);
  const upright = turn ? await garmentPixels(real, SMALL, turn) : null;
  const smallReal = upright ?? asPhotographed;
  const [largeReal, largeMade] = await Promise.all([
    garmentPixels(real, LARGE, turn),
    garmentPixels(made, LARGE),
  ]);
  const stripes = compareStripes(smallReal, smallMade, known.pattern);
  const findings = [
    compareShape(smallReal, smallMade, known.type),
    compareColour(smallReal, smallMade),
    compareCloth(largeReal, largeMade),
    ...stripes,
    compareButtons(largeReal, largeMade),
  ];
  // stripes and checks are lines everywhere, so looking for an extra line there says nothing
  if (!stripes.length) {
    findings.push(compareDetails(smallReal, smallMade));
    if (known.read && known.pattern !== 'check') {
      findings.push(await compareWords(real, made, known.read));
    }
  }
  return toVerdict(findings.filter(finding => finding !== null));
}

function toVerdict(findings: Finding[]): Verdict {
  let score = 1;
  for (const { fault, weight } of findings) {
    score *= 1 - weight * fault;
  }
  return { score: Math.round(score * 100) / 100, checks: findings.map(toCheck) };
}

function toCheck({ name, fault, note, fine }: Finding): Check {
  if (fault > 0) {
    return { name, ok: false, note };
  }
  return { name, ok: true, ...(fine && { note: fine }) };
}
