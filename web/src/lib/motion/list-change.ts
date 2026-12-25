// What a list does when it changes. A few that come, go or change places can be followed: they slide, fade in and fade out. Another filter or another order is no movement but another list, so there the old one fades away over the new one, where it stands.
import { add, getOffset, glide, isFar, type Offset, subtract } from './glide.ts';
import { type Changing, measure, type Place } from './page-change.ts';
import { play } from './play.ts';
import { fadeOut, putBack } from './put-back.ts';
import { SPRINGS } from './spring.ts';

/** More than this at once, and nobody can tell where each one goes. */
const FEW = 2;
const FEW_ROWS = 8;

const isInWindow = ({ y, height }: Place) => y < innerHeight && y + height > 0;
const listChildren = (box: HTMLElement) =>
  ([...box.children] as HTMLElement[]).filter(child => !('leaving' in child.dataset));

/** A picture of something that takes another place. Its own pictures have been loaded, so they are there at once. */
function copy(element: HTMLElement) {
  const double = element.cloneNode(true) as HTMLElement;
  for (const named of double.querySelectorAll('[id]')) {
    named.removeAttribute('id');
  }
  for (const picture of double.querySelectorAll('img')) {
    picture.loading = 'eager';
    picture.decoding = 'sync';
  }
  return double;
}

interface Child {
  element: HTMLElement;
  from?: Place;
  to?: Place;
}

/** Is it another list, and not the same one with a few changes? */
function isOtherList(children: Child[], isSameOrder: boolean) {
  const seen = children.filter(({ from, to }) =>
    [from, to].some(place => place && isInWindow(place)),
  );
  const sides = children.flatMap(({ from, to }) => [from, to].flatMap(place => place?.x ?? []));
  if (sides.every(side => Math.abs(side - sides[0]) < 1)) {
    // one below the other: up and down is easy to follow
    return !isSameOrder && seen.length > FEW_ROWS;
  }
  const gone = seen.filter(({ to }) => !to).length;
  const come = seen.filter(({ from }) => !from).length;
  // across and up at once is not: only when some make room or close up, not when others take their place
  return !isSameOrder || gone > FEW || come > FEW || (gone > 0 && come > 0);
}

export function describeList(box: HTMLElement): Changing {
  const old = listChildren(box);
  /** From the corner of the list. */
  let gone: { element: HTMLElement; place: Place }[] = [];
  let come: HTMLElement[] = [];
  const corner = { x: box.clientLeft, y: box.clientTop };
  const placeIn = (list: Offset, place: Place): Place => ({
    ...place,
    ...subtract(place, add(list, corner)),
  });

  return {
    isList: true,
    prepare({ before }) {
      const now = listChildren(box);
      const children: Child[] = [
        ...old.map(element => ({
          element,
          from: before(element),
          to: element.isConnected ? measure(element) : undefined,
        })),
        ...now
          .filter(element => !before(element))
          .map(element => ({ element, to: measure(element) })),
      ];
      const kept = old.filter(element => element.isConnected);
      const stayed = now.filter(element => before(element));
      const isSameOrder = kept.every((element, index) => element === stayed[index]);
      const isOther = isOtherList(children, isSameOrder);

      const [listBefore, listNow] = [before(box) ?? measure(box), measure(box)];
      gone = children.flatMap(({ element, from, to }) => {
        if (!from || !isInWindow(from)) {
          return [];
        }
        const place = placeIn(listBefore, from);
        if (!to) {
          return [{ element, place }];
        }
        const hasMoved = isFar(subtract(place, placeIn(listNow, to)));
        // as it is seen, also half way
        const seenAt = { ...place, ...add(place, getOffset(element)) };
        return isOther && hasMoved ? [{ element: copy(element), place: seenAt }] : [];
      });
      come = children.flatMap(({ element, from, to }) => {
        if (from || !to || !isInWindow(to)) {
          return [];
        }
        // one that takes the place of another is there at once, under the one that fades
        const { x, y } = placeIn(listNow, to);
        const isTaken = gone.some(
          ({ place }) => Math.abs(place.x - x) < 2 && Math.abs(place.y - y) < 2,
        );
        return isTaken ? [] : [element];
      });
      return isOther;
    },
    show({ way }) {
      for (const element of come) {
        play(element, [{ opacity: 0 }, {}], SPRINGS.move);
      }
      for (const { element, place } of gone) {
        putBack(box, element, place);
        glide(element, way);
        fadeOut(element);
      }
    },
  };
}
