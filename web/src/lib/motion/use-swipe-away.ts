// A sheet is pulled down and a message pushed up: it follows the finger, and where it is let go decides whether it leaves or springs back.
import { type RefObject, useEffect, useRef } from 'react';
import { isCalm, play } from './play.ts';
import { SPRINGS } from './spring.ts';
import { setLeavingSpeed } from './use-leaving.ts';

/** Let go here it would glide on for this long, as a list does when it is scrolled. In seconds. */
const GLIDE = 0.18;
/** It leaves when it would glide further than this share of its height. */
const FAR_ENOUGH = 0.5;
/** Only the last moment counts for how fast it was. In milliseconds. */
const LAST_MOMENT = 80;
/** Against its direction it gives a little, less and less. */
const GIVE = 0.12;
/** Whoever is asked may keep it open. */
const ANSWER_TIME = 150;

export interface SwipeAwayOptions {
  toward: 'up' | 'down';
  /** Asked when a finger comes down. */
  isOn: () => boolean;
  /** How much of the way is still left to go: 1 is in its place. */
  onMove?: (left: number) => void;
  onAway: () => void;
}

/** These need the finger themselves. */
const isTaken = (target: Element) => !!target.closest('input[type=range], [role=slider]');

/** Something between the finger and the box is scrolled, so pulling scrolls it back first. */
function isScrolled(target: Element, box: Element) {
  let element: Element | null = target;
  while (element) {
    if (element.scrollTop > 0) {
      return true;
    }
    element = element === box ? null : element.parentElement;
  }
  return false;
}

const readOffset = (element: Element) =>
  new DOMMatrixReadOnly(getComputedStyle(element).transform).m42;

interface Pull {
  x: number;
  y: number;
  /** Where the box was: somebody may catch it while it still comes in. */
  start: number;
  offset: number;
  isFollowing: boolean;
  trace: { at: number; y: number }[];
}

function measureSpeed(trace: Pull['trace']) {
  const last = trace.at(-1);
  const first = trace.find(({ at }) => last && last.at - at < LAST_MOMENT);
  return first && last && last.at > first.at
    ? ((last.y - first.y) / (last.at - first.at)) * 1000
    : 0;
}

function followFinger(box: HTMLElement, options: () => SwipeAwayOptions) {
  const sign = options().toward === 'down' ? 1 : -1;
  let pull: Pull | null = null;

  const moveTo = (offset: number) => {
    box.style.transform = `translateY(${offset}px)`;
    options().onMove?.(1 - Math.min(1, Math.max(0, (offset * sign) / box.offsetHeight)));
  };
  const springBack = (offset: number, speed: number) => {
    box.style.transform = '';
    options().onMove?.(1);
    if (offset && !isCalm()) {
      const from = [{ transform: `translateY(${offset}px)` }, { transform: 'none' }];
      play(box, from, SPRINGS.sheet, { speed: -speed / offset });
    }
  };

  const start = ({ touches, target }: TouchEvent) => {
    const isAlone = touches.length === 1;
    if (pull?.isFollowing) {
      return;
    }
    const isOurs = isAlone && options().isOn() && !isTaken(target as Element);
    if (!isOurs || isScrolled(target as Element, box)) {
      pull = null;
      return;
    }
    const [{ clientX: x, clientY: y }] = touches;
    pull = { x, y, start: 0, offset: 0, isFollowing: false, trace: [] };
  };
  const move = (event: TouchEvent) => {
    if (!pull) {
      return;
    }
    const [{ clientX, clientY }] = event.touches;
    const down = clientY - pull.y;
    if (!pull.isFollowing) {
      const isAway = down * sign > 0 && Math.abs(down) > Math.abs(clientX - pull.x);
      if (!isAway || !event.cancelable) {
        pull = null;
        return;
      }
      pull.isFollowing = true;
      pull.start = readOffset(box);
      // from here, not from where the finger came down: the box must not jump
      pull.y = clientY;
      box.style.animation = 'none';
      for (const animation of box.getAnimations()) {
        animation.cancel();
      }
    }
    event.preventDefault();
    const wanted = pull.start + clientY - pull.y;
    pull.offset = wanted * sign > 0 ? wanted : wanted * GIVE;
    pull.trace = [...pull.trace.slice(-8), { at: event.timeStamp, y: clientY }];
    moveTo(pull.offset);
  };
  const end = (event: TouchEvent) => {
    if (!pull?.isFollowing) {
      pull = null;
      return;
    }
    const { offset, trace } = pull;
    pull = null;
    const isHeld = event.timeStamp - (trace.at(-1)?.at ?? 0) > LAST_MOMENT;
    const speed = isHeld ? 0 : measureSpeed(trace);
    const glide = (offset + speed * GLIDE) * sign;
    if (event.type === 'touchcancel' || glide < box.offsetHeight * FAR_ENOUGH) {
      springBack(offset, speed);
      return;
    }
    setLeavingSpeed(box, speed);
    options().onAway();
    setTimeout(() => {
      if (box.isConnected && !('leaving' in box.dataset)) {
        springBack(offset, 0);
      }
    }, ANSWER_TIME);
  };

  box.addEventListener('touchstart', start, { passive: true });
  // not passive: the page must not scroll with it
  box.addEventListener('touchmove', move, { passive: false });
  box.addEventListener('touchend', end);
  box.addEventListener('touchcancel', end);
  return () => {
    box.removeEventListener('touchstart', start);
    box.removeEventListener('touchmove', move);
    box.removeEventListener('touchend', end);
    box.removeEventListener('touchcancel', end);
  };
}

export function useSwipeAway(box: RefObject<HTMLElement | null>, options: SwipeAwayOptions) {
  const current = useRef(options);
  current.current = options;
  useEffect(() => (box.current ? followFinger(box.current, () => current.current) : undefined), []);
}
