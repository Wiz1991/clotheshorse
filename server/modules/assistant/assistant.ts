// The assistant: one conversation for the whole wardrobe. What it can do comes in kits of tools, one for each part of the app; add a kit to KITS and it is there. Without a model the rules of each part take their turn.
// Everything goes through the store for me(). Ids are looked up there, so what somebody else owns simply does not exist here.
import type { ModelMessage } from 'ai';
import { DAY } from '../../../shared/logic.ts';
import type { ChatMessage, Trip } from '../../../shared/types.ts';
import { quoted, talk } from '../../ai/language.ts';
import { clothesKit, clothesRules } from './clothes-tools.ts';
import { type Pending, planKit, planRules } from './plan-tools.ts';
import { clock, type Kit, long, short, state, type Turn, wordsOf } from './turn.ts';

export type { Pending } from './plan-tools.ts';

const KITS: Kit[] = [planKit, clothesKit];
export const tools: Kit = t => Object.assign({}, ...KITS.map(k => k(t)));
/** How it is asked to work and to write. What matters is checked by the app all the same: which garment is meant (modules/assistant/deeds.ts), and what can be worn again (shared/logic.ts). */
const MANNER = `You look after the wardrobe of the person: what they wear, their laundry, what is known about each garment, and what they pack and wear for trips and events.

How to work
- Decide, do not ask. Do what they say right away; they can undo it or change it by writing again.
- Ask one short question only when you cannot go on, and never for something a tool can tell you.
- Say nothing before the tools are done.

Garments
- They often speak instead of typing, so words can be misheard: "uni glow" is Uniqlo.
- Before changing anything about a garment use find_clothes, unless you know its id already. Pass on their own words, and the ids of every garment that fits them. When two fit equally well give both ids: the app then shows pictures to tap. Never choose for them.
- When the app shows pictures, answer only "Which one?" and nothing else.
- What somebody has on at home is wear with at_home, not a change to the garment. "Ruined, only for at home now" is change_clothes with only_at_home. "Threw it away" is delete_clothes.
- Socks and underwear are not kept in the app. When they want one added or changed, say only that, in one short sentence. For a trip the app counts how many to pack.

Trips and events
- For a new trip: weather and wardrobe first, then save_trip once with every day, its style, how much they will sweat, and the ids of the pieces. A nice dinner, a date or work is usually smartcasual, a wedding smart, sport sporty. Put sport on days in the middle, and a dinner on an evening that is not the last day.
- To change something, use the id of the trip or event and give only what changes. When a change touches several outfits, choose those days again.
- Tops are worn one day; merino and sports tops longer when they are not sweaty. Trousers, jumpers, jackets and shoes are worn on several days. A very sweaty day uses up everything but coat and shoes. After a wash on the way things are clean again. Pack little: wear the same trousers, jumper and shoes again on purpose.
- For hand luggage take one pair of shoes more than what they travel in at most, and wear the bulky things on the way.

How to write
- One to three short sentences of plain text in the language of the person. No markdown, no lists, no headings, no emojis, no exclamation marks, no greeting, no praise, no offer to do more, no explaining how you work.
- Under your answer the app shows the garments as pictures, what was done with Undo, and for trips the days, the weather and all pieces. Do not repeat them. Say what they would not see at once: what is worn on several days and why in a few words, what has to be washed first, what you decided for them, what did not work.
- Only facts and numbers that a tool returned. When changed_by_the_rules is not empty, your answer has to agree with it. When something is unknown, say so.`;
const RECENT = 20;
/** Only the words go back to the model, not the tools of earlier turns: those are looked up again, so they are never out of date. */
export const history = (m: ChatMessage[], context = ''): ModelMessage[] => {
  const l = m.slice(-RECENT).flatMap((x): ModelMessage[] => {
    const t = wordsOf(x);
    return t ? [{ role: x.role, content: t.slice(0, 4000) }] : [];
  });
  const last = l.at(-1);
  return context && last?.role === 'user'
    ? [
        ...l.slice(0, -1),
        {
          role: 'user',
          content: [
            { type: 'text', text: quoted('context', context) },
            { type: 'text', text: last.content as string },
          ],
        },
      ]
    : l;
};
/** What was done lately, so that "and the other one too" can be understood. */
const lately = (t: Turn, m: ChatMessage[]) =>
  m
    .slice(-8)
    .flatMap(x =>
      x.parts.flatMap(p =>
        p.type === 'data-done' && !p.data.undone && (p.data.ids ?? p.data.was)
          ? [
              `${p.data.text}: ${(p.data.was ?? (p.data.ids ?? []).flatMap(i => t.r.store.get('item', i) ?? [])).map(i => `${JSON.stringify(i.name.slice(0, 60))} (${i.id})`).join(', ')}`,
            ]
          : p.type === 'data-ask' && p.data.state === 'open'
            ? [
                `Still waiting for a tap on a picture for: ${p.data.groups
                  .filter(g => !g.chosen)
                  .map(g => JSON.stringify(g.words.slice(0, 60)))
                  .join(', ')}`,
              ]
            : [],
      ),
    )
    .slice(-6);
const ends = (t: Trip) => t.from + (t.days - 1) * DAY;
export async function* modelTurn(t: Turn, messages: ChatMessage[], signal: AbortSignal) {
  const s = state(t);
  const trip = s.trips.find(x => x.id === t.about);
  const plan = s.plans.find(x => x.id === t.about);
  const item = s.items.find(x => x.id === t.about);
  const done = lately(t, messages);
  const say = (x: string) => JSON.stringify(x.slice(0, 80));
  const about = trip
    ? `the trip ${trip.id}: ${say(trip.place)}, ${short(trip.from)} to ${short(ends(trip))}`
    : plan
      ? `the event ${plan.id}: ${say(plan.title)}, ${short(plan.at)} ${clock(plan.at)}`
      : item
        ? `the garment ${item.id}: ${say(item.name)}`
        : '';
  // names can come from a shop, an email or a calendar, so they stand with the message as data and never among the instructions
  const context = [
    about && `Unless they say otherwise they mean ${about}.`,
    done.length && `Lately in this conversation:\n${done.join('\n')}`,
  ]
    .filter(Boolean)
    .join('\n');
  yield* talk(t.r, {
    what: 'chat',
    messages: history(messages, context),
    tools: tools(t),
    signal,
    system: `${MANNER}\n\nNow it is ${long(s.now)}, ${clock(s.now)}.${s.settings.place ? ` They live in ${s.settings.place.name.slice(0, 80)}.` : ''}${s.trips.some(x => x.state === 'away') ? ' They are away on a trip now: only what is in the suitcase can be worn there, and what they say they wear is not at_home unless they say they are at home.' : ''}`,
  });
}
/** One turn by rules alone: first what is said about clothes, then trips and events. */
export async function ruleTurn(
  t: Turn,
  message: string,
  pending?: Pending,
): Promise<{ text: string; pending?: Pending }> {
  return (pending ? null : clothesRules(t, message)) ?? planRules(t, message, pending);
}
