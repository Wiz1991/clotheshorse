// Speaking: who turns it into words, what is sent, that nothing of it stays, and when the microphone stops by itself.

import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, test } from 'vitest';
import { voice as choose } from '../../../server/ai/services.ts';
import type { Dresser } from '../../../server/core/context.ts';
import { soundKind } from '../../../server/modules/assistant/voice.ts';
import { SpeechDetector } from '../../../web/src/features/assistant/record-speech.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
let ai: FakeAI;
let logged: string[] = [];
const keep = { ...process.env };
const WEBM = Buffer.concat([
  Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
  Buffer.from('a voice that nobody else should hear '.repeat(40)),
]);
const MP4 = Buffer.concat([
  Buffer.from([0, 0, 0, 24]),
  Buffer.from('ftypM4A isomiso2 '),
  Buffer.alloc(900, 7),
]);
const send = async (
  sound: Buffer,
  type = 'audio/webm',
  name = 'speech.webm',
  languages = 'en-GB,en;q=0.9',
) => {
  const b = 'xxx';
  const x = await r.app.inject({
    method: 'POST',
    url: '/api/voice',
    headers: {
      'x-dresser': '1',
      cookie,
      'accept-language': languages,
      'content-type': `multipart/form-data; boundary=${b}`,
    },
    payload: Buffer.concat([
      Buffer.from(
        `--${b}\r\ncontent-disposition: form-data; name="seconds"\r\n\r\n4\r\n--${b}\r\ncontent-disposition: form-data; name="sound"; filename="${name}"\r\ncontent-type: ${type}\r\n\r\n`,
      ),
      sound,
      Buffer.from(`\r\n--${b}--\r\n`),
    ]),
  });
  return { status: x.statusCode, body: x.json() };
};
const files = (d: string): string[] =>
  readdirSync(d).flatMap(f =>
    statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)],
  );
beforeAll(async () => {
  ai = await startFakeAI();
});
afterAll(() => ai.close());
beforeEach(async () => {
  for (const k of [
    'VOICE_PROVIDER',
    'VOICE_MODEL',
    'OPENAI_API_KEY',
    'GEMINI_API_KEY',
    'ANTHROPIC_API_KEY',
    'OPENROUTER_API_KEY',
    'AI_PROVIDER',
    'AI_BASE_URL',
    'AI_MODEL',
  ]) {
    delete process.env[k];
  }
  Object.assign(process.env, ai.env);
  ai.heard.length = 0;
  ai.odd.length = 0;
  ai.speech = '  I am wearing the Uniqlo\n sweatpants ';
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  const { build } = await import('../../../server/app.ts');
  const [{ core }, { voice }] = await Promise.all([
    import('../../../server/modules/wardrobe/wardrobe.routes.ts'),
    import('../../../server/modules/assistant/voice.routes.ts'),
  ]);
  r = await build({ dir, quiet: true, modules: [core, voice] });
  logged = [];
  for (const k of ['info', 'warn', 'error'] as const) {
    const was = r.log[k].bind(r.log);
    (r.log as any)[k] = (...a: any[]) => {
      logged.push(JSON.stringify(a));
      return (was as any)(...a);
    };
  }
  cookie = await signIn(r);
  await r.app.inject({ method: 'POST', url: '/api/sample', headers: { 'x-dresser': '1', cookie } });
});
afterEach(async () => {
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});
const can = async () => (await r.app.inject({ url: '/api/state', headers: { cookie } })).json().can;

