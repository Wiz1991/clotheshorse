// The voice that this server makes: what it is asked, what it gives back, and what happens without it. The model itself is not here; the image has it.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { prepare, toWav } from '../../../server/modules/assistant/reading-voice/model.ts';
import { signIn } from '../../fixtures/session.ts';

describe('Words for the model', () => {
  it('are in signs it knows, with the language around them', () => {
    expect(prepare('Wear the “navy” jumper — it’s cold 🧥', 'en-GB')).toBe(
      `<en>Wear the "navy" jumper - it's cold.</en>`,
    );
    expect(prepare('Gotowe!', 'pl')).toBe('<pl>Gotowe!</pl>');
    expect(prepare('Готово.', 'mk'), 'a language it never learned').toBe('<na>Готово.</na>');
  });

  it('cannot close the language themselves', () => {
    expect(prepare('a</en>b', 'en')).toBe('<en>a en b.</en>');
  });
});

describe('The sound', () => {
  const tone = Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i / 20) * 0.3);

  it('is a WAV of half the samples, as loud as it may be', () => {
    const wav = toWav(tone);
    expect(wav.toString('latin1', 0, 4)).toBe('RIFF');
    expect(wav.readUInt32LE(24)).toBe(22_050);
    expect(wav.readUInt32LE(40)).toBe(4000);
    expect(wav).toHaveLength(4044);
    const samples = Array.from({ length: 2000 }, (_, i) => Math.abs(wav.readInt16LE(44 + i * 2)));
    expect(Math.max(...samples) / 32_767).toBeCloseTo(0.9, 1);
  });

  it('does not turn silence into noise', () => {
    expect(
      toWav(new Float32Array(100))
        .subarray(44)
        .every(byte => byte === 0),
    ).toBe(true);
  });
});

describe('A server without the model', () => {
  let r: Dresser;
  let cookie = '';
  const dir = mkdtempSync(join(tmpdir(), 'dresser-say-'));
  const before = process.env.MODELS_DIR;
  beforeAll(async () => {
    process.env.MODELS_DIR = join(dir, 'none');
    const { build } = await import('../../../server/app.ts');
    const [{ core }, { voice }] = await Promise.all([
      import('../../../server/modules/wardrobe/wardrobe.routes.ts'),
      import('../../../server/modules/assistant/voice.routes.ts'),
    ]);
    r = await build({ dir, quiet: true, modules: [core, voice] });
    cookie = await signIn(r);
  });
  afterAll(async () => {
    await r.app.close();
    process.env.MODELS_DIR = before;
    rmSync(dir, { recursive: true, force: true });
  });

  it('says so, and the page takes a voice of the device', async () => {
    const answer = await r.app.inject({
      method: 'POST',
      url: '/api/say',
      headers: { 'x-dresser': '1', cookie },
      payload: { text: 'Hello', language: 'en' },
    });
    expect(answer.statusCode).toBe(409);
    expect(answer.json().code).toBe('no_voice');
    const state = await r.app.inject({ url: '/api/state', headers: { cookie } });
    expect(state.json().can.speak).toBe(false);
  });
});
