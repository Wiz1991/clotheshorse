// The movement from one page to the next. The browser makes a picture of the old page and moves it away over the new one, which can be used at once.
import { flushSync } from 'react-dom';
import { isMovedByBrowser } from '../lib/motion/browser-swipe.ts';
import { withoutMotion } from '../lib/motion/keep-for-exit.ts';
import { isCalm } from '../lib/motion/play.ts';
import { findPicture, namePicture } from '../lib/motion/shared-picture.ts';
import { readRoute } from '../lib/route.ts';
import { chooseTurn, type TurnKind } from './choose-turn.ts';
import { SCREENS } from './screens.ts';

/** As `lg` of Tailwind. */
const WIDE = '(min-width: 1024px)';
/** A page that takes longer to load comes without a movement. In milliseconds. */
const PATIENCE = 250;
const LONGEST_TRAIL = 50;

let running: ViewTransition | null = null;
/** The addresses on the way here. */
let trail: string[] = [location.hash.slice(1)];

function noteAddress(address: string) {
  const isBack = trail.at(-2) === address;
  trail = isBack ? trail.slice(0, -1) : [...trail, address].slice(-LONGEST_TRAIL);
}

/** The sheet that is open goes down while the page changes behind it. */
function nameSheet() {
  const sheet = [...document.querySelectorAll<HTMLElement>('[data-slot=sheet]')].at(-1);
  const veil = [...document.querySelectorAll<HTMLElement>('[data-slot=veil]')].at(-1);
  sheet?.style.setProperty('view-transition-name', 'sheet');
  veil?.style.setProperty('view-transition-name', 'veil');
  return !!sheet;
}

/** The picture of a garment that is on both pages. */
const getGarment = (from: string, to: string) => {
  const garments = [to, from].map(readRoute).filter(({ name }) => name === 'item');
  return garments.length === 1 ? garments[0].id : undefined;
};

function move(kind: TurnKind, garment: string | undefined, show: () => void) {
  const root = document.documentElement;
  const hasSheet = nameSheet();
  const picture = garment && !isCalm() ? findPicture(garment) : undefined;
  const forgetOld = picture && namePicture(picture);
  let forgetNew: (() => void) | undefined;
  // a sheet that goes down and a page that comes from the side would be two movements at once
  root.dataset.turn = isCalm() || hasSheet || picture ? 'fade' : kind;

  const transition = document.startViewTransition(() => {
    withoutMotion(() => flushSync(show));
    forgetOld?.();
    const target = picture && garment && findPicture(garment);
    forgetNew = target ? namePicture(target) : undefined;
  });
  running = transition;
  // refused when it is cut short: the page has changed all the same
  transition.ready.catch(() => {});
  const tidyUp = () => {
    forgetNew?.();
    if (running === transition) {
      running = null;
      delete root.dataset.turn;
    }
  };
  transition.finished.then(tidyUp, tidyUp);
}

const waitFor = (loading: Promise<unknown>) =>
  Promise.race([loading.catch(() => {}), new Promise(resolve => setTimeout(resolve, PATIENCE))]);

function turnNow(from: string, to: string, show: () => void) {
  const before = trail.at(-2);
  noteAddress(to);
  const wasMoved = isMovedByBrowser();
  // whoever goes on before it has ended does not wait for it
  running?.skipTransition();
  const kind = chooseTurn({ from, to, before, isWide: matchMedia(WIDE).matches });
  const canMove = 'startViewTransition' in document && !document.hidden && !wasMoved;
  if (kind && canMove) {
    move(kind, getGarment(from, to), show);
  } else if (wasMoved) {
    withoutMotion(() => flushSync(show));
  } else {
    show();
  }
}

let latest = 0;

/** For `turnPagesWith` in lib/route.ts. */
export function turnPage(from: string, to: string, show: () => void) {
  latest += 1;
  const own = latest;
  const { name } = readRoute(to);
  const screen = Object.hasOwn(SCREENS, name) ? SCREENS[name] : SCREENS.today;
  if (screen.isLoaded()) {
    turnNow(from, to, show);
    return;
  }
  waitFor(screen.load()).then(() => {
    if (own === latest) {
      turnNow(from, to, show);
    }
  });
}
