// The one place where a change of the page turns into movement. React changes everything at once: what is where, how high it is and how far the page is scrolled. Right before that this notes where everything stood, right after it looks again, and lets what has moved slide from the old place on the screen to the new one, all together. So it does not matter how many things have changed, or why.
import {
  add,
  getOffset,
  glide,
  isFar,
  NOWHERE,
  type Offset,
  stopGlide,
  subtract,
} from './glide.ts';
import { isCalm } from './play.ts';
import { canLeave } from './use-leaving.ts';

/** On the screen, without the movements that still run. */
export interface Place extends Offset {
  width: number;
  height: number;
}

/** What a box that changes is told, once everything has its new place. */
export interface Change {
  /** Where something stood before. Nothing for what is new. */
  before: (element: Element) => Place | undefined;
  /** How far something that is put back in the box has to come so that it moves as the box does. */
  way: Offset;
}
export interface Changing {
  /** Its children move one by one. Otherwise it moves as a whole. */
  isList?: boolean;
  /** Looks at the new places before anything is written. True when the children go along with the box and not each its own way. */
  prepare?: (change: Omit<Change, 'way'>) => boolean;
  /** Puts back what is gone, and so on. */
  show?: (change: Change) => void;
}

interface Noted extends Changing {
  box: HTMLElement;
}

/** They keep their own place on the screen, so whatever holds one moves in parts. */
const STAYS_IN_SIGHT = '.sticky, .fixed';
/** A window that is pulled wider lays everything out anew, which is no change of the page. In milliseconds. */
const AFTER_RESIZE = 300;

const changing = new Map<HTMLElement, Noted>();
const places = new Map<Element, Place>();
/** What the boxes stand in. */
const path = new Set<Element>();
let isHeld = false;
let width = 0;
let resizedAt = Number.NEGATIVE_INFINITY;

/** For a change that is shown in another way. */
export function withoutGliding(change: () => void) {
  isHeld = true;
  try {
    change();
  } finally {
    isHeld = false;
  }
}

/** Called once at the start. */
export function watchWidth() {
  width = innerWidth;
  addEventListener(
    'resize',
    () => {
      // the bar of a phone's browser changes only the height
      if (innerWidth !== width) {
        width = innerWidth;
        resizedAt = performance.now();
      }
    },
    { capture: true },
  );
}

export function measure(element: Element): Place {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { ...subtract({ x, y }, getOffset(element)), width, height };
}

function note(element: Element) {
  if (!places.has(element)) {
    places.set(element, measure(element));
  }
}

function noteParts(element: Element) {
  note(element);
  if (element.querySelector(STAYS_IN_SIGHT)) {
    path.add(element);
    for (const child of element.children) {
      noteParts(child);
    }
  }
}

const isDialog = (element: Element) => element.matches('[data-slot=dialog-content]');

/** Everything that could be pushed by a change in this box. */
function noteAround(box: HTMLElement) {
  let inner: Element = box;
  while (inner !== document.body && !isDialog(inner) && inner.parentElement) {
    const outer: Element = inner.parentElement;
    if (path.has(outer)) {
      return;
    }
    path.add(outer);
    note(outer);
    for (const child of outer.children) {
      if (child === inner) {
        note(child);
      } else {
        noteParts(child);
      }
    }
    inner = outer;
  }
}

/** From `getSnapshotBeforeUpdate`: React has not touched the page yet. */
export function noteBeforeChange(box: HTMLElement, wishes: Changing) {
  if (isHeld || !canLeave() || performance.now() - resizedAt < AFTER_RESIZE) {
    return;
  }
  if (!changing.size) {
    // everything has its new place by then, also how far it is scrolled, and nothing has been drawn yet
    queueMicrotask(showChange);
  }
  if (changing.has(box)) {
    return;
  }
  changing.set(box, { ...wishes, box });
  noteAround(box);
  if (wishes.isList) {
    [...box.children].forEach(note);
  }
}

/** On its way it can be as high as it was or as it will be. */
const isInSight = (from: Place, to: Place) => {
  const height = Math.max(from.height, to.height);
  return Math.max(from.y, to.y) + height > 0 && Math.min(from.y, to.y) < innerHeight;
};

/** What moves as a whole, and how far each comes. */
function findBlocks(boxes: Noted[], outer: Set<Element>, before: Map<Element, Place>) {
  const blocks = new Map<Element, Offset>();
  const getWay = (element: Element): Offset => {
    const from = before.get(element);
    return from ? subtract(from, measure(element)) : NOWHERE;
  };
  for (const element of before.keys()) {
    const isBeside = !outer.has(element) && outer.has(element.parentElement!);
    // a dialog has its new place at once, and what is in it moves inside it
    if (element.isConnected && (isBeside || isDialog(element))) {
      blocks.set(element, getWay(element));
    }
  }
  for (const { box, isList, prepare } of boxes) {
    const boxWay = getWay(box);
    if (!isList) {
      blocks.set(box, boxWay);
      continue;
    }
    blocks.delete(box);
    const goesAlong = prepare?.({ before: element => before.get(element) });
    for (const child of box.children) {
      const isKept = before.has(child) && !goesAlong;
      blocks.set(child, isKept ? getWay(child) : boxWay);
      if (goesAlong) {
        stopGlide(child);
      }
    }
  }
  /** What it stands in brings it a part of the way. */
  const getOwnWay = (element: Element, way = getWay(element)) => {
    let box = element.parentElement;
    while (box && !blocks.has(box)) {
      box = box.parentElement;
    }
    return box ? subtract(way, blocks.get(box)!) : way;
  };
  return { blocks, getOwnWay };
}

function showChange() {
  const boxes = [...changing.values()].filter(({ box }) => box.isConnected);
  const before = new Map(places);
  const outer = new Set(path);
  changing.clear();
  places.clear();
  path.clear();
  if (!canLeave()) {
    return;
  }
  const { blocks, getOwnWay } = findBlocks(boxes, outer, before);
  const moves = [...blocks].flatMap(([element, way]) => {
    const own = getOwnWay(element, way);
    if (!isFar(own) || !(element instanceof HTMLElement) || isDialog(element)) {
      return [];
    }
    const to = measure(element);
    const from = { ...(before.get(element) ?? to), ...add(to, way) };
    return isInSight(from, to) ? [{ element, own }] : [];
  });
  const ways = boxes.map(({ box }) => (isCalm() ? NOWHERE : getOwnWay(box)));

  // everything has been read, so from here on it can be written
  boxes.forEach(({ show }, index) => {
    show?.({ before: element => before.get(element), way: ways[index] });
  });
  if (!isCalm()) {
    for (const { element, own } of moves) {
      glide(element, own);
    }
  }
}
