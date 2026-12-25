// The one place where a change of the page turns into movement. React changes everything at once: what is where, how high it is and how far the page is scrolled. Right before that this notes where everything stood, right after it looks again, and lets what has moved slide from the old place on the screen to the new one. Each movement is added to those that still run, so a press half way is fine.
import { Component, type ComponentPropsWithoutRef, createRef, type ReactNode } from 'react';
import { canMove, makeGhost } from './keep-for-exit.ts';
import { fadeIn, isCalm, spring } from './play.ts';

interface Noted {
  rect: DOMRect;
  /** What changes is in it, so it moves in parts. */
  isPath?: boolean;
}
type Kind = 'list' | 'reveal' | 'passing';
interface Changing {
  kind: Kind;
  isText?: boolean;
  old: HTMLElement[];
}

/** They keep their own place on the screen, so whatever holds one moves in parts. */
const STAYS_IN_SIGHT = '.sticky, .fixed';
/** More than this at once, and nobody can tell where each one goes. */
const FEW = 2;
const FEW_ROWS = 8;
/** How far one of a row goes to the side. */
const TO_SIDE = 25;
/** As quick as one page fades into the next. In milliseconds. */
const FADE = 200;
/** A window that is pulled wider lays everything out anew, which is no change of the page. In milliseconds. */
const AFTER_RESIZE = 300;

const places = new Map<Element, Noted>();
const changing = new Map<HTMLElement, Changing>();

let width = innerWidth;
let resizedAt = Number.NEGATIVE_INFINITY;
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

const isSheet = (element: Element) => element.matches('[data-slot=sheet]');
const childrenOf = (box: Element) =>
  ([...box.children] as HTMLElement[]).filter(child => !('leaving' in child.dataset));

function note(element: Element, isPath = false) {
  const rect = places.get(element)?.rect ?? element.getBoundingClientRect();
  places.set(element, { rect, isPath: isPath || places.get(element)?.isPath });
}
function noteParts(element: Element) {
  const hasFixedPart = !!element.querySelector(STAYS_IN_SIGHT);
  note(element, hasFixedPart);
  if (hasFixedPart) {
    [...element.children].forEach(noteParts);
  }
}

/** Notes everything that a change in this box could push. React has not touched the page yet. */
function noteBeforeChange(box: HTMLElement, kind: Kind, isText?: boolean) {
  if (!canMove() || performance.now() - resizedAt < AFTER_RESIZE) {
    return;
  }
  if (!changing.size) {
    // everything has its new place by then, also how far it is scrolled, and nothing has been drawn yet
    queueMicrotask(showChange);
  }
  const old = childrenOf(box);
  changing.set(box, { kind, isText, old });
  note(box);
  old.forEach(child => {
    note(child);
  });
  for (let inner: Element = box; inner !== document.body && !isSheet(inner); ) {
    const outer = inner.parentElement;
    if (!outer || places.get(outer)?.isPath) {
      break;
    }
    note(outer, true);
    for (const child of outer.children) {
      if (child !== inner) {
        noteParts(child);
      }
    }
    inner = outer;
  }
}

/** Is it another list, and not the same one with a few changes? Then nothing can be followed on its way. */
function isOtherList(old: HTMLElement[], now: HTMLElement[]) {
  const kept = old.filter(child => child.isConnected);
  const isSameOrder = now.filter(child => old.includes(child)).every((c, i) => c === kept[i]);
  const sides = new Set(now.map(child => Math.round(child.offsetLeft)));
  if (sides.size < 2) {
    // one below the other: up and down is easy to follow
    return !isSameOrder && now.length > FEW_ROWS;
  }
  const [gone, come] = [old.length - kept.length, now.length - kept.length];
  return !isSameOrder || gone > FEW || come > FEW || (gone > 0 && come > 0);
}

