// Whether it matters what one wears to an event, judged by its title.
import { z } from 'zod';
import { eventIn, OCC, OCCASIONS, styleIn } from '../../../shared/logic.ts';
import type { Occasion } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';

const CLOTHES_DO_NOT_MATTER =
  /\b(cancell?ed|declined|out of office|ooo|annual leave|day off|days off|bank holiday|public holiday|school holiday|wfh|working from home|work from home|home ?office|remote|on call|focus time|busy|blocked?|hold|reminder|deadline|due|payroll|rent|bins?|(release|launch|start|end|expiry|delivery|closing|target|best before) date|smart (meter|tv|home)|third.party)\b/i;
const ON_A_SCREEN = /\b(call|phone|zoom|teams|webinar|online|virtual|video|dial.?in)\b/i;
const SOCIAL = /\b(brunch|lunch|pub|cinema|friends?)\b/i;
const PARTY = /\b(party|dinner|drinks|meal|bbq|restaurant)\b/i;
const YEARLY_DATE = /\b(birthday|anniversar)/i;

/** From the words alone: an occasion, false when clothes do not matter, null when the words do not say. */
export function occasionOf(title: string, allDay = false): Occasion | false | null {
  const isOnlyADate = allDay && YEARLY_DATE.test(title) && !PARTY.test(title);
  if (CLOTHES_DO_NOT_MATTER.test(title) || isOnlyADate) {
    return false;
  }
  const event = eventIn(title);
  const isWorkOnScreen = event === 'work' && ON_A_SCREEN.test(title);
  const isPlainDay = event === 'day' && !SOCIAL.test(title);
  if (isWorkOnScreen || isPlainDay) {
    return false;
  }
  const style = styleIn(title);
  if (event || style) {
    return style;
  }
  return ON_A_SCREEN.test(title) ? false : null;
}

/** What was learned about titles, 0 for "does not matter". */
export type KnownTitles = Record<string, Occasion | 0>;
const KNOWN_TITLES = 'calendar:titles';
const MOST_KEPT = 2000;
const MOST_ASKED = 180;
const ASKED_AT_ONCE = 60;
export const titleKey = (title: string) => title.toLowerCase().replace(/\s+/g, ' ').trim();
/** What leaves this server: the title with addresses, links and long numbers taken out. */
const withoutPrivateParts = (title: string) =>
  title
    .replace(/https?:\S+|\S+@\S+/gi, '')
    .replace(/[+\d][\d\s().-]{6,}\d/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);

/** Ask about titles the rules do not know, once each. Without a key they are left out. */
export async function learnTitles(dresser: Dresser, titles: string[]): Promise<KnownTitles> {
  const { store, log } = dresser;
  const known = store.kv<KnownTitles>(KNOWN_TITLES) ?? {};
  const unknown = [...new Set(titles.map(titleKey))].filter(
    title => !(title in known) && withoutPrivateParts(title).length > 2,
  );
  if (!unknown.length) {
    return known;
  }
  if (hasAI()) {
    for (let i = 0; i < Math.min(unknown.length, MOST_ASKED); i += ASKED_AT_ONCE) {
      try {
        Object.assign(known, await askAbout(dresser, unknown.slice(i, i + ASKED_AT_ONCE)));
      } catch (error) {
        log.warn({ err: (error as Error).message }, 'calendar titles');
        break;
      }
    }
  }
  store.setKv(KNOWN_TITLES, Object.fromEntries(Object.entries(known).slice(-MOST_KEPT)));
  return known;
}

const Answer = z.object({
  events: z.array(
    z.object({
      n: z.number().int(),
      occasion: z.enum([...OCCASIONS, 'none']),
    }),
  ),
});
async function askAbout(dresser: Dresser, titles: string[]): Promise<KnownTitles> {
  const kinds = OCCASIONS.map(occasion => `${occasion} (${OCC[occasion].label.toLowerCase()})`);
  const answer = await ask(dresser, {
    what: 'calendar',
    model: 'read',
    maxTokens: 4000,
    schema: Answer,
    system: `These are titles from one person's calendar. For each, say which kind of clothes it asks for: ${kinds.join(', ')}. Use none when it does not change what they wear: tasks, calls, reminders, chores, things other people do, or anything unclear.`,
    text: quoted(
      'titles',
      titles.map((title, n) => `${n}. ${withoutPrivateParts(title)}`).join('\n'),
    ),
  });
  const learned: KnownTitles = Object.fromEntries(titles.map(title => [title, 0]));
  for (const { n, occasion } of answer.events) {
    if (titles[n] !== undefined && occasion !== 'none') {
      learned[titles[n]] = occasion;
    }
  }
  return learned;
}