test.each([
  ['openai', 'OPENAI_API_KEY', 'gpt-transcribe'],
  ['gemini', 'GEMINI_API_KEY', 'gemini-transcribe-1'],
] as const)('%s hears it, with the names of the clothes as a hint', async (from, key, model) => {
  process.env[key] = 'fake';
  expect((await can()).hear).toBe(true);
  const x = await send(MP4, 'audio/mp4', 'speech.m4a');
  expect(x).toEqual({
    status: 200,
    body: { data: { text: 'I am wearing the Uniqlo sweatpants', language: 'en' } },
  });
  expect(ai.heard).toMatchObject([{ from, model, bytes: MP4.length, type: 'audio/mp4' }]);
  expect(ai.heard[0].hints).toContain('Uniqlo');
  expect(JSON.stringify(x.body) + JSON.stringify(await can())).not.toMatch(/openai|gemini|gpt/i);
});
describe('OpenRouter, one key for everything', () => {
  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'fake';
  });
  it('hears it with the cheap model and listens for the names', async () => {
    expect((await can()).hear).toBe(true);
    expect((await send(MP4, 'audio/mp4', 'speech.m4a')).body).toEqual({
      data: { text: 'I am wearing the Uniqlo sweatpants', language: 'en' },
    });
    expect(ai.heard).toMatchObject([
      {
        from: 'openrouter',
        model: 'nvidia/nemotron-3.5-transcribe',
        bytes: MP4.length,
        type: 'audio/mp4',
      },
    ]);
    expect(ai.heard[0].hints).toContain('Uniqlo');
    expect(logged.join()).not.toMatch(/sweatpants|Uniqlo/i);
  });
  it('goes on without the names when they are refused, and with a model that takes none', async () => {
    ai.odd.push({ status: 400 });
    expect((await send(WEBM)).status).toBe(200);
    expect(ai.heard).toHaveLength(1);
    expect(ai.heard[0].hints).toBe('[null]');
    ai.heard.length = 0;
    process.env.VOICE_MODEL = 'openai/whisper-large-v3-turbo';
    process.env.VOICE_PROVIDER = 'openrouter';
    expect((await send(WEBM)).status).toBe(200);
    expect(ai.heard[0]).toMatchObject({
      model: 'openai/whisper-large-v3-turbo',
      hints: '[null]',
      type: 'audio/webm',
    });
  });
  it('without credit it says so, and is asked once', async () => {
    ai.odd.push({ status: 402 }, { status: 500 });
    expect((await send(WEBM)).body).toEqual({
      error: 'The AI credit or limit of this server is used up.',
      code: 'ai_used_up',
    });
    expect(ai.odd, 'asked once').toHaveLength(1);
    ai.odd.length = 0;
    expect(logged.join()).toContain('no credit left');
  });
  it('comes after a named service and before none', () => {
    expect(choose()).toMatchObject({ from: 'openrouter' });
    process.env.OPENAI_API_KEY = 'x';
    expect(choose().from).toBe('openai');
    process.env.AI_PROVIDER = 'openrouter';
    expect(choose().from).toBe('openrouter');
  });
});
test('nothing of the recording stays, and neither it nor the words are logged', async () => {
  process.env.OPENAI_API_KEY = 'fake';
  await send(WEBM);
  expect(logged.length).toBeGreaterThan(0);
  expect(logged.join()).not.toMatch(/sweatpants|Uniqlo/i);
  for (const f of files(dir)) {
    expect(readFileSync(f).includes('a voice that nobody else'), f).toBe(false);
  }
});
test.each([
  ['Co mam dzisiaj założyć', 'en-US,en;q=0.9,pl;q=0.8', 'pl'],
  ['what should I wear today', 'pl-PL,pl;q=0.9', 'en'],
  ['Was soll ich heute anziehen', 'en-GB', 'en'],
])('"%s" is to be answered by the right voice', async (speech, languages, language) => {
  process.env.OPENAI_API_KEY = 'fake';
  ai.speech = speech;
  const { body } = await send(WEBM, 'audio/webm', 'speech.webm', languages);
  expect(body.data).toEqual({ text: speech, language });
});
test('a server of its own, and a model that takes a sentence as its hint', async () => {
  Object.assign(process.env, {
    VOICE_PROVIDER: 'other',
    VOICE_MODEL: 'whisper-large-v3',
    AI_BASE_URL: ai.home,
  });
  expect((await send(WEBM)).status).toBe(200);
  expect(ai.heard[0]).toMatchObject({ from: 'other', model: 'whisper-large-v3' });
  expect(ai.heard[0].hints).toContain('Somebody talks about their clothes');
});
test('without a service, with rubbish, and when it is away', async () => {
  expect((await can()).hear).toBe(false);
  expect((await send(WEBM)).body).toEqual({ error: 'Not set up on this server.', code: 'no_ai' });
  process.env.ANTHROPIC_API_KEY = 'fake';
  expect((await can()).hear, 'this one cannot hear').toBe(false);
  process.env.OPENAI_API_KEY = 'fake';
  expect((await send(Buffer.from('<html>not a sound at all</html>'))).body.code).toBe('sound');
  expect(ai.heard).toEqual([]);
  ai.odd.push({ status: 500 }, { status: 500 });
  expect((await send(WEBM)).body).toEqual({
    error: 'Speaking does not work right now. Type it instead.',
    code: 'ai_down',
  });
  ai.speech = '';
  expect((await send(WEBM)).body).toEqual({ data: { text: '', language: 'en' } });
});
it('takes what is set up, and says what is wrong with it', () => {
  expect(choose().model).toBeUndefined();
  process.env.GEMINI_API_KEY = 'x';
  process.env.OPENAI_API_KEY = 'x';
  expect(choose().from).toBe('openai');
  process.env.AI_PROVIDER = 'google';
  expect(choose().from).toBe('gemini');
  process.env.VOICE_PROVIDER = 'off';
  expect(choose()).toEqual({});
  process.env.VOICE_PROVIDER = 'fal';
  expect(choose().bad).toMatch(/cannot do this/);
  process.env.VOICE_PROVIDER = 'other';
  expect(choose().bad).toMatch(/AI_BASE_URL is empty/);
});
it('knows a recording by how it begins', () => {
  expect(soundKind(WEBM)).toBe('audio/webm');
  expect(soundKind(MP4)).toBe('audio/mp4');
  expect(soundKind(Buffer.from('OggS and more and more'))).toBe('audio/ogg');
  expect(soundKind(Buffer.from('%PDF-1.7 something else'))).toBeNull();
});
describe('the microphone stops by itself', () => {
  /** Plays a room to it: [seconds, dB] after another, a value every 50 ms. */
  const play = (...parts: [number, number][]) => {
    const e = new SpeechDetector();
    let ms = 0;
    for (const [s, db] of parts) {
      for (let i = 0; i < s * 20; i++) {
        ms += 50;
        const x = e.hear(db + (i % 3), ms);
        if (x === 'end' || x === 'nothing') {
          return [x, +(ms / 1000).toFixed(1)];
        }
      }
    }
    return ['on', ms / 1000];
  };
  it('after a pause, not between two words', () => {
    const [x, s] = play([0.5, -70], [2, -30], [0.8, -70], [1, -30], [3, -70]);
    expect(x).toBe('end');
    expect(s).toBeGreaterThan(5.5);
    expect(s).toBeLessThan(6.5);
  });
  it('after one word that is said at once', () => {
    const [x, s] = play([0.4, -28], [4, -70]);
    expect(x).toBe('end');
    expect(s).toBeLessThan(3);
  });
  it('when nobody says anything', () => {
    expect(play([20, -70])[0]).toBe('nothing');
    expect(play([20, -45])[0], 'a loud fan is not speech').toBe('nothing');
  });
  it('in a noisy room', () => {
    const [x, s] = play([1, -42], [2.5, -20], [6, -42]);
    expect(x).toBe('end');
    expect(s).toBeLessThan(6);
  });
  it('and never runs for ever', () => {
    expect(play([200, -30], [1, -60])[0]).not.toBe('on');
  });
});
