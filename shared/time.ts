// Moments and days, in local time.

export const HOUR = 36e5;
export const DAY = 864e5;

const noonOf = (time: number) => new Date(time).setHours(12, 0, 0, 0);
/** How many days `time` is after `from`, by the calendar. */
export const daysBetween = (from: number, time: number) =>
  Math.round((noonOf(time) - noonOf(from)) / DAY);

export const dayName = (time: number, now = Date.now()) => {
  const daysAhead = daysBetween(now, time);
  if (daysAhead <= 0) {
    return 'today';
  }
  if (daysAhead === 1) {
    return 'tomorrow';
  }
  return new Date(time)
    .toLocaleDateString('en-GB', {
      weekday: 'short',
      ...(daysAhead > 6 && { day: 'numeric', month: 'short' }),
    })
    .replace(',', '');
};

/** The day turns at 04:00, so a late night still belongs to the evening before. */
export const wday = (time: number) => new Date(time - 4 * HOUR).toDateString();
/** Clothes come off at the end of the day. The day turns at 04:00. */
export const dayEnd = (time: number) => new Date(time - 4 * HOUR).setHours(28, 0, 0, 0);
