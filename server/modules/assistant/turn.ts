// What everything around the assistant shares: one answer in the making, small words, and the shape of its tools.
import { type Tool, type ToolSet, tool } from 'ai';
import { z } from 'zod';
import { DAY, OCCASIONS } from '../../../shared/logic.ts';
import type { Deed } from '../../../shared/orders.ts';
import type {
  ChatAsk,
  ChatCard,
  ChatDone,
  ChatMessage,
  Occasion,
  State,
} from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import type { Place } from '../planning/weather.ts';

const F = (t: number, o: Intl.DateTimeFormatOptions) =>
  new Date(t).toLocaleDateString('en-GB', o).replace(',', '');
const pad = (n: number) => String(n).padStart(2, '0');
export const long = (t: number) =>
    F(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  short = (t: number) => F(t, { weekday: 'short', day: 'numeric', month: 'short' }),
  wd = (t: number) => F(t, { weekday: 'short' }),
  clock = (t: number) =>
    new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const list = (a: string[]) =>
    a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1),
  iso = (t: number) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
/** What was not understood, in the words of the person. */
export const quote = (a: string[], what = 'Not understood') =>
  a.length ? `${what}: ${list(a.map(x => `“${x.slice(0, 60)}”`))}.` : '';

export interface Turn {
  r: Dresser /** what is being done right now, for the screen */;
  step: (text: string) => void;
  card: (c: ChatCard) => void;
  done: (
    d: Omit<ChatDone, 'at'>,
  ) => void /** pictures to tap; the deed waits on the server until then */;
  ask: (a: ChatAsk, deed: Deed) => void;
  /** what the person writes about: a trip, an event or a garment */
  about?: string;
  /** the page that is open, one word */
  page?: string;
  /** the last message of the person, in their own words */
  message: string;
  /** places looked up in this turn */
  found: Map<string, Place>;
  deleted: number;
}
export const state = (t: Turn): State => t.r.store.state('owner');
/** A set of tools for one part of the app. The assistant has all of them, see KITS in chat.ts. */
export type Kit = (t: Turn) => ToolSet;
/** A tool that answers with facts or with what went wrong, in a few words the model can act on. Anything unexpected stays in the log, without what was said. */
export const make = <S extends z.ZodType>(
  t: Turn,
  description: string,
  inputSchema: S,
  fn: (i: z.output<S>) => unknown,
): Tool =>
  tool({
    description,
    inputSchema: inputSchema as z.ZodType,
    execute: async (i: unknown) => {
      try {
        return await fn(i as z.output<S>);
      } catch (e) {
        if (e instanceof Fail) {
          return { error: e.message };
        }
        t.r.log.error({ err: (e as Error).name }, 'chat tool');
        return { error: 'That did not work.' };
      }
    },
  }) as Tool;
/** Some services send null for everything that is not meant. */
export const nil = <T extends z.ZodType>(x: T) => x.nullish(),
  text = (n: number) => z.string().max(n),
  style = z.enum(OCCASIONS as [Occasion, ...Occasion[]]);
export const day = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe('YYYY-MM-DD'),
  hour = z
    .string()
    .regex(/^\d{1,2}:\d{2}$/)
    .describe('HH:MM');
export const at = (d: string, t = '08:00') => {
  const [y, m, n] = d.split('-').map(Number);
  const [h, i] = t.split(':').map(Number);
  const x = new Date(y, m - 1, n, h, i);
  return x.getMonth() === m - 1 && h < 24 && i < 60 ? x.getTime() : NaN;
};
export const usable = (t: number, now: number, what: string) => {
  if (!Number.isFinite(t)) {
    throw new Fail(400, 'invalid', `${what} is not a date.`);
  }
  if (t < now - 400 * DAY || t > now + 800 * DAY) {
    throw new Fail(400, 'invalid', `${what} is too far away.`);
  }
  return t;
};
/** The words of a message, without its cards. */
export const wordsOf = (m: ChatMessage) =>
  m.parts
    .flatMap(p => (p.type === 'text' ? [p.text] : []))
    .join('\n')
    .trim();
