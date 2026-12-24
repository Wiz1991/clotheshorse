// "Something for dinner on Friday, it will be cold": which style, when, and how warm. Rules first, a model only when they find no style.
import { z } from 'zod';
import { eventIn, OCC, OCCASIONS, parseAsk } from '../../../shared/logic.ts';
import type { Occasion } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';

const FEELS = { freezing: -3, cold: 4, cool: 11, mild: 16, warm: 22, hot: 29 } as const;
const Answer = z.object({
  occasion: z.enum(OCCASIONS as [Occasion, ...Occasion[]]).nullable(),
  dayOffset: z.number().int().nullable(),
  hour: z.number().int().nullable(),
  feel: z.enum(Object.keys(FEELS) as [keyof typeof FEELS]).nullable(),
});
type Answer = z.infer<typeof Answer>;

export async function understandRequest(dresser: Dresser, text: string) {
  const now = Date.now();
  const parsed = parseAsk(text, now);
  let { occ, at } = parsed;
  let temp = temperatureIn(text);
  if (!occ && hasAI()) {
    try {
      const answer = await askModel(dresser, text, now);
      occ = answer.occasion;
      at ??= timeFrom(answer, text, now);
      if (answer.feel) {
        temp ??= FEELS[answer.feel];
      }
    } catch (error) {
      // the rules' answer is still an answer
      dresser.log.warn({ err: (error as Error).message }, 'ask');
    }
  }
  return { occ, at, title: parsed.title, ...(temp !== undefined && { temp }) };
}

/** "12 degrees", "-3°": only when it is clearly a temperature. */
function temperatureIn(text: string): number | undefined {
  const match = /(?<![\d:])(-|minus )?(\d{1,2})\s?(?:°\s?c?|degrees|deg\b|celsius)/i.exec(text);
  if (!match) {
    return undefined;
  }
  const [, minus, digits] = match;
  const degrees = +digits * (minus ? -1 : 1);
  return degrees >= -40 && degrees <= 50 ? degrees : undefined;
}

function askModel(dresser: Dresser, text: string, now: number) {
  const date = new Date(now);
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const styles = OCCASIONS.map(occasion => `${occasion} (${OCC[occasion].label.toLowerCase()})`);
  return ask(dresser, {
    what: 'ask',
    model: 'read',
    maxTokens: 1500,
    schema: Answer,
    system: `Someone asks what to wear. Say which occasion fits best: ${styles.join(', ')}. dayOffset is days from today, hour is 0 to 23. Null for anything they did not say.`,
    text: `Now it is ${weekday}, ${date.getHours()}:00.\n${quoted('request', text)}`,
  });
}

/** Null when the model names neither a day nor an hour, or a day that makes no sense. */
function timeFrom({ dayOffset, hour }: Answer, text: string, now: number): number | null {
  const daysAhead = dayOffset ?? 0;
  if ((dayOffset === null && hour === null) || daysAhead < 0 || daysAhead > 365) {
    return null;
  }
  const isHour = hour !== null && hour >= 0 && hour <= 23;
  const date = new Date(now);
  date.setDate(date.getDate() + daysAhead);
  date.setHours(isHour ? hour : usualHour(text), 0, 0, 0);
  return Math.max(date.getTime(), now);
}
function usualHour(text: string) {
  const event = eventIn(text);
  if (event === 'date' || event === 'evening') {
    return 19;
  }
  return event === 'work' ? 9 : 11;
}
