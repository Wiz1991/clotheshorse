// The picture that shows where to measure a body.
import type { Body } from '../../../../shared/types.ts';
import {
  completeBody,
  type Department,
  drawHead,
  type FullBody,
  findLandmarks,
  type Landmarks,
  outlineBody,
} from './body.ts';
import { FONT, SPACE_ABOVE } from './figure-notes.ts';
import { drawWhole, format } from './paths.ts';

export type BodyKey = keyof FullBody;
export const BODY_PARTS: [BodyKey, string, string][] = [
  ['height', 'Height', 'Barefoot, against a wall'],
  ['chest', 'Chest', 'Around the fullest part, tape level'],
  ['waist', 'Waist', 'Where your trousers sit'],
  ['hip', 'Hips', 'Around the widest part'],
  ['shoulder', 'Shoulders', 'Across the back, bone to bone'],
  ['arm', 'Arm', 'Shoulder bone to wrist bone'],
  ['inseam', 'Inside leg', 'Crotch to floor'],
];

/** One measurement: the line to follow with the tape, and where its number stands. */
interface Measurement {
  key: BodyKey;
  path: string;
  tag: [x: number, y: number];
}

export function drawBodyGuide(body: Body, active: BodyKey | null, department?: Department): string {
  const marks = findLandmarks(completeBody(body, department));
  const floor = SPACE_ABOVE + marks.height;
  const toScreen = (y: number) => format(floor - y);
  const side = marks.armAt(marks.armLength + 18, 4)[0] + 8;
  const measurements = [
    measureHeight(marks, side, toScreen),
    measureShoulders(marks, toScreen),
    measureRound('chest', marks.chest, marks.chestHalf, floor),
    measureRound('waist', marks.waist - 3, marks.torsoAt(marks.waist - 3), floor),
    measureRound('hip', marks.hip, marks.hipHalf, floor),
    measureArm(marks, toScreen),
    measureInseam(marks, toScreen),
  ];
  const skin = [drawWhole(outlineBody(marks)), drawHead(marks)]
    .map(path => `<path d="${path}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/>`)
    .join('');
  const lines = measurements.map(measurement => drawMeasurement(measurement, active, floor));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${format(-side - 8)} 0 ${format(side * 2 + 16)} ${format(floor + 5)}" role="img" aria-label="Where to measure"><ellipse cx="0" cy="${toScreen(0.4)}" rx="${format(marks.hipHalf * 1.9)}" ry="3" fill="#000" opacity=".12"/><g transform="translate(0 ${format(floor)}) scale(1 -1)">${skin}</g>${lines.join('')}</svg>`;
}

type ToScreen = (y: number) => string;

function measureHeight({ height }: Landmarks, side: number, toScreen: ToScreen): Measurement {
  const x = format(-side);
  const endX = format(-side - 3);
  const path = `M${x} ${toScreen(0)}V${toScreen(height)}M${endX} ${toScreen(0)}h6M${endX} ${toScreen(height)}h6`;
  return { key: 'height', path, tag: [-side, height * 0.55] };
}

function measureShoulders({ shoulderHalf, shoulder }: Landmarks, toScreen: ToScreen): Measurement {
  const start = `${format(-shoulderHalf + 0.6)} ${toScreen(shoulder + 0.4)}`;
  const firstHandle = `${format(-shoulderHalf * 0.4)} ${toScreen(shoulder + 5)}`;
  const lastHandle = `${format(shoulderHalf * 0.4)} ${toScreen(shoulder + 5)}`;
  const end = `${format(shoulderHalf - 0.6)} ${toScreen(shoulder + 0.4)}`;
  const path = `M${start}C${firstHandle} ${lastHandle} ${end}`;
  return { key: 'shoulder', path, tag: [shoulderHalf + 5, shoulder + 6] };
}

/** A tape round the body, sagging a little in front. */
function measureRound(key: BodyKey, y: number, half: number, floor: number): Measurement {
  const tapeY = format(floor - y);
  const sagY = format(floor - y + 3.4);
  const path = `M${format(-half)} ${tapeY}C${format(-half * 0.6)} ${sagY} ${format(half * 0.6)} ${sagY} ${format(half)} ${tapeY}`;
  return { key, path, tag: [half + 7, y] };
}

function measureArm(marks: Landmarks, toScreen: ToScreen): Measurement {
  const [topX, topY] = marks.armAt(0, marks.upperArm + 3.5);
  const [endX, endY] = marks.armAt(marks.armLength, marks.wrist + 4.5);
  return {
    key: 'arm',
    path: `M${format(-topX)} ${toScreen(topY)}L${format(-endX)} ${toScreen(endY)}`,
    tag: [-(topX + endX) / 2 - 1, (topY + endY) / 2],
  };
}

const measureInseam = ({ crotch }: Landmarks, toScreen: ToScreen): Measurement => ({
  key: 'inseam',
  path: `M0 ${toScreen(crotch)}V${toScreen(0)}M-3 ${toScreen(0)}h6`,
  tag: [0, crotch * 0.52],
});

function drawMeasurement({ key, path, tag }: Measurement, active: BodyKey | null, floor: number) {
  const isActive = active === key;
  const isPlain = !active;
  const number = BODY_PARTS.findIndex(([part]) => part === key) + 1;
  const [x, y] = tag;
  const line = `<path d="${path}" fill="none" stroke="#111" stroke-width="${isActive ? 1.5 : 0.7}" stroke-opacity="${isActive || isPlain ? 1 : 0.45}"/>`;
  const dot = `<circle cx="${format(x)}" cy="${format(floor - y)}" r="${isActive ? 5.2 : 4.3}" fill="${isActive || isPlain ? '#111' : '#8a8a8a'}"/>`;
  return `${line}${dot}<text x="${format(x)}" y="${format(floor - y + 1.9)}" font-size="5.6" font-weight="600" fill="#fff" text-anchor="middle" font-family="${FONT}">${number}</text>`;
}
