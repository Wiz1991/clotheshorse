// What the assistant keeps in mind about somebody: a few short sentences they said themselves, each of which they can see and delete.
// What the app has a place for goes there instead: sizes, home clothes, the name of a garment.
import { and, eq, like } from 'drizzle-orm';
import type { Dresser } from '../../core/context.ts';
import { values } from '../../core/schema.ts';
import { Fail, id } from '../../core/store.ts';
import { me } from '../../core/user.ts';

export interface Memory {
  id: string;
  text: string;
  at: number;
}

// one stored value for each sentence, so that Undo brings back or takes away that sentence and no other
const PREFIX = 'memory:';
const keyOf = (memoryId: string) => PREFIX + memoryId;
export const MOST_MEMORIES = 40;
export const LONGEST_MEMORY = 160;

const plain = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Everything remembered, the oldest first. */
export function listMemories(r: Dresser): Memory[] {
  return r.store.db
    .select({ value: values.value })
    .from(values)
    .where(and(eq(values.userId, me()), like(values.key, `${PREFIX}%`)))
    .all()
    .map(row => JSON.parse(row.value) as Memory)
    .sort((one, other) => one.at - other.at);
}

/** Puts back what a backup holds, in place of everything that is remembered now. */
export function restoreMemories(r: Dresser, memories: Memory[]) {
  for (const memory of listMemories(r)) {
    r.store.setKv(keyOf(memory.id), null);
  }
  for (const memory of memories) {
    r.store.setKv(keyOf(memory.id), memory);
  }
}

/** Keeps a sentence. `replaces` is the id of one that is no longer true. */
export function addMemory(r: Dresser, text: string, replaces?: string) {
  const sentence = plain(text).slice(0, LONGEST_MEMORY);
  if (!sentence) {
    throw new Fail(400, 'invalid', 'There is nothing to remember.');
  }
  const others = listMemories(r).filter(memory => memory.id !== replaces);
  const isKnown = others.some(memory => memory.text.toLowerCase() === sentence.toLowerCase());
  if (isKnown) {
    throw new Fail(409, 'known', 'That is remembered already.');
  }
  if (others.length >= MOST_MEMORIES) {
    throw new Fail(409, 'full', 'Nothing more can be remembered. Delete something first.');
  }
  const memory: Memory = { id: id('m'), text: sentence, at: Date.now() };
  const change = r.store.change(() => {
    if (replaces) {
      r.store.setKv(keyOf(replaces), null);
    }
    r.store.setKv(keyOf(memory.id), memory);
  }, 'Remembered');
  return { memory, undo: change.undo };
}

export function deleteMemory(r: Dresser, memoryId: string) {
  const memory = listMemories(r).find(known => known.id === memoryId);
  if (!memory) {
    throw new Fail(404, 'not_found', 'That is not remembered.');
  }
  const change = r.store.change(() => r.store.setKv(keyOf(memoryId), null), 'Forgotten');
  return { memory, change };
}
