// The number and the date of an order, as they stand in its text.
import { DAY } from '../../../shared/time.ts';

const NUMBER_AFTER_WORD =
  /(?:order|bestell(?:ung|nummer|-?nr)?|auftrag(?:snummer)?|commande|pedido|ordine|bestelling|beställning|receipt|zamówieni[ea]|paragon|faktur[ay]|beleg|rechnung|invoice|transaction)\s*(?:confirmation|bestätigung)?\s*(?:no|nr|number|nummer|numer|num(?:éro|ero)?|n[°º]|id|ref(?:erence)?|#)?\.?\s*[:#]*\s*#?([A-Z0-9][A-Z0-9-]{4,24})\b/gi;
const NUMBER_OF_ORDER =
  /num(?:éro|ero|ber)\s+de\s+(?:commande|pedido)\s*:?\s*([A-Z0-9][A-Z0-9-]{4,24})/i;

/** Order number: at least five characters with four digits in them. */
export function orderId(text: string): string | undefined {
  const oneLine = text.replace(/\s+/g, ' ');
  for (const [, number] of oneLine.matchAll(NUMBER_AFTER_WORD)) {
    const isDate = /^\d{1,2}-\d{1,2}-\d{2,4}$/.test(number);
    if (hasFourDigits(number) && !isDate) {
      return number.toUpperCase();
    }
  }
  const number = NUMBER_OF_ORDER.exec(oneLine)?.[1];
  return number && hasFourDigits(number) ? number.toUpperCase() : undefined;
}
const hasFourDigits = (text: string) => (text.match(/\d/g)?.length ?? 0) >= 4;

const LONGEST_AGO = 15 * 365 * DAY;
const MONTHS: [RegExp, number][] = [
  [/^(?:jan|sty)/, 0],
  [/^(?:f[eé][bv]|lut)/, 1],
  [/^m(?:ar|är|rz)/, 2],
  [/^(?:a(?:pr|vr|br)|kwi)/, 3],
  [/^ma[iygj]/, 4],
  [/^(?:jun|juin|giu|cze)/, 5],
  [/^(?:jul|juil|lug|lip)/, 6],
  [/^(?:aug|ao[uû]|ago|sie)/, 7],
  [/^(?:sep|set|wrz)/, 8],
  [/^(?:o[ck]t|ott|pa[zź])/, 9],
  [/^(?:nov|lis)/, 10],
  [/^(?:d[eéi][czs]|gru)/, 11],
];
const monthNamed = (word: string) =>
  MONTHS.find(([name]) => name.test(word.toLowerCase()))?.[1] ?? -1;

const ANY_DATE =
  /\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b|\b(\d{1,2})(?:st|nd|rd|th|\.)?\s+([a-zéûäąęńśź]{3,12})\.?,?\s+(\d{4})\b|\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi;

/** A date written in a receipt. Day before month, except when that is impossible. */
export function dateIn(text: string, now = Date.now()): number | undefined {
  /** Noon of that day, when it is a real one that a receipt can have. `month` counts from 0. */
  const dayAt = (year: number, month: number, day: number) => {
    const at = new Date(year < 100 ? 2000 + year : year, month, day, 12).getTime();
    const isReal = month >= 0 && month < 12 && day > 0 && day < 32;
    return isReal && at < now + DAY && at > now - LONGEST_AGO ? at : undefined;
  };
  const timeOf = (match: RegExpExecArray) => {
    const [, isoYear, isoMonth, isoDay, first, second, numberYear] = match;
    const [dayBefore, nameAfter, yearAfter, nameBefore, dayAfter, yearLast] = match.slice(7);
    if (isoYear) {
      return dayAt(+isoYear, +isoMonth - 1, +isoDay);
    }
    if (first) {
      return dayAt(+numberYear, +second - 1, +first) ?? dayAt(+numberYear, +first - 1, +second);
    }
    return dayBefore
      ? dayAt(+yearAfter, monthNamed(nameAfter), +dayBefore)
      : dayAt(+yearLast, monthNamed(nameBefore), +dayAfter);
  };
  for (const match of text.matchAll(ANY_DATE)) {
    const at = timeOf(match);
    if (at) {
      return at;
    }
  }
}
