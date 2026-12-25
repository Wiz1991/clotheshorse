import { mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { pause } from './time.ts';

/** Cutting a garment out needs 1.5 GB and all processors for some seconds. More than two at once on one computer slow each other down to minutes. */
const TURNS = Number(process.env.E2E_HEAVY ?? 2);

/** Waits until it may do heavy work, and gives what ends that turn. A turn is a folder, because the tests run in several processes. */
export async function waitForTurn() {
  for (;;) {
    for (let turn = 0; turn < TURNS; turn++) {
      const folder = join(process.env.E2E_SLOTS!, String(turn));
      try {
        mkdirSync(folder);
        return () => rmdirSync(folder);
      } catch {
        // taken
      }
    }
    await pause(250);
  }
}
