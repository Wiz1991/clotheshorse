// Counting days by the calendar, so that a change of the clocks in between does not matter.
import { DAY } from '../../../../shared/logic.ts';

export const plusDays = (time: number, days: number) => {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  return date.getTime();
};
const noonOf = (time: number) => new Date(time).setHours(12, 0, 0, 0);
export const daysBetween = (from: number, to: number) =>
  Math.round((noonOf(to) - noonOf(from)) / DAY);
