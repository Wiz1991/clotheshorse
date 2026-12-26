// Words into a voice on this server, with Supertonic 3: https://github.com/supertone-inc/supertonic (MIT). The steps are those of its example for Node, for one sentence at a time.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import type { InferenceSession, Tensor } from 'onnxruntime-node';
import { modelsDir } from '../../../core/paths.ts';

/** The folder of scripts/fetch-models.ts. */
const file = (name: string) => join(modelsDir(), 'supertonic', name);
export const hasReadingVoice = () => existsSync(file('vector_estimator.onnx'));

const LANGUAGES =
  'en ko ja ar bg cs da de el es et fi fr hi hr hu id it lt lv nl pl pt ro ru sk sl sv tr uk vi'.split(
    ' ',
  );
/** For a language it does not know. */
const ANY_LANGUAGE = 'na';

/** More steps sound better and take longer. The makers use 5 to 12. */
const STEPS = 8;
const SPEED = 1.05;

/** What the model takes for one number of its sound, and how its sound is packed (tts.json). */
const SAMPLE_RATE = 44_100;
const SAMPLES_PER_FRAME = 512 * 6;
const VALUES_PER_FRAME = 24 * 6;

interface Style {
  style_ttl: { dims: number[]; data: number[][][] };
  style_dp: { dims: number[]; data: number[][][] };
}

const SIGNS: [RegExp, string][] = [
  [/\p{Extended_Pictographic}/gu, ''],
  [/[–‑—]/g, '-'],
  [/[“”]/g, '"'],
  [/[‘’´`]/g, "'"],
  [/[_[\]|/#→←<>\\]/g, ' '],
  [/@/g, ' at '],
  [/\s+/g, ' '],
  [/ (?=[,.!?;:'])/g, ''],
];

/** Written the way the model learned it. */
export function prepare(text: string, language: string) {
  const plain = SIGNS.reduce((words, [sign, instead]) => words.replace(sign, instead), text)
    .trim()
    .normalize('NFKD');
  const whole = /[.!?;:,'")\]}…。]$/.test(plain) ? plain : `${plain}.`;
  const short = language.split('-')[0].toLowerCase();
  const tag = LANGUAGES.includes(short) ? short : ANY_LANGUAGE;
  return `<${tag}>${whole}</${tag}>`;
}

function makeNoise(count: number) {
  const pick = () =>
    Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return Float32Array.from({ length: count }, pick);
}

export type Say = (text: string, language: string) => Promise<Buffer>;

export async function loadReadingVoice(): Promise<Say> {
  const { InferenceSession, Tensor } = await import('onnxruntime-node');
  const open = (name: string): Promise<InferenceSession> =>
    InferenceSession.create(file(name), {
      // more than two hardly make it faster
      intraOpNumThreads: Math.min(2, availableParallelism()),
      interOpNumThreads: 1,
      logSeverityLevel: 3,
    });
  const [duration, encoder, estimator, vocoder, places, style] = await Promise.all([
    open('duration_predictor.onnx'),
    open('text_encoder.onnx'),
    open('vector_estimator.onnx'),
    open('vocoder.onnx'),
    readFile(file('unicode_indexer.json'), 'utf8').then(text => JSON.parse(text) as number[]),
    readFile(file('voice.json'), 'utf8').then(text => JSON.parse(text) as Style),
  ]);
  const numbers = (values: Float32Array, dims: number[]) => new Tensor('float32', values, dims);
  const ones = (count: number) => numbers(new Float32Array(count).fill(1), [1, 1, count]);
  const one = (value: number) => numbers(Float32Array.of(value), [1]);
  const styleTensor = ({ dims, data }: Style['style_dp']) =>
    numbers(Float32Array.from(data.flat(2)), dims);
  const style_ttl = styleTensor(style.style_ttl);
  const style_dp = styleTensor(style.style_dp);

  return async (text, language) => {
    const ids = [...prepare(text, language)]
      .map(sign => places[sign.charCodeAt(0)] ?? -1)
      // signs it never learned
      .filter(place => place >= 0);
    const text_ids = new Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]);
    const text_mask = ones(ids.length);

    const length = await duration.run({ text_ids, style_dp, text_mask });
    const seconds = (length.duration.data as Float32Array)[0] / SPEED;
    const { text_emb } = await encoder.run({ text_ids, style_ttl, text_mask });

    const samples = Math.floor(seconds * SAMPLE_RATE);
    const frames = Math.ceil(samples / SAMPLES_PER_FRAME);
    const latent_mask = ones(frames);
    let latent: Tensor = numbers(makeNoise(VALUES_PER_FRAME * frames), [
      1,
      VALUES_PER_FRAME,
      frames,
    ]);
    for (let step = 0; step < STEPS; step++) {
      const better = await estimator.run({
        noisy_latent: latent,
        text_emb,
        style_ttl,
        text_mask,
        latent_mask,
        total_step: one(STEPS),
        current_step: one(step),
      });
      latent = better.denoised_latent;
    }
    const { wav_tts } = await vocoder.run({ latent });
    return toWav((wav_tts.data as Float32Array).subarray(0, samples));
  };
}

/** It speaks softly. This loud at the loudest, but noise is not made four times as loud. */
const LOUDEST = 0.9;
const MOST_GAIN = 4;

/** Half as many samples: enough for a voice, and half as much to send. The weights keep what is too high for them out. */
const WEIGHTS = [-0.032, 0, 0.284, 0.496, 0.284, 0, -0.032];

export function toWav(sound: Float32Array): Buffer {
  const count = sound.length >> 1;
  const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  const gain = Math.min(MOST_GAIN, LOUDEST / (peak || 1));
  const wav = Buffer.alloc(44 + count * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + count * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  // plain numbers, one channel
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE / 2, 24);
  wav.writeUInt32LE(SAMPLE_RATE, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) {
    const value = WEIGHTS.reduce(
      (sum, weight, k) => sum + weight * (sound[i * 2 + k - (WEIGHTS.length >> 1)] ?? 0),
      0,
    );
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value * gain)) * 32_767), 44 + i * 2);
  }
  return wav;
}
