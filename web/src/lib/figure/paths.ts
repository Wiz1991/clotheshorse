// Drawing in centimetres, with y going up from the floor; one group flips everything for the screen.
/** A point marked 1 is a sharp corner, any other is rounded. */
export type Point = [x: number, y: number, corner?: 0 | 1];

export const format = (value: number) => String(Math.round(value * 100) / 100);
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

/** Only a checked #rrggbb gets into the markup. */
export const cleanHex = (colour: string | undefined, fallback = '#8a8d94') =>
  /^#[0-9a-f]{6}$/i.test(colour ?? '') ? colour! : fallback;

/** How far the handles of a curve reach, as a share of the distance between its two points. */
const HANDLE = 0.36;

/** A soft line through points. */
export function drawPath(points: Point[], isClosed = true): string {
  const count = points.length;
  const pointAt = (index: number) =>
    points[isClosed ? (index + count) % count : clamp(index, 0, count - 1)];
  const directionAt = (index: number): [number, number] => {
    const before = pointAt(index - 1);
    const after = pointAt(index + 1);
    const distance = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const isCorner = pointAt(index)[2];
    return isCorner
      ? [0, 0]
      : [(after[0] - before[0]) / distance, (after[1] - before[1]) / distance];
  };

  let path = `M${format(points[0][0])} ${format(points[0][1])}`;
  for (let index = 0; index < (isClosed ? count : count - 1); index++) {
    const from = pointAt(index);
    const to = pointAt(index + 1);
    const end = `${format(to[0])} ${format(to[1])}`;
    if (from[2] && to[2]) {
      path += `L${end}`;
      continue;
    }
    const reach = Math.hypot(to[0] - from[0], to[1] - from[1]) * HANDLE;
    const leaving = directionAt(index);
    const arriving = directionAt(index + 1);
    const firstHandle = `${format(from[0] + leaving[0] * reach)} ${format(from[1] + leaving[1] * reach)}`;
    const lastHandle = `${format(to[0] - arriving[0] * reach)} ${format(to[1] - arriving[1] * reach)}`;
    path += `C${firstHandle} ${lastHandle} ${end}`;
  }
  return path + (isClosed ? 'Z' : '');
}

export const mirror = (points: Point[]): Point[] => points.map(([x, y, corner]) => [-x, y, corner]);

/** Closes a right half, from centre top to centre bottom, into a whole shape. */
export function drawWhole(half: Point[]): string {
  const otherHalf = mirror(half)
    .reverse()
    .filter(([x]) => x !== 0);
  return drawPath([...half, ...otherHalf]);
}

/** The markup as it is and mirrored about the middle of the body. */
export const drawBothSides = (markup: string) =>
  `${markup}<g transform="scale(-1 1)">${markup}</g>`;

export function drawLine(
  points: Point[],
  width = 0.35,
  opacity = 0.4,
  colour = '#000',
  dashes = '',
): string {
  const dashArray = dashes && ` stroke-dasharray="${dashes}"`;
  return `<path d="${drawPath(points, false)}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round"${dashArray}/>`;
}

/** A sewn-on piece: pocket, collar, cuff. */
export const drawPatch = (points: Point[], fill: string, opacity = 0.3) =>
  `<path d="${drawPath(points)}" fill="${fill}" stroke="#000" stroke-opacity="${opacity}" stroke-width=".3"/>`;

export const drawButton = (x: number, y: number, radius: number, fill: string) =>
  `<circle cx="${format(x)}" cy="${format(y)}" r="${radius}" fill="${fill}" stroke="#000" stroke-opacity=".4" stroke-width=".2"/>`;

/** The hem and other machine stitching. */
export const STITCHES = '1 .7';
/** Stands for the ribbed pattern, whose real id is filled in when the figure is put together. */
export const RIB_PLACEHOLDER = '#RIB';
export const RIB_FILL = `url(${RIB_PLACEHOLDER})`;
