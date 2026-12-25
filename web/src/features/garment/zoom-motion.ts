// The picture grows out of the page into full screen and goes back to where it stood. With another one it slides aside.
import { fadeAway } from '../../lib/motion/leave.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';

/** Between two pictures that slide, as a share of the screen. */
const GAP = 1.06;

/** Where the picture itself is seen. Its element can be larger, with room around it. */
function readPlace(picture: HTMLImageElement) {
  const { left, top, width, height } = picture.getBoundingClientRect();
  const style = getComputedStyle(picture);
  const room = Number.parseFloat(style.paddingLeft) || 0;
  const [boxWidth, boxHeight] = [width - 2 * room, height - 2 * room];
  const { naturalWidth = 1, naturalHeight = 1 } = picture;
  const choose = style.objectFit === 'cover' ? Math.max : Math.min;
  const scale = choose(boxWidth / naturalWidth, boxHeight / naturalHeight);
  return { x: left + width / 2, y: top + height / 2, width: naturalWidth * scale };
}

/** How the large picture has to stand to lie on the small one. */
function matchSource(picture: HTMLImageElement, source: HTMLImageElement) {
  const place = readPlace(source);
  const x = place.x - innerWidth / 2;
  const y = place.y - innerHeight / 2;
  return `translate(${x}px, ${y}px) scale(${place.width / picture.offsetWidth})`;
}

const canUse = (source: HTMLImageElement | null | undefined): source is HTMLImageElement =>
  !!source?.isConnected && source.naturalWidth > 0 && !isCalm();

/** There is one picture, and it is on its way. */
function hideWhile(source: HTMLImageElement, animation: Animation) {
  source.style.visibility = 'hidden';
  const show = () => source.style.removeProperty('visibility');
  animation.finished.then(show, show);
}

const CLEAR = { backgroundColor: 'transparent' };
/** The page goes dark around it. */
export const darken = (dialog: HTMLElement) => play(dialog, [CLEAR, {}], SPRINGS.move);

export function growFrom(picture: HTMLImageElement, source: HTMLImageElement | null | undefined) {
  if (canUse(source) && picture.offsetWidth) {
    const path = [{ transform: matchSource(picture, source) }, {}];
    hideWhile(source, play(picture, path, SPRINGS.page));
  } else {
    play(picture, [{ opacity: 0 }, {}], SPRINGS.move);
  }
}

/** For `useLeaving`. The dialog has been closed by then, so the page can be used at once. */
export function shrinkInto(dialog: HTMLElement, source: HTMLImageElement | null | undefined) {
  const picture = dialog.querySelector('img');
  dialog.setAttribute('open', '');
  dialog.style.zIndex = '70';
  if (!picture || !canUse(source) || !picture.offsetWidth) {
    return fadeAway(dialog, { opacity: '1' });
  }
  const { transform } = picture.style;
  const path = [{ transform }, { transform: matchSource(picture, source) }];
  hideWhile(source, play(picture, path, SPRINGS.page, { stays: true }));
  for (const button of dialog.querySelectorAll<HTMLElement>('button, p')) {
    button.style.visibility = 'hidden';
  }
  const { backgroundColor } = getComputedStyle(dialog);
  return play(dialog, [{ backgroundColor }, CLEAR], SPRINGS.page, {
    stays: true,
  });
}

/** The one that goes stays for the way out as a copy: React has only one place for a picture. */
export function slideAside(picture: HTMLImageElement, step: 1 | -1) {
  if (isCalm()) {
    return;
  }
  const { left, top, width, height } = picture.getBoundingClientRect();
  const copy = picture.cloneNode() as HTMLImageElement;
  copy.setAttribute('aria-hidden', 'true');
  copy.alt = '';
  Object.assign(copy.style, {
    position: 'fixed',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    maxWidth: 'none',
    maxHeight: 'none',
    transform: 'none',
  });
  picture.parentElement?.append(copy);
  const away = { transform: `translateX(${-step * innerWidth * GAP}px)` };
  const animation = play(copy, [{ transform: 'none' }, away], SPRINGS.page, { stays: true });
  animation.finished.then(
    () => copy.remove(),
    () => copy.remove(),
  );
}

/** `from`: how far the one before had been pulled. */
export function slideIn(picture: HTMLImageElement, step: 1 | -1, from: number) {
  const start = isCalm()
    ? { opacity: 0 }
    : { transform: `translateX(${step * innerWidth * GAP + from}px)` };
  play(picture, [start, {}], SPRINGS.page);
}
