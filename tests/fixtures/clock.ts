// Moments in the week of the tests. It starts on Tuesday 22 December 2026, the day of NOW.

/** Days from that Tuesday. Add 7 for the week after. */
export const TUESDAY = 0;
export const WEDNESDAY = 1;
export const THURSDAY = 2;
export const FRIDAY = 3;
export const SATURDAY = 4;
export const SUNDAY = 5;

export const onDay = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, 22 + day, hour, minute).getTime();
