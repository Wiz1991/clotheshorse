// Waiting for work that a request leaves behind. Counts its own turns, so it also ends while the clock of the test stands still.
const TURN = 40;

export const pause = (milliseconds: number) =>
  new Promise<void>(resolve => setTimeout(resolve, milliseconds));

/** Waits until something is so, for eight seconds at most. */
export async function until(isSo: () => unknown) {
  for (let turn = 0; turn < 8000 / TURN; turn++) {
    if (await isSo()) {
      return;
    }
    await pause(TURN);
  }
  throw new Error('It did not happen');
}
