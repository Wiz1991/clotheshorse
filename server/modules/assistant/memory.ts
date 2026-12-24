// What the assistant keeps in mind about somebody: a few short sentences they said themselves, each of which they can see and delete.
// What the app has a place for goes there instead: sizes, home clothes, the name of a garment.
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';

export interface Memory {
  id: string;
  text: string;
  at: number;
}

const KEY = 'memory';
export const MOST_MEMORIES = 40;
export const LONGEST_MEMORY = 160;

const plain = (text: string) => text.replace(/\s+/g, ' ').trim();

export const listMemories = (r: Dresser): Memory[] => r.store.kv<Memory[]>(KEY) ?? [];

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
  const change = r.store.change(() => r.store.setKv(KEY, [...others, memory]), 'Remembered');
  return { memory, undo: change.undo };
}

export function deleteMemory(r: Dresser, memoryId: string) {
  const memories = listMemories(r);
  const memory = memories.find(known => known.id === memoryId);
  if (!memory) {
    throw new Fail(404, 'not_found', 'That is not remembered.');
  }
  const rest = memories.filter(known => known.id !== memoryId);
  const change = r.store.change(() => r.store.setKv(KEY, rest.length ? rest : null), 'Forgotten');
  return { memory, change };
}
