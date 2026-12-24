// What people write about trips and events, read by rules. Used where this deployment has no AI, and it only claims to know what it found: everything else comes back in `rest`.

import { readActivities } from './language/activities.ts';
import { parseAsk } from './language/ask.ts';
import { MONTHS } from './language/dates.ts';
import { readLengthAndStart, readSpans } from './language/read-dates.ts';
import { readLuggage } from './language/read-luggage.ts';
import { readPlace } from './language/read-place.ts';
import type { Reading } from './language/reading.ts';
import type { Said } from './language/said.ts';

/** "2027-01-05", "12/01" and "3." become dates like the others. The day comes first, unless it cannot be one. */
const withDatesSpelled = (text: string) =>
  text
    .replace(
      /\b\d{4}-(\d{2})-(\d{2})\b/g,
      (_, month, day) => `${Number(day)} ${MONTHS[Number(month) - 1] ?? ''}`,
    )
    .replace(
      /\b(\d{1,2})[/.](\d{1,2})\.?(?:[/.]?\d{4}|[/.]\d{2})?(?![\d:%°])/g,
      (all, first, second) => {
        const [day, month] =
          Number(second) > 12 ? [Number(second), Number(first)] : [Number(first), Number(second)];
        const isDate = month > 0 && month < 13 && day > 0 && day < 32;
        return isDate ? `${day} ${MONTHS[month - 1]}` : all;
      },
    )
    .replace(/\b(\d{1,2})\.(?=\s*(?:-|–|to|until|\p{L}{3}))/gu, '$1');

const SAYS_TIME = /\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\bat\s+\d{1,2}(:\d{2})?\b|\b\d{1,2}:\d{2}\b/i;
const SAYS_TRIP =
  /\b(trip|travel\w*|holidays?|vacation|fly(ing)?|flight|away|visit(ing)?|going to|off to)\b/i;

/** "Delete it" drops the trip, "remove the jeans" leaves them at home. Says whether that was all. */
function readRemoval({ text, said }: Reading): boolean {
  if (!/^\s*(delete|remove|cancel|scrap)\b/i.test(text)) {
    return false;
  }
  const what = text.replace(/^\s*(delete|remove|cancel|scrap)\s+/i, '').trim();
  if (!what || /^(it|this|that|the (trip|event)|everything|all)\b/i.test(what)) {
    said.drop = true;
  } else {
    said.not.push(what.replace(/^(the|my|any)\s+/i, '').replace(/[.!]+$/, ''));
  }
  return true;
}

export function read(written: string, now = Date.now()): Said {
  const text = withDatesSpelled(written);
  const { occ, at, title } = parseAsk(text, now);
  const said: Said = {
    trip: false,
    doing: [],
    sweat: [],
    not: [],
    occ,
    at,
    clock: SAYS_TIME.test(text),
    title,
    rest: [],
  };
  const words = text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const reading: Reading = { text: ` ${words} `, now, said };
  if (readRemoval(reading)) {
    return said;
  }
  readSpans(reading);
  readLuggage(reading);
  readActivities(reading);
  readLengthAndStart(reading);
  if (SAYS_TRIP.test(reading.text) || (said.days ?? 0) > 1) {
    said.trip = true;
  }
  readPlace(reading);
  return said;
}
