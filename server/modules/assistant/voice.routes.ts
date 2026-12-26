// The microphone and the voice of the assistant. The recording is read from the request into memory and forgotten with the answer.

import { z } from 'zod';
import type { Module } from '../../core/context.ts';
import { limited } from '../../core/route-options.ts';
import { Fail } from '../../core/store.ts';
import { hasReadingVoice } from './reading-voice/model.ts';
import { readOut, wakeReadingVoice } from './reading-voice.ts';
import { hear } from './voice.ts';

/** Two minutes of speech are far below this. */
const MOST = 5 * 1024 * 1024;
/** One sentence, or a part of a long one. */
const Sentence = z.object({
  text: z.string().trim().min(1).max(600),
  language: z.string().max(20).default('en'),
});
export const voice: Module = r => {
  r.app.post('/api/voice', limited(30), async req => {
    const f = req.isMultipart()
      ? await req.file({ limits: { fileSize: MOST, files: 1 } })
      : undefined;
    if (!f) {
      throw new Fail(400, 'no_file', 'Nothing was recorded.');
    }
    wakeReadingVoice();
    const sound = await f.toBuffer();
    const languages = (req.headers['accept-language'] ?? '')
      .split(',')
      .map(one => one.split(';')[0].trim())
      .filter(tag => /^[a-z]{2,3}(-|$)/i.test(tag));
    return { data: await hear(r, sound, languages) };
  });

  r.app.post('/api/say', limited(120), async (request, reply) => {
    if (!hasReadingVoice()) {
      throw new Fail(409, 'no_voice', 'This server has no voice.');
    }
    const sentence = Sentence.safeParse(request.body);
    if (!sentence.success) {
      throw new Fail(400, 'text', 'There is nothing to say.');
    }
    // told to be quiet, the page gives up what it waits for
    const isWanted = () => !reply.raw.destroyed;
    const sound = await readOut(sentence.data, isWanted).catch(error => {
      r.log.error({ err: (error as Error).message }, 'reading voice');
      throw new Fail(502, 'voice_down', 'The voice does not work right now.');
    });
    return reply
      .type('audio/wav')
      .header('cache-control', 'no-store')
      .send(sound && Buffer.from(sound));
  });
};
