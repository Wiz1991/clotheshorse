// When a list changes, what stays slides to its new place, what is new fades in and what is gone fades out. Nothing waits for it: the list itself has changed at once.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { isCalm, play } from './play.ts';
import { SPRINGS } from './spring.ts';
import { canLeave, makeGhost, removeAfter } from './use-leaving.ts';

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Layout {
  width: number;
  places: Map<HTMLElement, Place>;
}

/** More than this at once is no longer a movement that can be followed. */
const MOST_MOVES = 24;
const BEFORE_A_CHANGE = ['pointerdown', 'click', 'keydown'];

/** From the corner of the list. Movements that still run do not count. */
function readLayout(list: HTMLElement): Layout {
  const places = new Map<HTMLElement, Place>();
  for (const child of list.children) {
    if (child instanceof HTMLElement && !('leaving' in child.dataset)) {
      const isInList = child.offsetParent === list;
      places.set(child, {
        x: child.offsetLeft - (isInList ? 0 : list.offsetLeft),
        y: child.offsetTop - (isInList ? 0 : list.offsetTop),
        width: child.offsetWidth,
        height: child.offsetHeight,
      });
    }
  }
  return { width: list.offsetWidth, places };
}

/** Rows that only grow or shrink move the others by themselves. */
function isSameList(before: Layout, now: Layout) {
  const old = [...before.places.keys()];
  const children = [...now.places.keys()];
  return old.length === children.length && old.every((child, index) => child === children[index]);
}

const isSamePlace = (one: Place, other: Place) =>
  Math.abs(one.x - other.x) < 2 && Math.abs(one.y - other.y) < 2;

function fadeOut(list: HTMLElement, child: HTMLElement, { x, y, width, height }: Place) {
  makeGhost(child);
  if (getComputedStyle(list).position === 'static') {
    list.style.position = 'relative';
  }
  Object.assign(child.style, {
    position: 'absolute',
    margin: '0',
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: 'none',
  });
  // first, so that the lines between the others stay as they are
  list.prepend(child);
  removeAfter(child, play(child, [{ opacity: 1 }, { opacity: 0 }], SPRINGS.move, { stays: true }));
}

function showChange(list: HTMLElement, before: Layout, now: Layout) {
  const { top } = list.getBoundingClientRect();
  const isSeen = ({ y, height }: Place) => top + y < innerHeight && top + y + height > 0;
  const gone = [...before.places].filter(
    ([child, place]) => !now.places.has(child) && !child.isConnected && isSeen(place),
  );
  const moved = [...now.places].flatMap(([child, place]) => {
    const old = before.places.get(child);
    const hasMoved = old && !isSamePlace(old, place) && (isSeen(old) || isSeen(place));
    return hasMoved ? [{ child, x: old.x - place.x, y: old.y - place.y }] : [];
  });
  for (const [child, place] of now.places) {
    // one that takes the place of another is there at once, under the one that fades
    const isSwap = gone.some(([, old]) => isSamePlace(old, place));
    if (!before.places.has(child) && !isSwap && isSeen(place)) {
      play(child, [{ opacity: 0 }, {}], SPRINGS.move);
    }
  }
  for (const [child, place] of gone.slice(0, MOST_MOVES)) {
    fadeOut(list, child, place);
  }
  if (isCalm() || moved.length > MOST_MOVES) {
    return;
  }
  for (const { child, x, y } of moved) {
    const path = [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }];
    play(child, path, SPRINGS.move, { isAdded: true });
  }
}

/** For the element around a list. Give its children keys. */
export function useMoves<Box extends HTMLElement>() {
  const box = useRef<Box>(null);
  const last = useRef<{ list: Box; layout: Layout } | null>(null);
  // after every change of the component that draws the list
  useLayoutEffect(() => {
    const list = box.current;
    const before = last.current;
    if (!list) {
      last.current = null;
      return;
    }
    const layout = readLayout(list);
    last.current = { list, layout };
    // a phone that is turned lays everything out anew: that is no change of the list
    const isTurned = before?.layout.width !== layout.width;
    if (before?.list === list && !isTurned && !isSameList(before.layout, layout) && canLeave()) {
      showChange(list, before.layout, layout);
    }
  });
  // pictures that load and rows that open move the others without a change of the list, so look again before whatever somebody does next. No ResizeObserver: a long list draws its cards only near the screen, which Safari reports as an endless loop
  useEffect(() => {
    const look = () => {
      const list = box.current;
      if (list) {
        last.current = { list, layout: readLayout(list) };
      }
    };
    for (const name of BEFORE_A_CHANGE) {
      addEventListener(name, look, { capture: true, passive: true });
    }
    return () => {
      for (const name of BEFORE_A_CHANGE) {
        removeEventListener(name, look, { capture: true });
      }
    };
  }, []);
  return box;
}
