// Whether the cut and the cloth of a piece suit somebody's height and build.
import { hsl } from '../clothes/colour.ts';
import { slot } from '../clothes/kinds.ts';
import type { Cut, Item } from '../types.ts';
import type { Note } from './judge.ts';
import type { Person } from './person.ts';
import { cutOf } from './rules.ts';
import type { Shape } from './shape.ts';

const CLINGY = new Set(['rib', 'satin']);
const THICK = new Set(['cable', 'waffle', 'cord', 'melange', 'fleece', 'denim', 'twill', 'knit']);

const note = (value: number, text: string): Note => ({ k: 'build', v: value, text });
const hasShortLegs = ({ tall, legs }: Shape) => tall === 'short' || legs === 'short';

export function buildNotes(item: Item, { shape }: Person): Note[] {
  const place = slot(item);
  const cut = cutOf(item);
  const hasLegs = place === 'bottom' && !['shorts', 'skirt', 'leggings'].includes(item.type);
  return [
    ...(hasLegs && cut ? [legNote(cut, shape), legLengthNote(item, cut, shape)] : []),
    place === 'outer' || item.type === 'blazer' ? coatNote(item, shape) : null,
    ...(['top', 'mid', 'full'].includes(place) ? topNotes(item, shape) : []),
  ].filter(one => one !== null);
}

function legNote(cut: Cut, { build, line }: Shape): Note | null {
  const leg = cut === 'wide' ? 'A wide leg' : 'A straight leg';
  if (build === 'slim') {
    return cut === 'slim'
      ? note(-0.35, 'Slim legs make a slim build look thinner')
      : note(0.3, `${leg} adds shape to a slim build`);
  }
  if (build === 'athletic' || build === 'broad' || line === 'v') {
    return cut === 'slim'
      ? note(-0.3, 'Slim legs look top-heavy with broad shoulders')
      : note(0.3, `${leg} balances your shoulders`);
  }
  if (build !== 'full') {
    return null;
  }
  if (cut === 'straight') {
    return note(0.35, 'A straight leg gives a clean line');
  }
  return note(-0.3, cut === 'slim' ? 'Slim legs cling' : 'Wide legs add bulk');
}
function legLengthNote(item: Item, cut: Cut, shape: Shape): Note | null {
  if (cut === 'wide') {
    if (shape.tall === 'short') {
      return note(-0.35, 'Wide legs shorten you');
    }
    return shape.tall === 'tall' ? note(0.15, 'You have the height for a wide leg') : null;
  }
  return hasShortLegs(shape) && hsl(item.hex).l < 0.35
    ? note(0.15, 'Dark, narrow legs look longer')
    : null;
}
function coatNote({ type, name }: Item, shape: Shape): Note | null {
  const isLong = type === 'coat' || /\b(long|thigh|trench|overcoat|parka)\b/i.test(name);
  const isShort = type === 'jacket' || /\b(short|cropped|bomber|trucker|harrington)\b/i.test(name);
  if (isLong && hasShortLegs(shape)) {
    return note(-0.35, 'A long coat shortens your legs');
  }
  if (isShort && hasShortLegs(shape)) {
    return note(0.3, 'A short jacket makes your legs look longer');
  }
  return isLong && shape.tall === 'tall' ? note(0.25, 'You have the height for a long coat') : null;
}
function topNotes(item: Item, { build, tall }: Shape): Note[] {
  const { type, texture } = item;
  const notes: Note[] = [];
  if (build === 'slim' && THICK.has(texture) && slot(item) === 'mid') {
    notes.push(note(0.3, 'Thicker cloth adds shape to a slim build'));
  }
  if ((build === 'full' || build === 'broad') && CLINGY.has(texture)) {
    notes.push(note(-0.35, 'Clingy cloth shows every line'));
  }
  if (build === 'full' && type === 'overshirt') {
    notes.push(note(0.3, 'An open layer makes a long line'));
  }
  if (build === 'athletic' && ['tee', 'knit', 'polo', 'roll'].includes(type)) {
    notes.push(note(0.15, 'Simple tops show your shape'));
  }
  if (build === 'slim' && type === 'roll' && tall === 'tall') {
    notes.push(note(-0.1, 'A tight roll neck makes you look longer'));
  }
  return notes;
}
