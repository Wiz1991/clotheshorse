// How somebody travels: sweat, laundry on the way, luggage, weather, and what stays at home.

import { REFS, refsIn } from './dates.ts';
import { isFiller } from './fillers.ts';
import { type Reading, STOP, take } from './reading.ts';

function readSweat(reading: Reading) {
  const { now, said } = reading;
  take(
    reading,
    `(?:i\\s+)?(?:won't|will not|don't|do not)\\s+(?:really\\s+)?sweat(?:\\s+much|\\s+a lot)?(?:\\s+(${REFS}))?`,
    (_, days) => {
      said.sweat.push({ much: 0, on: refsIn(days, now) });
    },
  );
  take(
    reading,
    `(?:(${REFS})\\s+)?(?:(?:i|we|it|i'll|we'll|it'll|will|might|may|could|be|am|is|get|going to|usually|probably)\\s+)*(?:(very|really|quite|a bit|a little)\\s+)?sweat(?:y|ing)?(?:\\s+(a lot|lots|loads|heavily|much|a bit|a little|some))?(?:\\s+(${REFS}))?`,
    (_, daysBefore, how, amount, daysAfter) => {
      const isALot = /very|really|lot|load|heav|much/i.test(`${how} ${amount}`);
      said.sweat.push({ much: isALot ? 2 : 1, on: refsIn(daysBefore ?? daysAfter, now) });
    },
  );
}
function readLaundry(reading: Reading) {
  const { now, said } = reading;
  take(
    reading,
    "(?:(?:i|we)\\s+)?(?:can't|cannot|can not|won't|no)\\s+(?:do\\s+)?(?:any\\s+)?(?:wash(?:ing)?|laundry)(?:\\s+(?:clothes|things|there|anything))*",
    () => {
      said.wash = 'never';
    },
  );
  take(
    reading,
    `(?:(?:i|we|there(?:'s| is)|can|could|will|i'll|we'll|able to|do|have|a|the|with|use)\\s+)*(?:wash(?:ing)?(?:\\s+machine)?|laundry)(?:\\s+(?:clothes|things|there|on the way|the clothes|my clothes))*(?:\\s+(${REFS}))?`,
    (_, days) => {
      said.wash = refsIn(days, now) ?? 'once';
    },
  );
}
function readBag(reading: Reading) {
  const { said } = reading;
  take(
    reading,
    '(?:only\\s+|just\\s+|with\\s+)*(?:a\\s+)?(?:hand|cabin|carry-?\\s?on)(?:\\s+(?:luggage|baggage|bag|case))?(?:\\s+only)?|travell?ing light|pack(?:ing)? light',
    () => {
      said.bag = 'hand';
    },
  );
  take(
    reading,
    '(?:with\\s+)?(?:a\\s+)?(?:checked|big|hold)\\s+(?:bag|luggage|baggage|suitcase)',
    () => {
      said.bag = 'any';
    },
  );
}
function readWeather(reading: Reading) {
  const { said } = reading;
  take(reading, '(minus\\s+|-)?(\\d{1,2})\\s?(?:°\\s?c?|degrees|celsius)', (_, minus, degrees) => {
    said.temp = Number(degrees) * (minus ? -1 : 1);
  });
  take(
    reading,
    "(?:it\\s+will\\s+|it'll\\s+|it\\s+might\\s+)?(rain(?:y|ing)?|be dry|no rain)",
    (_, weather) => {
      said.rain = /^rain/i.test(weather!);
    },
  );
}
function readLeftOut(reading: Reading) {
  const { said } = reading;
  take(
    reading,
    '(?:(?:an?)\\s+)?(?:other|another|different|new)\\s+(?:outfits?|clothes)|something else|shuffle',
    () => {
      said.another = true;
    },
  );
  take(
    reading,
    `(?:no|without|not|leave out|skip|don't (?:want|pack|take|bring)|do not (?:want|pack|take))\\s+((?:the|my|any)\\s+)?([a-z][a-z' -]*?)((?:\\s+(?:and|or)\\s+(?:no|the|my|any)\\s+[a-z][a-z' -]*?)*)(?=\\s*(?:[,.;${STOP}]|\\band\\b|\\bon\\b|\\bbut\\b|$))`,
    (_, _article, first, more) => {
      if (!first || isFiller(first.toLowerCase())) {
        return false;
      }
      const others = (more ?? '').split(/\s+(?:and|or)\s+(?:no|the|my|any)\s+/i).filter(Boolean);
      said.not.push(...[first, ...others].map(words => words.trim()));
    },
  );
}

/** The order matters: "no washing" is about laundry before "no ..." is about clothes. */
export function readLuggage(reading: Reading) {
  readSweat(reading);
  readLaundry(reading);
  readBag(reading);
  readWeather(reading);
  readLeftOut(reading);
}
