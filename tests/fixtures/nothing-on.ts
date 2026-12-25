// The start of most tests about the day: the sample clothes are there, and somebody has nothing on yet.
import { type StartOptions, startDresser } from './dresser.ts';
import { SAMPLE } from './sample-clothes.ts';

export const CLOTHES = {
  ...SAMPLE,
  stripedTee: 's3',
  cableJumper: 's8',
} as const;

/** The app with the sample clothes and nothing on, not even the clothes for at home. */
export async function startWithNothingOn(options: StartOptions = {}) {
  const dresser = await startDresser({ sample: true, ...options });
  dresser.server.store.setKv('day', null);
  return dresser;
}
