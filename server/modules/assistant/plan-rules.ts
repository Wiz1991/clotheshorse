// Trips and events in the conversation without a model: what is said is read by the rules in shared/talk.ts.

import { daysOf } from '../../../shared/language/dates.ts';
import { type Said } from '../../../shared/language/said.ts';
import { asStyle, cap } from '../../../shared/logic.ts';
import { read } from '../../../shared/talk.ts';
import type { Plan, Trip } from '../../../shared/types.ts';
import { deleteTripOrEvent } from './plans/delete-plan.ts';
import { changeEvent, sayOutfit } from './plans/event-rules.ts';
import { findTown } from './plans/find-town.ts';
import { saveEvent } from './plans/save-event.ts';
import { changeTrip, makeTrip } from './plans/trip-rules.ts';
import { quote, state, type Turn } from './turn.ts';

/** What was asked for and could not be done yet, kept until the next message. */
export interface Pending {
  text: string;
  ask: 'when' | 'where' | 'until';
}
interface Reply {
  text: string;
  pending?: Pending;
}
const QUESTIONS = { when: 'When?', where: 'Where?', until: 'Until when?' };

/** One turn by rules alone. It says what it did and what it did not understand, and asks for what is missing. */
export async function planRules(turn: Turn, message: string, pending?: Pending): Promise<Reply> {
  const { words, said, isAnswer } = readMessage(message, pending);
  const now = state(turn);
  const trip = now.trips.find(one => one.id === turn.about && one.state !== 'done');
  const plan = now.plans.find(one => one.id === turn.about);
  const isNewTrip = soundsLikeNewTrip(said, message, trip);
  const hasDetails = saysDetails(said);

  if (!said.occ && !isAnswer && !isNewTrip && !hasDetails && isQuestion(message)) {
    return { text: 'Not understood. Try “Dinner on Friday at 20:00” or “Lisbon, 3 to 7 January”.' };
  }
  if (said.drop) {
    if (isAnswer || isNewTrip || (!trip && !plan)) {
      return { text: 'Which one? Open it in the list to delete it.' };
    }
    return { text: `${deleteTripOrEvent(turn, turn.about!).title} is deleted.` };
  }
  if (!isNewTrip && trip && changesTrip(said, message, trip)) {
    return changeTrip(turn, trip, said);
  }
  if (!isNewTrip && plan && changesEvent(said, plan)) {
    return changeEvent(turn, plan, said, message);
  }
  if (isNewTrip || (!said.occ && said.place && !said.clock && !hasDetails)) {
    const reply = await newTrip(turn, said, words, isNewTrip);
    if (reply) {
      return reply;
    }
  }
  const saysNothingKnown = !hasDetails && !said.occ && said.at === null && said.from === undefined;
  if (!isAnswer && (trip || plan) && saysNothingKnown) {
    return { text: quote([message]) };
  }
  return newEvent(turn, said, words);
}

/* ---------- what is meant ---------- */
/** An answer to the last question is read together with what was said before it. */
function readMessage(message: string, pending?: Pending) {
  const now = Date.now();
  const alone = read(message, now);
  if (!pending || !answersQuestion(pending.ask, alone)) {
    return { words: message, said: alone, isAnswer: false };
  }
  const words = joinAnswer(pending, message, alone);
  return { words, said: read(words, now), isAnswer: true };
}
const answersQuestion = (question: Pending['ask'], { from, at, days, until }: Said) =>
  ({
    when: from !== undefined || at !== null,
    where: true,
    until: !!days || !!from || !!until,
  })[question];
function joinAnswer({ text, ask }: Pending, message: string, { days }: Said): string {
  if (ask === 'when') {
    return `${text}, ${message}`;
  }
  if (ask === 'where') {
    return `${text}, trip to ${message}`;
  }
  const saysUntil = days || /\buntil|till\b/i.test(message);
  return `${text}, ${saysUntil ? '' : 'until '}${message}`;
}

const isQuestion = (message: string) =>
  /\?\s*$/.test(message) ||
  /^(what|which|how|when|where|why|who|do|does|is|are|can)\b/i.test(message.trim());

