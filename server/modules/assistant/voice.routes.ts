// The microphone of the assistant. The recording is read from the request into memory and forgotten with the answer.
import type { Module } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { hear } from './voice.ts';

/** Two minutes of speech are far below this. */
const MOST = 5 * 1024 * 1024;
export const voice: Module = r => {
  r.app.post(
    '/api/voice',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async req => {
      const f = req.isMultipart()
        ? await req.file({ limits: { fileSize: MOST, files: 1 } })
        : undefined;
      if (!f) {
        throw new Fail(400, 'no_file', 'Nothing was recorded.');
      }
      const sound = await f.toBuffer();
      const s = Number((f.fields.seconds as { value?: string } | undefined)?.value);
      return { data: { text: await hear(r, sound, Number.isFinite(s) ? s : undefined) } };
    },
  );
};
