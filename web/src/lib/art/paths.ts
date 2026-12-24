// Paths as text: absolute M L C Q S Z only, always "x y" pairs, so they can be mirrored and moved without parsing them.
export const WIDTH = 400;
export const HEIGHT = 480;

export const round = (value: number) => Math.round(value * 10) / 10;
export const format = (value: number) => String(round(value));

export const repeat = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => draw(index)).join('');

/** Puts every point of a path somewhere else. */
export const mapPoints = (path: string, move: (x: string, y: string) => string) =>
  path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => move(x, y));

/** The other half of a garment. */
export const mirrorPath = (path: string) => mapPoints(path, (x, y) => `${round(WIDTH - +x)} ${y}`);
export const drawTwice = (path: string) => path + mirrorPath(path);

export const movePath = (path: string, right: number, down: number) =>
  mapPoints(path, (x, y) => `${round(+x + right)} ${round(+y + down)}`);

interface Segment {
  command: string;
  points: [x: number, y: number][];
}

const parsePath = (path: string): Segment[] =>
  [...path.matchAll(/([MLCQ])([^MLCQ]*)/g)].map(([, command, rest]) => {
    const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    const points = numbers.flatMap((x, index): Segment['points'] =>
      index % 2 ? [] : [[x, numbers[index + 1]]],
    );
    return { command, points };
  });

/** Left half, centre top to centre bottom, becomes the whole closed outline. */
export function closeHalf(left: string): string {
  const segments = parsePath(left);
  let path = left;
  // back up the other side: each curve runs from its end to where the one before it ended
  for (let index = segments.length - 1; index > 0; index--) {
    const { command, points } = segments[index];
    const start = segments[index - 1].points.at(-1)!;
    const reversed = [...points.slice(0, -1).reverse(), start];
    path += command + reversed.map(([x, y]) => `${round(WIDTH - x)} ${y}`).join(' ');
  }
  return `${path}Z`;
}