/** Something about a trip or an event besides what it is, where and when. */
const saysDetails = (said: Said) =>
  said.not.length > 0 ||
  said.sweat.length > 0 ||
  !!said.wash ||
  !!said.bag ||
  said.doing.length > 0 ||
  !!said.longer ||
  !!said.until ||
  !!said.another ||
  !!said.drop ||
  said.temp !== undefined ||
  said.rain !== undefined;

const NEW_TRIP = /\b(?:a|an|another|new)\s+(?:\w+\s+)?(?:trip|holiday|vacation|weekend)\b/i;
/** It says where to, or it sounds like a trip and none is being talked about. */
function soundsLikeNewTrip(said: Said, message: string, trip?: Trip): boolean {
  const isEvent = said.clock && said.occ && !said.place;
  const isThisTrip = trip && said.place?.toLowerCase() === trip.place.toLowerCase();
  if (!said.trip || isEvent || isThisTrip) {
    return false;
  }
  return !!said.place || !trip || NEW_TRIP.test(message);
}

function changesTrip(said: Said, message: string, trip: Trip): boolean {
  const isEvent = said.clock && said.occ;
  if (isEvent || isOnOtherDates(said, trip)) {
    return false;
  }
  const movesStart =
    said.from !== undefined && /\b(from|start(s|ing)?|leav(e|ing))\b/i.test(message);
  return saysDetails(said) || movesStart;
}
/** Everything it says happens on a date that has nothing to do with the trip being talked about. */
const isOnOtherDates = ({ doing }: Said, trip: Trip) =>
  doing.length > 0 &&
  doing.every(({ on }) => on?.every(day => !('n' in day)) && !daysOf(on, trip).length);

function changesEvent(said: Said, plan: Plan): boolean {
  const isAnotherEvent =
    said.occ &&
    said.at &&
    said.title &&
    !said.another &&
    said.title.toLowerCase() !== plan.title.toLowerCase();
  return !isAnotherEvent && !!(said.not.length || said.another || said.at || said.occ);
}

/* ---------- something new ---------- */
/** Makes the trip, or asks for what is missing. Null when it turns out not to be about a trip. */
async function newTrip(
  turn: Turn,
  said: Said,
  words: string,
  isSure: boolean,
): Promise<Reply | null> {
  const place = said.place ? await townFor(turn, said.place, isSure) : null;
  if (!place) {
    return isSure ? askWhere(said, words) : null;
  }
  if (said.from === undefined) {
    return ask('when', words, said.rest);
  }
  if (!said.days) {
    return ask('until', words, said.rest);
  }
  return { text: await makeTrip(turn, place, { from: said.from, days: said.days }, said) };
}
/** Without the weather service nobody can say whether there is such a town. A trip that is certain is made all the same. */
async function townFor(turn: Turn, name: string, isSure: boolean) {
  turn.step(`Looking up ${name.slice(0, 40)}`);
  try {
    const found = await findTown(name);
    return found?.exact ? found.place : null;
  } catch {
    return isSure ? { name: cap(name) } : null;
  }
}
function askWhere({ place, rest }: Said, words: string): Reply {
  if (!place) {
    return ask('where', words, rest);
  }
  return ask('where', words.replace(place, ' '), [place, ...rest]);
}
function ask(question: Pending['ask'], words: string, notUnderstood: string[]): Reply {
  const text = [quote(notUnderstood), QUESTIONS[question]].filter(Boolean).join(' ');
  return { text, pending: { text: words, ask: question } };
}

function newEvent(turn: Turn, said: Said, words: string): Reply {
  if (said.at === null) {
    return saysDetails(said) && !said.occ
      ? { text: 'For which trip or event? Open it in the list first.' }
      : ask('when', words, []);
  }
  turn.step('Choosing an outfit');
  const saved = saveEvent(turn.r, {
    title: said.title,
    occ: said.occ ?? asStyle(null),
    at: said.at,
  });
  turn.card({ kind: 'plan', id: saved.plan.id });
  return { text: sayOutfit(saved, 'Planned.') };
}
