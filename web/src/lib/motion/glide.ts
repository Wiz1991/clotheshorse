// Something has a new place already and is only seen on its way there. Nothing else on the page is measured or laid out again while it moves, so the movement can neither shake nor push anything.
import { describeSpring, SPRINGS, solveSpring } from './spring.ts';

/** In pixels, away from its place. */
export interface Offset {
  x: number;
  y: number;
}
interface Glide {
  animation: Animation;
  /** In seconds since it began. */
  offsetAt: (time: number) => Offset;
}

export const NOWHERE: Offset = { x: 0, y: 0 };
const POINTS = 32;
const positionAt = solveSpring(SPRINGS.move);
const { duration: DURATION } = describeSpring(SPRINGS.move);

const gliding = new Map<Element, Glide>();

export const add = (one: Offset, other: Offset) => ({ x: one.x + other.x, y: one.y + other.y });
export const subtract = (one: Offset, other: Offset) => ({
  x: one.x - other.x,
  y: one.y - other.y,
});
export const isFar = ({ x, y }: Offset) => Math.abs(x) >= 0.5 || Math.abs(y) >= 0.5;

const countSeconds = ({ animation }: Glide) => Number(animation.currentTime ?? 0) / 1000;

/** How far it is seen from its place right now, by itself and by what it stands in. */
export function getOffset(element: Element): Offset {
  let offset = NOWHERE;
  for (const [box, glide] of gliding) {
    if (box.contains(element)) {
      offset = add(offset, glide.offsetAt(countSeconds(glide)));
    }
  }
  return offset;
}

function start(element: HTMLElement, offsetAt: Glide['offsetAt'], onEnd?: () => void) {
  const path = Array.from({ length: POINTS + 1 }, (_, index) => {
    const isEnd = index === POINTS;
    const { x, y } = isEnd ? NOWHERE : offsetAt((DURATION * index) / POINTS / 1000);
    return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` };
  });
  // a list of places and no easing: the browser can move it without asking the page
  const animation = element.animate(path, { duration: DURATION, easing: 'linear' });
  const glide = { animation, offsetAt };
  gliding.set(element, glide);
  const end = () => {
    if (gliding.get(element) === glide) {
      gliding.delete(element);
      onEnd?.();
    }
  };
  // one that is cut short has been replaced, and the next one ends it
  animation.finished.then(end, () => {});
}

/** Shows it `by` that far from its place and lets it slide there. One that still slides goes on from where it is seen, as fast as it was. */
export function glide(element: HTMLElement, by: Offset, onEnd?: () => void) {
  const before = gliding.get(element);
  const passed = before ? countSeconds(before) : 0;
  before?.animation.cancel();
  const offsetAt = (time: number) => {
    const rest = 1 - positionAt(time);
    const own = { x: by.x * rest, y: by.y * rest };
    return before ? add(own, before.offsetAt(passed + time)) : own;
  };
  start(element, offsetAt, onEnd);
}

/** Goes on the way the other one moves right now. */
export function glideLike(element: HTMLElement, other: HTMLElement) {
  const model = gliding.get(other);
  if (model) {
    const passed = countSeconds(model);
    start(element, time => model.offsetAt(passed + time));
  }
}

/** It is in its place at once. */
export function stopGlide(element: Element) {
  gliding.get(element)?.animation.cancel();
  gliding.delete(element);
}
