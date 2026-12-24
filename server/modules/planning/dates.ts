// Days and hours, on this server's clock and on the clock of another place.

const twoDigits = (value: number) => String(value).padStart(2, '0');
/** YYYY-MM-DD on this server's calendar. */
export const dayKey = (time: number | Date) => {
  const date = new Date(time);
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
};

/** The calendar and the clock of a place: the date as YYYY-MM-DD, the hour from 0 to 23. */
export function clockIn(timeZone: string) {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const hour = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' });
  return {
    dateOf: (time: number) => date.format(time),
    hourOf: (time: number) => +hour.format(time),
  };
}

/** The hours that count for how a day outside feels. */
export const isDaytime = (hour: number) => hour >= 9 && hour <= 21;
