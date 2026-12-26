// What the assistant is told with every message: where the person is in the app and how things stand, in a few lines. Everything else it looks up when it needs it.

import { DAY, upcoming } from '../../../shared/logic.ts';
import { clock } from '../../../shared/time.ts';
import type { ChatMessage, Item, Plan, State, Trip } from '../../../shared/types.ts';
import { findOpenAsk, openGroupOf } from './answer-tools.ts';
import { weatherToday, wornNow } from './garment-facts.ts';
import { runningLoads, washDeadlines } from './laundry-facts.ts';
import { listMemories } from './memory.ts';
import { long, short, state, type Turn } from './turn.ts';

/** The page that is open: "laundry". A word, so that nothing else can come in this way. */
export const PAGE = /^[a-z][a-z-]{0,29}$/;

/** Names can come from a shop, an email or a calendar. In quotes and on one line they stay names. */
const say = (name: string) => JSON.stringify(name.slice(0, 80));
const sayItems = (items: Item[]) =>
  items.map(item => `${say(item.name)} (${item.id})`).join(', ') || 'nothing';
/** Anybody who can send an invitation writes the title of a calendar event. It is only read when the assistant looks the plans up. */
const sayPlan = (plan: Plan) =>
  `${plan.source === 'calendar' ? 'an event from the calendar' : say(plan.title)} (${plan.id}) ${short(plan.at)} ${clock(plan.at)}`;
const endOf = (trip: Trip) => trip.from + (trip.days - 1) * DAY;
const daysOf = (trip: Trip) => `${short(trip.from)} to ${short(endOf(trip))}`;

/** The trip, event or garment that is open or was talked about last. */
function sayTopic(now: State, about?: string): string {
  const trip = now.trips.find(known => known.id === about);
  if (trip) {
    return `the trip ${trip.id}: ${say(trip.place)}, ${daysOf(trip)}`;
  }
  const plan = now.plans.find(known => known.id === about);
  if (plan) {
    return `the event ${plan.id}: ${say(plan.title)}, ${short(plan.at)} ${clock(plan.at)}`;
  }
  const item = now.items.find(known => known.id === about);
  return item ? `the garment ${item.id}: ${say(item.name)}` : '';
}

/** What was done lately, so that "and the other one too" can be understood. */
function sayDoneLately(turn: Turn, messages: ChatMessage[]): string[] {
  const parts = messages.slice(-8).flatMap(message => message.parts);
  return parts
    .flatMap(part => {
      if (part.type === 'data-done' && !part.data.undone && (part.data.ids ?? part.data.was)) {
        const items =
          part.data.was ?? (part.data.ids ?? []).flatMap(id => turn.r.store.get('item', id) ?? []);
        return [
          `${part.data.text}: ${sayItems(items)}${part.data.undo ? ` [${part.data.id}]` : ''}`,
        ];
      }
      return [];
    })
    .slice(-6);
}

/** The garments that are shown to choose from, in the order of their pictures. */
function sayOpenQuestion(turn: Turn, messages: ChatMessage[]): string {
  const ask = findOpenAsk(messages);
  if (!ask) {
    return '';
  }
  const { words, ids } = ask.groups[openGroupOf(ask)];
  const items = ids.flatMap(id => turn.r.store.get('item', id) ?? []);
  return `Still waiting to hear which one is meant with ${say(words)}: ${sayItems(items)}. When they say it, use answer_which_one.`;
}

function sayLaundry(now: State): string {
  const waiting = now.items.filter(item => item.status === 'basket').length;
  const deadline = washDeadlines(now)[0];
  const running = runningLoads(now);
  return [
    `Laundry: ${waiting} waiting`,
    ...running.map(
      load => `${load.garments.length} ${load.now}${load.until ? ` until ${load.until}` : ''}`,
    ),
    deadline && `next to be washed by ${deadline.wash_by}`,
  ]
    .filter(Boolean)
    .join('; ');
}

function sayMachines(now: State): string {
  const machines = [now.machine, now.dryer].filter(machine => !!machine);
  const names = machines.map(machine =>
    machine.sample
      ? 'only an example, none chosen yet'
      : `${say(`${machine.brand} ${machine.model}`)}${machine.state === 'working' ? ', its manual is being read' : ''}`,
  );
  return `Machine: ${names.join('; ') || 'none chosen yet'}`;
}

function sayComing(now: State): string {
  const plan = upcoming(now, 14)[0]?.plan;
  const trip = now.trips
    .filter(known => known.state !== 'done' && endOf(known) + DAY > now.now)
    .sort((a, b) => a.from - b.from)[0];
  const lines = [
    plan && sayPlan(plan),
    trip && `trip to ${say(trip.place)} ${daysOf(trip)}`,
  ].filter(Boolean);
  return `Next: ${lines.join('; ') || 'nothing planned'}`;
}

function sayWeather(now: State): string {
  const weather = weatherToday(now);
  return weather
    ? `Weather: ${weather.now}° now, ${weather.low}° to ${weather.high}° today, rain ${weather.rain}`
    : '';
}

function sayWorn(now: State): string {
  const worn = wornNow(now);
  return worn ? `Wearing (${worn.at}): ${sayItems(worn.items)}` : 'Wearing: not noted';
}

/** The snapshot. It stands beside the message as data, never among the instructions. */
export function describeNow(turn: Turn, messages: ChatMessage[]): string {
  const now = state(turn);
  const topic = sayTopic(now, turn.about);
  const lately = sayDoneLately(turn, messages);
  const memories = listMemories(turn.r);
  return [
    // here and not in the instructions: those stay the same from message to message, so the service reads them once and charges a tenth afterwards
    `Now it is ${long(now.now)}, ${clock(now.now)}.`,
    turn.page && `The page they are looking at: ${turn.page}.`,
    turn.spoken && 'They said this out loud and hear your answer. They may not see the screen.',
    topic && `Unless they say otherwise they mean ${topic}.`,
    sayWorn(now),
    sayLaundry(now),
    sayComing(now),
    sayWeather(now),
    sayMachines(now),
    memories.length &&
      `They asked you to keep in mind:\n${memories.map(memory => `${memory.id} ${JSON.stringify(memory.text)}`).join('\n')}`,
    sayOpenQuestion(turn, messages),
    lately.length && `Lately in this conversation:\n${lately.join('\n')}`,
  ]
    .filter(Boolean)
    .join('\n');
}
