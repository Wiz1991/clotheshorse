// The colours of a person: skin, hair and eyes.

import { hexLab } from '../clothes/lab.ts';
import type { Look } from '../types.ts';

/** To pick from without a photo. Skin: the ten steps of the open Monk Skin Tone scale. */
export const SKINS = [
  '#f6ede4',
  '#f3e7db',
  '#f7ead0',
  '#eadaba',
  '#d7bd96',
  '#a07e56',
  '#825c43',
  '#604134',
  '#3a312a',
  '#292420',
];
export const HAIRS: [string, string][] = [
  ['Black', '#1d1a19'],
  ['Dark brown', '#3a2a22'],
  ['Brown', '#5c4231'],
  ['Light brown', '#8a6a4c'],
  ['Blond', '#c9a873'],
  ['Red', '#8e4526'],
  ['Grey', '#8f8f8f'],
  ['White', '#dcdad6'],
];
export const EYES: [string, string][] = [
  ['Dark brown', '#3b2418'],
  ['Brown', '#6a4326'],
  ['Hazel', '#7d6a3a'],
  ['Green', '#66794f'],
  ['Blue', '#5f83a6'],
  ['Grey', '#7f8a92'],
];

/** Fair, medium or deep. Angle of lightness against yellow, the usual measure; three steps, because a phone photo is no better than that. */
export const depthOf = (skin: string): 'fair' | 'medium' | 'deep' => {
  const [lightness, , yellow] = hexLab(skin);
  const angle = (Math.atan2(lightness - 50, yellow) * 180) / Math.PI;
  if (angle > 55) {
    return 'fair';
  }
  return angle > 5 ? 'medium' : 'deep';
};
export const eyesOf = (eyes: string): 'dark' | 'light' => (hexLab(eyes)[0] < 38 ? 'dark' : 'light');
/** How strongly hair and skin differ in lightness. */
export const contrastOf = (look: Look): 'low' | 'medium' | 'high' | undefined => {
  if (!look.skin || !look.hair || look.bald) {
    return;
  }
  const difference = Math.abs(hexLab(look.skin)[0] - hexLab(look.hair)[0]);
  if (difference < 24) {
    return 'low';
  }
  return difference < 48 ? 'medium' : 'high';
};
