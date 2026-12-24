const perMinute = (max: number) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } });

/** For requests that open pages or start work. */
export const LIMITED = perMinute(60);
/** For requests that try a password. */
export const STRICTLY_LIMITED = perMinute(10);
