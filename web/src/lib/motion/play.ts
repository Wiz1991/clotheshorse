import { describeSpring, type Spring } from './spring.ts';

/** Somebody asked their device for less motion. Then things fade instead of moving. */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** For Safari before 17.2, which knows no list of points. */
const PLAIN_EASING = 'cubic-bezier(.32, .72, 0, 1)';
let knowsSprings: boolean | undefined;

function toTiming(spring: Spring, speed: number) {
  const { easing, duration } = describeSpring(spring, speed);
  knowsSprings ??= CSS.supports('transition-timing-function', 'linear(0, 1)');
  return { duration, easing: knowsSprings ? easing : PLAIN_EASING };
}

export interface PlayOptions {
  /** How fast it moves already, in whole ways per second. */
  speed?: number;
  /** On top of a movement that still runs, so that the two become one. */
  isAdded?: boolean;
  /** Stays as it ends, until it is taken away. */
  stays?: boolean;
}

export const play = (
  element: Element,
  keyframes: Keyframe[],
  spring: Spring,
  { speed = 0, isAdded, stays }: PlayOptions = {},
) =>
  element.animate(keyframes, {
    ...toTiming(spring, speed),
    composite: isAdded ? 'add' : 'replace',
    fill: stays ? 'forwards' : 'none',
  });
