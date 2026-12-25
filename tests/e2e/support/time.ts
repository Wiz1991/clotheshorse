export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const pause = (milliseconds: number) =>
  new Promise<void>(resolve => setTimeout(resolve, milliseconds));

/** A time zone in which it is this hour now. The suites run at noon whenever they are started: in the evening and at night some screens show something else on purpose. */
export function zoneAt(hour: number) {
  let offset = hour - new Date().getUTCHours();
  if (offset < -12) {
    offset += 24;
  }
  if (offset > 14) {
    offset -= 24;
  }
  if (offset === 0) {
    return 'UTC';
  }
  // these names count the other way round
  const sign = offset > 0 ? '-' : '+';
  return `Etc/GMT${sign}${Math.abs(offset)}`;
}

/** The zone that the server, the browsers and the scenarios share. playwright.config.ts sets it. */
export const testZone = () => process.env.E2E_TZ ?? 'Europe/London';
