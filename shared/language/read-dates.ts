// When a trip is and how long it lasts.
import { DAY } from '../time.ts';
import { addDays, DATE, dateFrom, daysInclusive, endOf, MON, monthIn } from './dates.ts';
import { NUMBER, numberOf, type Reading, take } from './reading.ts';

const LONGEST = 60;

function setSpan({ said }: Reading, from: number, to: number) {
  said.from = from;
  said.days = Math.max(1, Math.min(LONGEST, daysInclusive(from, to)));
}
/** Says false when this is no span of days. */
function takeSpan(reading: Reading, start: string, end: string) {
  const month = monthIn(end) ?? monthIn(start) ?? reading.month;
  const from = dateFrom(start, reading.now, month);
  if (!from) {
    return false;
  }
  // "30th of January to 2nd": the end may be in the month after
  const isSameMonth = month !== undefined && new Date(from).getMonth() === month;
  const to = dateFrom(end, addDays(from, 1), monthIn(end) ?? (isSameMonth ? month : undefined));
  if (!to || to - from > LONGEST * DAY) {
    return false;
  }
  setSpan(reading, from, to);
}

/** "in January", "Friday to Sunday", "3 - 7 January", "next weekend". */
export function readSpans(reading: Reading) {
  const { now, said } = reading;
  take(reading, `(?:in|during)\\s+(${MON})(?!\\s*\\d)`, (_, month) => {
    reading.month = monthIn(month);
  });
  take(
    reading,
    `(?:from\\s+)?(${DATE})\\s*(?:to|until|till|through|-|–|—)\\s*(${DATE})`,
    (_, start, end) => takeSpan(reading, start!, end!),
  );
  take(
    reading,
    `(?:from\\s+)?(${MON})\\s+(\\d{1,2})\\s*(?:to|until|till|-|–|—)\\s*(\\d{1,2})`,
    (_, month, start, end) => takeSpan(reading, `${start} ${month}`, `${end} ${month}`),
  );
  take(
    reading,
    `(?:from\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:to|until|till|-|–|—)\\s*(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MON})`,
    (_, start, end, month) => takeSpan(reading, `${start} ${month}`, `${end} ${month}`),
  );
  take(
    reading,
    'from\\s+(?:the\\s+)?(\\d{1,2})\\s+(?:to|until|till)\\s+(?:the\\s+)?(\\d{1,2})',
    (_, start, end) => takeSpan(reading, `${start}th`, `${end}th`),
  );
  take(reading, `(this|next|the|on the)\\s+(?:coming\\s+)?weekend`, (_, which) => {
    const next = dateFrom('saturday', now)!;
    const isAfterNext = which?.toLowerCase() === 'next' && next - now < 5 * DAY;
    const saturday = isAfterNext ? addDays(next, 7) : next;
    setSpan(reading, saturday, addDays(saturday, 1));
    said.trip ||= !said.occ;
  });
}

/** "2 days longer", "until Sunday", "for 4 nights", "a long weekend". */
function readLength(reading: Reading) {
  const { said } = reading;
  take(
    reading,
    `(?:(?:make it|stay|stays)\\s+)?(${NUMBER})\\s+(?:more\\s+)?(?:days?|nights?)\\s*(longer|more|extra|shorter|less|fewer)?`,
    (all, count, change) => {
      const way = change ?? (/\bmore\b/i.test(all!) ? 'more' : '');
      if (!way) {
        return false;
      }
      said.longer = numberOf(count)! * (/^(short|less|few)/i.test(way) ? -1 : 1);
    },
  );
  take(reading, `(?:until|till|back on|back)\\s+(${DATE})`, (_, end) => {
    said.until = end;
  });
  take(
    reading,
    `(?:for\\s+)?(${NUMBER})\\s+(days?|nights?|weeks?)(?:\\s+trip)?`,
    (_, count, unit) => {
      if (!said.days) {
        said.days = Math.min(LONGEST, daysIn(numberOf(count)!, unit!.toLowerCase()));
      }
    },
  );
  take(reading, `(?:a\\s+)?long weekend`, () => {
    said.days ??= 4;
    said.trip = true;
  });
  take(reading, '(?:a\\s+)?weekend', () => {
    said.days ??= 2;
    said.trip = true;
  });
}
function daysIn(count: number, unit: string) {
  if (unit.startsWith('week')) {
    return count * 7;
  }
  return unit.startsWith('night') ? count + 1 : count;
}

/** How long, and a start alone: "on Friday morning". */
export function readLengthAndStart(reading: Reading) {
  const { now, said } = reading;
  readLength(reading);
  take(
    reading,
    `(?:from\\s+|on\\s+|starting\\s+|leaving\\s+)?(${DATE})(?:\\s+(?:morning|afternoon|evening|night))?`,
    (_, start) => {
      // the month may have no such day
      const date = dateFrom(start!, now, reading.month) ?? dateFrom(start!, now);
      if (said.from || !date) {
        return false;
      }
      said.from = date;
    },
  );
  // the time of day was read already
  take(
    reading,
    '(?:at\\s+|around\\s+)?\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)|(?:at|around)\\s+\\d{1,2}(?::\\d{2})?|\\d{1,2}:\\d{2}|tonight',
    () => {},
  );
  const days = said.until && said.from && endOf(said.until, said.from);
  if (days) {
    said.days = days;
  }
}
