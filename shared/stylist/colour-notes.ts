// Whether a colour suits a person next to the face.
import { hsl } from '../clothes/colour.ts';
import { slot } from '../clothes/kinds.ts';
import type { Item, Tone } from '../types.ts';
import { contrastOf, depthOf, eyesOf } from './colouring.ts';
import type { Note } from './judge.ts';
import { isNearFace, type Person } from './person.ts';
import { colourDistance, TONES, toneOf } from './tones.ts';

/** What the person said about a colour goes before every rule. Without that eyes, skin and contrast speak. */
export function colourNotes(item: Item, { look }: Person): Note[] {
  if (!isNearFace(item)) {
    return [];
  }
  const tone = toneOf(item.hex);
  const { name } = TONES[tone];
  const said = look.tones?.[tone];
  if (said !== undefined && Math.abs(said) > 0.15) {
    const verb = said > 0 ? 'You like' : 'You don’t like';
    return [{ k: 'colour', v: said * 1.1, text: `${verb} ${name.toLowerCase()}` }];
  }
  const isStark = tone === 'black' || tone === 'white';
  return [
    look.eyes && eyeNote(item, tone, look.eyes),
    look.skin && skinNote(item, tone, look.skin),
    contrastOf(look) === 'low' &&
      isStark &&
      ['top', 'mid'].includes(slot(item)) &&
      note(-0.2, `${name} is strong next to your soft colouring`),
  ].filter(one => !!one);
}
const note = (value: number, text: string): Note => ({ k: 'colour', v: value, text });

function eyeNote(item: Item, tone: Tone, eyes: string): Note | null {
  const depth = eyesOf(eyes);
  const value = depth === 'dark' ? withDarkEyes(item, tone) : withLightEyes(item, tone);
  if (!value) {
    return null;
  }
  const works = value > 0 ? 'works' : 'works less';
  return note(value, `${TONES[tone].name} ${works} with ${depth} eyes`);
}
function withDarkEyes({ hex }: Item, tone: Tone) {
  const { l } = hsl(hex);
  const isWarm = TONES[tone].warm === 1 && tone !== 'cream';
  let forLightness = 0;
  if (l < 0.4) {
    forLightness = 0.15;
  } else if (l > 0.8) {
    forLightness = -0.1;
  }
  return (isWarm ? 0.3 : 0) + forLightness;
}
function withLightEyes({ hex }: Item, tone: Tone) {
  if (['navy', 'blue', 'sky', 'teal'].includes(tone)) {
    return 0.45;
  }
  const { s, l } = hsl(hex);
  const isStrong = s > 0.25 && l > 0.12 && l < 0.85;
  return TONES[tone].warm === 1 && isStrong ? -0.25 : 0;
}

function skinNote({ hex }: Item, tone: Tone, skin: string): Note | null {
  const { name } = TONES[tone];
  const depth = depthOf(skin);
  if (colourDistance(hex, skin) < 17) {
    return note(-0.7, `${name} is too close to your skin colour`);
  }
  if (depth === 'fair') {
    return ['navy', 'blue', 'sky'].includes(tone)
      ? note(0.2, `${name} works with fair skin`)
      : null;
  }
  if (['orange', 'red', 'burgundy', 'brown'].includes(tone)) {
    return note(0.25, `${name} works with your skin colour`);
  }
  return depth === 'deep' && ['white', 'cream', 'sky', 'yellow'].includes(tone)
    ? note(0.25, `${name} stands out on your skin colour`)
    : null;
}
