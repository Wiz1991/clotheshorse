// On which day to wash, so that something is clean in time.
import { describe, expect, it } from 'vitest';
import { DAY, HOUR, washOn } from '../../../shared/logic.ts';

const [SUNDAY, MONDAY, TUESDAY, , THURSDAY, , SATURDAY] = [0, 1, 2, 3, 4, 5, 6];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Days after Sunday 20 December. */
const at = (day: number, hour: number) => new Date(2026, 11, 20 + day, hour).getTime();
const MONDAY_MORNING = at(1, 10);
const THURSDAY_MORNING = at(4, 9);
const THURSDAY_EVENING = at(4, 18);
const FRIDAY_EVENING = at(5, 18);

/** Weekday and hour. */
const dayAndHour = (time?: number) => {
  const date = new Date(time!);
  return [date.getDay(), date.getHours()];
};

describe('the day to wash', () => {
  it('is not advised to somebody who washes on any day', () => {
    expect(washOn(FRIDAY_EVENING, MONDAY_MORNING)).toBeUndefined();
  });

  it.each([
    ['Friday evening', FRIDAY_EVENING, [TUESDAY, THURSDAY], THURSDAY],
    ['Thursday evening', THURSDAY_EVENING, [TUESDAY, THURSDAY], THURSDAY],
    ['Thursday morning', THURSDAY_MORNING, [TUESDAY, THURSDAY], TUESDAY],
    ['Tuesday next week', at(9, 12), [SUNDAY], SUNDAY],
  ])('is the last one that is early enough for %s', (_, deadline, washDays, expected) => {
    expect(dayAndHour(washOn(deadline, MONDAY_MORNING, washDays))).toEqual([expected, 9]);
  });

  it.each([
    ['none is early enough', FRIDAY_EVENING, [SUNDAY]],
    ['today is the last one', FRIDAY_EVENING, [MONDAY, SATURDAY]],
    ['it is late already', at(0, 18), [TUESDAY]],
  ])('is now when %s', (_, deadline, washDays) => {
    expect(washOn(deadline, MONDAY_MORNING, washDays)).toBe(MONDAY_MORNING);
  });

  it('is never later than the deadline, whatever the days', () => {
    for (let hours = 0; hours < 7 * 24; hours += 5) {
      // each bit of the number is one day of the week
      for (let chosen = 1; chosen < 127; chosen += 7) {
        const washDays = EVERY_DAY.filter(day => (chosen >> day) & 1);
        const deadline = MONDAY_MORNING + hours * HOUR;

        const day = washOn(deadline, MONDAY_MORNING, washDays)!;

        expect(day).toBeGreaterThanOrEqual(MONDAY_MORNING);
        if (day > MONDAY_MORNING) {
          expect(day).toBeLessThan(deadline);
          expect(washDays).toContain(new Date(day).getDay());
          expect(deadline - day).toBeLessThan(8 * DAY);
        }
      }
    }
  });
});
