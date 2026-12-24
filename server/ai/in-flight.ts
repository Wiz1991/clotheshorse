// OpenRouter sets money aside for every request that is running. With several at once it can answer 402 although there is credit, and says when to come back.
import { setTimeout as wait } from 'node:timers/promises';

export const IN_FLIGHT = 'in_flight_budget_exhausted';
const MOST_TRIES = 4;
const USUAL_WAIT = 2000;
/** Whoever is asked to wait longer than this is told that the service is busy. */
const LONGEST_WAIT = 20_000;

/** fetch(), but it comes back when OpenRouter says that others have to finish first. */
export const fetchInTurn: typeof fetch = async (target, options) => {
  for (let tries = 1; ; tries++) {
    const response = await fetch(target, options);
    if (tries === MOST_TRIES || !(await isInFlight(response))) {
      return response;
    }
    const pause = pauseBefore(response);
    if (pause > LONGEST_WAIT) {
      return response;
    }
    await response.body?.cancel();
    await wait(pause, undefined, { signal: options?.signal ?? undefined });
  }
};

async function isInFlight(response: Response) {
  if (response.status !== 402) {
    return false;
  }
  try {
    const { error } = (await response.clone().json()) as {
      error?: { metadata?: { reason?: unknown } };
    };
    return error?.metadata?.reason === IN_FLIGHT;
  } catch {
    return false;
  }
}
/** Retry-After is a number of seconds or a date. */
function pauseBefore(response: Response) {
  const header = response.headers.get('retry-after');
  if (!header) {
    return USUAL_WAIT;
  }
  const seconds = Number(header);
  const pause = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return Number.isFinite(pause) ? Math.max(0, pause) : USUAL_WAIT;
}
