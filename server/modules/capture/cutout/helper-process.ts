// The helper process itself: takes one photo after the other and sends the answers back. Started by ../cutout.ts.
import sharp from 'sharp';
import type { Cutout } from './render.ts';
import { work } from './work.ts';

export interface Ask {
  id: number;
  photo: Uint8Array;
}
export interface Reply {
  id: number;
  ok?: Cutout;
  error?: string;
}

async function answer({ id, photo }: Ask): Promise<Reply> {
  try {
    return { id, ok: await work(photo) };
  } catch (e) {
    return { id, error: String((e as Error)?.message ?? e) };
  }
}

sharp.cache(false);
sharp.concurrency(2);
let queue = Promise.resolve();
process.on('disconnect', () => process.exit(0));
process.on('message', (ask: Ask) => {
  queue = queue.then(async () => {
    const reply = await answer(ask);
    process.send!(reply);
  });
});
