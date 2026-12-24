// A few things at a time: going through a list, and waiting for a free place.

/** Runs through a list, a few at a time. The first error stops it, and is thrown once nothing is running any more. */
export async function each<T>(
  items: Iterable<T>,
  atOnce: number,
  work: (item: T) => Promise<unknown>,
) {
  const iterator = items[Symbol.iterator]();
  let hasFailed = false;
  const worker = async () => {
    for (let next = iterator.next(); !next.done && !hasFailed; next = iterator.next()) {
      try {
        await work(next.value);
      } catch (error) {
        hasFailed = true;
        throw error;
      }
    }
  };
  const ends = await Promise.allSettled(Array.from({ length: atOnce }, worker));
  const failed = ends.find(end => end.status === 'rejected');
  if (failed) {
    throw failed.reason;
  }
}

/** Gives a function that runs at most this many at the same time. The others wait in line. */
export function gate(atOnce: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (running >= atOnce) {
      await new Promise<void>(resolve => waiting.push(resolve));
    } else {
      running++;
    }
    try {
      return await work();
    } finally {
      // the place goes straight to the next in line, so `running` only falls when nobody waits
      const letIn = waiting.shift();
      if (letIn) {
        letIn();
      } else {
        running--;
      }
    }
  };
}