/** What React has taken out stands there again for the moment it needs to fade, where it was seen. */
function putBack(box: HTMLElement, element: HTMLElement, from: DOMRect, corner: DOMRect) {
  for (const animation of element.getAnimations()) {
    animation.cancel();
  }
  makeGhost(element);
  if (getComputedStyle(box).position === 'static') {
    box.style.position = 'relative';
  }
  Object.assign(element.style, {
    position: 'absolute',
    margin: '0',
    left: `${from.x - corner.x - box.clientLeft}px`,
    top: `${from.y - corner.y - box.clientTop}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    contentVisibility: 'visible',
    zIndex: '1',
  });
  // first, so that the lines between the others stay as they are
  box.prepend(element);
  const remove = () => element.remove();
  element
    .animate({ opacity: [1, 0] }, { duration: FADE, fill: 'forwards' })
    .finished.then(remove, remove);
}

const slide = (element: Element, x: number, y: number) =>
  element.animate(
    { transform: [`translate(${x}px, ${y}px)`, 'translate(0, 0)'] },
    { ...spring('move'), composite: 'add' },
  );

function showChange() {
  const before = new Map(places);
  const boxes = [...changing].filter(([box]) => box.isConnected);
  places.clear();
  changing.clear();
  if (!canMove()) {
    return;
  }
  const after = new Map(
    [...before.keys()].filter(e => e.isConnected).map(e => [e, e.getBoundingClientRect()] as const),
  );
  const isInSight = (element: Element) =>
    [before.get(element)?.rect, after.get(element)].some(
      rect => rect && rect.bottom > 0 && rect.top < innerHeight,
    );
  const changes = boxes.map(([box, { old, ...change }]) => {
    const now = childrenOf(box);
    return {
      ...change,
      box,
      now,
      come: now.filter(child => !old.includes(child)),
      gone: old.filter(child => !child.isConnected && isInSight(child)),
      isOther: change.kind === 'list' && isOtherList(old, now),
    };
  });
  const others = new Set<Element>(changes.flatMap(({ isOther, now }) => (isOther ? now : [])));

  /** How far something stands from where it was. What it is in brings it a part of the way. */
  const getWay = (element: Element) => {
    const [from, to] = [before.get(element)!.rect, after.get(element)!];
    return { x: from.x - to.x, y: from.y - to.y };
  };
  const moves = [...after.keys()].flatMap(element => {
    if (before.get(element)!.isPath || isSheet(element) || others.has(element)) {
      return [];
    }
    let outer = element.parentElement;
    while (outer && !(after.has(outer) && (isSheet(outer) || !before.get(outer)!.isPath))) {
      outer = outer.parentElement;
    }
    const [own, brought] = [getWay(element), outer ? getWay(outer) : { x: 0, y: 0 }];
    const [x, y] = [own.x - brought.x, own.y - brought.y];
    return Math.hypot(x, y) >= 0.5 && isInSight(element) ? [{ element, x, y }] : [];
  });

  // everything has been read, so from here on it can be written
  for (const { box, kind, isText, now, come, gone, isOther } of changes) {
    const [from, to] = [before.get(box)!.rect, after.get(box)!];
    for (const child of gone) {
      putBack(box, child, before.get(child)!.rect, from);
    }
    if (kind === 'passing' && gone[0] && come[0]) {
      const isForward = Number(come[0].dataset.position) > Number(gone[0].dataset.position);
      const side = isCalm() ? 0 : TO_SIDE * (isForward ? 1 : -1);
      gone[0].animate({ transform: ['none', `translateX(${-side}%)`] }, spring('page'));
      come[0].animate(
        { opacity: [0, 1], transform: [`translateX(${side}%)`, 'none'] },
        spring('page'),
      );
      continue;
    }
    // pictures that take the place of others are there at once, or the page would flicker
    if (kind === 'list' || isText || !gone.length) {
      (isOther ? now : come).forEach(child => fadeIn(child));
    }
    if (kind === 'reveal' && from.height !== to.height && !isCalm()) {
      // its lower edge goes with what is below, and nothing is seen under it
      const cut = (below: number) => `inset(-9999px -100vmax ${below}px)`;
      box.animate({ clipPath: [cut(to.height - from.height), cut(0)] }, spring('move'));
    }
  }
  if (!isCalm()) {
    for (const { element, x, y } of moves) {
      slide(element, x, y);
    }
  }
}

type MovingProps = ComponentPropsWithoutRef<'div'> & {
  as?: 'div' | 'ul';
  kind?: Kind;
  isText?: boolean;
};

/** A class, because only that is asked right before React touches the page. */
class Moving extends Component<MovingProps> {
  box = createRef<HTMLDivElement>();
  getSnapshotBeforeUpdate() {
    noteBeforeChange(this.box.current!, this.props.kind ?? 'list', this.props.isText);
    return null;
  }
  // React wants one with the other
  componentDidUpdate() {}
  render() {
    const { as: Box = 'div', kind, isText, ...props } = this.props;
    return <Box {...(props as object)} ref={this.box as never} />;
  }
}

/** A list whose rows make room for a new one and close up when one goes. Give the rows keys. */
export const MovingList = (props: ComponentPropsWithoutRef<'ul'>) => (
  <Moving as="ul" {...(props as ComponentPropsWithoutRef<'div'>)} />
);
/** The same for a grid that is no list. */
export const MovingGrid = (props: ComponentPropsWithoutRef<'div'>) => <Moving {...props} />;

interface RevealProps {
  /** Nothing while it is closed. */
  children: ReactNode;
  className?: string;
  /** When other words take their place, both fade. */
  isText?: boolean;
}

/** Makes room for what opens in the middle of a page, and takes it back when that closes. The room is there at once; what is below slides away from it and uncovers it. */
export const Reveal = (props: RevealProps) => <Moving kind="reveal" {...props} />;

/** For what is one of a row, such as a week: with another `position` it comes from the side the new one lies on, and the old one goes to the other. */
export const Passing = ({ position, children }: { position: number; children: ReactNode }) => (
  <Moving kind="passing">
    <div key={position} data-position={position}>
      {children}
    </div>
  </Moving>
);
