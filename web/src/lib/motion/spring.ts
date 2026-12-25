// Springs the way Apple describes them: by how long they seem to take and how much they overshoot. CSS and the browser's own animations take them as a list of points.
export interface Spring {
  /** How long it seems to take. It creeps on for a moment after that, which nobody waits for. */
  seconds: number;
  /** 0 stops without overshooting, .3 bounces for everyone to see. */
  bounce: number;
}

/** Everything that moves uses one of these. theme.css has the same ones for CSS. */
export const SPRINGS = {
  /** A mark that slides, a row that makes room, something small that comes or goes. */
  move: { seconds: 0.32, bounce: 0 },
  /** What answers to a finger and is let go: a switch, a tick. */
  snap: { seconds: 0.3, bounce: 0.2 },
  /** A whole page. */
  page: { seconds: 0.38, bounce: 0 },
  /** A sheet, and everything else that comes from an edge. */
  sheet: { seconds: 0.42, bounce: 0 },
} satisfies Record<string, Spring>;

/** Closer to its place than this, nobody sees it move. */
const SETTLED = 0.001;
const LONGEST = 3;
const STEP = 1 / 120;
const POINTS = 32;

/** Where the spring is after a time: 0 at the start, 1 in its place. `speed`: how fast it moves already, in whole ways per second. */
export function solveSpring({ seconds, bounce }: Spring, speed = 0): (time: number) => number {
  const frequency = (2 * Math.PI) / seconds;
  const damping = 1 - bounce;
  if (damping >= 1) {
    return time => 1 + ((speed - frequency) * time - 1) * Math.exp(-frequency * time);
  }
  const swing = frequency * Math.sqrt(1 - damping ** 2);
  const push = (speed - damping * frequency) / swing;
  return time =>
    1 +
    Math.exp(-damping * frequency * time) *
      (push * Math.sin(swing * time) - Math.cos(swing * time));
}

function findEnd(positionAt: (time: number) => number) {
  let end = LONGEST;
  while (end > STEP && Math.abs(positionAt(end - STEP) - 1) < SETTLED) {
    end -= STEP;
  }
  return end;
}

const round = (value: number) => Number(value.toFixed(4));

/** The same as an easing and a duration. */
export function describeSpring(spring: Spring, speed = 0): { easing: string; duration: number } {
  const positionAt = solveSpring(spring, speed);
  const end = findEnd(positionAt);
  const points = Array.from({ length: POINTS + 1 }, (_, index) =>
    round(positionAt((end * index) / POINTS)),
  );
  points[0] = 0;
  points[POINTS] = 1;
  return { easing: `linear(${points.join(', ')})`, duration: Math.round(end * 1000) };
}
