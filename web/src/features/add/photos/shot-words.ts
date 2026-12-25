// The four photos of a garment: what they are called, how to take them, and what a check says in a few words.
import type { CheckResult } from '../../../../../shared/types.ts';
import { dropFullStop } from '../../../lib/drop-full-stop.ts';
import { findAdvice } from '../../../lib/photo/index.ts';
import {
  kindOf,
  numberOf,
  type QueuedPhoto,
  type ShotKind,
  type ShotSlot,
} from '../photo-queue/index.ts';

export const SHOT_WORDS: Record<ShotKind, { name: string; tip: string }> = {
  front: { name: 'Front', tip: 'Flat on a plain sheet, in daylight' },
  texture: { name: 'Fabric', tip: 'One hand away, light from the side' },
  label: { name: 'Label', tip: 'Every part of it, flat and sharp' },
  back: { name: 'Back', tip: 'Optional' },
};

/** "Label", and then "Label 2". */
export function nameShot(slot: ShotSlot) {
  const number = numberOf(slot);
  return SHOT_WORDS[kindOf(slot)].name + (number > 1 ? ` ${number}` : '');
}

type Advice = Pick<CheckResult, 'id' | 'state' | 'label'>;

function describeLight({ state, label }: Advice) {
  if (/bright/i.test(label)) {
    return state === 'bad' ? 'Too bright' : 'A bit bright';
  }
  if (/detail/i.test(label)) {
    return 'Needs more light';
  }
  return state === 'bad' ? 'Too dark' : 'A bit dark';
}

function describeText({ label }: Advice) {
  if (/blurred/i.test(label)) {
    return 'Blurred, hold still';
  }
  return /small/i.test(label) ? 'Move closer' : 'No text found';
}

function describeFrame({ label }: Advice) {
  if (/small/i.test(label)) {
    return 'Move closer';
  }
  return /find|background/i.test(label) ? 'Use a plain background' : 'Step back';
}

const DESCRIPTIONS: Record<CheckResult['id'], (advice: Advice) => string> = {
  light: describeLight,
  sharp: ({ state }) => (state === 'bad' ? 'Blurred, hold still' : 'Check the focus'),
  weave: () => 'Move closer',
  read: describeText,
  frame: describeFrame,
  cast: () => 'Use daylight',
  size: () => 'Photo is small',
};

/** What is wrong, as the thing to do next. The long version stays in lib/photo. */
export const describeAdvice = (advice?: Advice) => (advice ? DESCRIPTIONS[advice.id](advice) : '');

/** One line for one picture. Empty when it is good. */
export const describePhoto = (photo: QueuedPhoto) =>
  photo.state === 'failed'
    ? dropFullStop(photo.error ?? 'Photo could not be opened')
    : describeAdvice(findAdvice(photo.check));

/** Waits for the person: the check found something, or it could not be opened or sent. */
export const needsDecision = (photo?: QueuedPhoto) =>
  photo?.state === 'ask' || photo?.state === 'failed';
