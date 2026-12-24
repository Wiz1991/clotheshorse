// Changing an event from what the rules read in a sentence, and saying what became of it.

import { meant } from '../../../../shared/language/left-out.ts';
import { type Said } from '../../../../shared/language/said.ts';
import { shortName } from '../../../../shared/logic.ts';
import type { Plan } from '../../../../shared/types.ts';
import { list, quote, short, state, type Turn } from '../turn.ts';
import { type SavedEvent, saveEvent } from './save-event.ts';

export function changeEvent(turn: Turn, plan: Plan, said: Said, message: string): { text: string } {
  const { items } = state(turn);
  const leftOut = said.not.map(words => ({ words, found: meant(words, items) }));
  const notWorn = leftOut.flatMap(({ found }) => found);
  const lost = leftOut.filter(({ found }) => !found.length).map(({ words }) => words);
  turn.step('Choosing an outfit');
  const saved = saveEvent(turn.r, {
    id: plan.id,
    at: said.at === null ? undefined : timeAfter(plan, said.at, said.clock, message),
    occ: said.occ && said.doing.length ? said.occ : undefined,
    not: notWorn.length ? notWorn : undefined,
    another: said.another,
  });
  turn.card({ kind: 'plan', id: plan.id });
  return { text: [sayOutfit(saved, 'Changed.'), quote(lost)].filter(Boolean).join(' ') };
}

const NAMES_DAY =
  /\b(today|tonight|tomorrow|mon(day)?|tue(s|sday)?|wed(nesday)?|thu(r|rs|rsday)?|fri(day)?|sat(urday)?|sun(day)?|jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?|\d+(st|nd|rd|th)|in \d+ days?)s?\b/i;
/** Only a new hour, or only a new day: the other half stays. */
function timeAfter(plan: Plan, saidTime: number, saysHour: boolean, message: string): number {
  const before = new Date(plan.at);
  const said = new Date(saidTime);
  if (!NAMES_DAY.test(message)) {
    // "at 9" about a dinner is 21:00
    const isEvening =
      said.getHours() < 12 && before.getHours() >= 17 && !/\bam\b|\d:\d/i.test(message);
    return before.setHours(said.getHours() + (isEvening ? 12 : 0), said.getMinutes(), 0, 0);
  }
  return saysHour ? saidTime : said.setHours(before.getHours(), before.getMinutes(), 0, 0);
}

export function sayOutfit({ items, toWash }: SavedEvent, done: string): string {
  if (!items.length) {
    return 'Nothing suitable in the wardrobe.';
  }
  if (!toWash.length) {
    return done;
  }
  const names = list(toWash.map(({ item }) => shortName(item)));
  const by = Math.min(...toWash.map(one => one.by));
  return `${done} To wash first: ${names}, by ${short(by)}.`;
}
