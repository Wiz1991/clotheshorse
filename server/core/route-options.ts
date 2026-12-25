// What a route may say about itself.

/** So many requests from one address in that many minutes. */
export const limited = (max: number, minutes = 1) => ({
  config: { rateLimit: { max, timeWindow: `${minutes} minute${minutes === 1 ? '' : 's'}` } },
});

/** For a route that a tablet on the wall may use as well. */
export const ALSO_TABLETS = { config: { tablet: true } };
