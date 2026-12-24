// Words printed on a garment, when something can read them.
import type { Finding } from './finding.ts';

/** Null when it cannot be read. `sure`: only what is certain. */
export type ReadWords = (picture: Buffer, sure: boolean) => Promise<string[] | null>;

/** Null when there are no words, or they cannot be read. */
export async function compareWords(
  real: Buffer,
  made: Buffer,
  read: ReadWords,
): Promise<Finding | null> {
  const words = await readBoth(real, made, read).catch(() => null);
  if (!words) {
    return null;
  }
  const lost = words.real.filter(word => !words.made.some(other => alike(word, other) >= 0.8));
  return {
    name: 'Text',
    fault: lost.length / words.real.length,
    weight: 0.8,
    note: `The words are not the same: “${lost[0]?.slice(0, 24)}” is wrong or missing.`,
    fine: 'The words match.',
  };
}

async function readBoth(real: Buffer, made: Buffer, read: ReadWords) {
  const wanted = await read(real, true);
  if (!wanted?.length) {
    return null;
  }
  const found = await read(made, false);
  return found && { real: wanted, made: found };
}

/** Share of letters that agree, by edit distance. */
export function alike(one: string, other: string) {
  const a = one.toLowerCase();
  const b = other.toLowerCase();
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + swap);
    }
    previous = current;
  }
  return 1 - previous[b.length] / Math.max(a.length, b.length, 1);
}
