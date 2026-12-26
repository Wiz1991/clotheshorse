// The microphone of the assistant. The recording is read from the request into memory and forgotten with the answer.

import type { Module } from '../../core/context.ts';
import { limited } from '../../core/route-options.ts';
import { Fail } from '../../core/store.ts';
import { hear } from './voice.ts';

/** Two minutes of speech are far below this. */
const MOST = 5 * 1024 * 1024;
export const voice: Module = r => {
  r.app.post('/api/voice', limited(30), async req => {
    const f = req.isMultipart()
      ? await req.file({ limits: { fileSize: MOST, files: 1 } })
      : undefined;
    if (!f) {
      throw new Fail(400, 'no_file', 'Nothing was recorded.');
    }
    const sound = await f.toBuffer();
    const languages = (req.headers['accept-language'] ?? '')
      .split(',')
      .map(one => one.split(';')[0].trim())
      .filter(tag => /^[a-z]{2,3}(-|$)/i.test(tag));
    return { data: await hear(r, sound, languages) };
  });
};
