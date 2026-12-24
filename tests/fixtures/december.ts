// The clock of a test. Only Date is replaced: timers run on, so the server goes on working.
import { afterEach, vi } from 'vitest';

/** A moment in December 2026. The 22nd is a Tuesday, and days after the 31st run on into January. */
export const december = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).getTime();

/** Stops the clock at this moment until the end of the test, or moves it there. */
export const setClock = (time: number) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(time);
};

afterEach(() => {
  vi.useRealTimers();
});
