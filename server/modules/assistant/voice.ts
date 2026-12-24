// Speech into words, on the service this deployment has for it. The sound is in memory only for as long as that takes: it is never written anywhere, and neither it nor what was said is logged.
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { transcribe } from 'ai';
import type { Described } from '../../../shared/find.ts';
import type { Item } from '../../../shared/types.ts';
import { budget, hold, NOT_HERE, noMoney, only, refusal } from '../../ai/language.ts';
import { BASE, keyOf, termsFor, type Voice, voice } from '../../ai/models.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';

/** What browsers record. Judged by how the file begins, not by what it calls itself. */
export function soundKind(b: Buffer): string | null {
  if (b.length < 12) {
    return null;
  }
  const at = (i: number, s: string) => b.subarray(i, i + s.length).toString('latin1') === s;
  return b.readUInt32BE(0) === 0x1a45dfa3
    ? 'audio/webm'
    : at(4, 'ftyp')
      ? 'audio/mp4'
      : at(0, 'OggS')
        ? 'audio/ogg'
        : at(0, 'RIFF') && at(8, 'WAVE')
          ? 'audio/wav'
          : at(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)
            ? 'audio/mpeg'
            : null;
}
/** Brands and names from the wardrobe, so that "Uniqlo" is not heard as "you need low". The shortest and most common first; services take only so many. */
export function hints(r: Dresser): string[] {
  const n = new Map<string, number>();
  const add = (t?: string) => {
    const x = t?.replace(/\s+/g, ' ').trim();
    if (x && x.length > 2 && x.length < 40) {
      n.set(x, (n.get(x) ?? 0) + 1);
    }
  };
  for (const item of r.store.all('item') as (Item & Described)[]) {
    add(item.brand);
    add(item.name);
    item.calls?.forEach(add);
    item.labels?.says?.forEach(print => add(print.text));
  }
  for (const t of r.store.all('trip')) {
    if (t.state !== 'done') {
      add(t.place);
    }
  }
  return [...n]
    .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
    .slice(0, 80)
    .map(x => x[0]);
}
function ear(v: Voice, words: string[]) {
  if (v.from === 'gemini') {
    return {
      model: createGoogle({ apiKey: keyOf('gemini'), baseURL: BASE.gemini() }).transcription(
        v.model!,
      ),
      providerOptions: { google: { customVocabulary: words, mode: 'SMART' } },
    };
  }
  const p = createOpenAI(
    v.own
      ? { apiKey: v.own.key ?? 'none', baseURL: v.own.url, fetch: only(v.own.url) as typeof fetch }
      : { apiKey: keyOf('openai'), baseURL: BASE.openai() },
  );
  const prompt = `Somebody talks about their clothes: ${words.slice(0, 40).join(', ')}.`;
  return {
    model: p.transcription(v.model!),
    providerOptions: {
      openai: /^gpt-transcribe/.test(v.model!) ? { keywords: words } : { prompt },
    },
  }; // the older models take their hints as a sentence
}
const FORMAT: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mpeg': 'mp3',
};
class No extends Error {
  status: number;
  constructor(status: number) {
    super(`answered ${status}`);
    this.status = status;
  }
}
/** OpenRouter: one address for every speech model, and the price of each recording comes with the words. https://openrouter.ai/docs/guides/overview/multimodal/stt */
async function routed(
  model: string,
  sound: Buffer,
  kind: string,
  words: string[],
): Promise<{ text: string; usd?: number }> {
  const input_audio = { data: sound.toString('base64'), format: FORMAT[kind] };
  const take = await termsFor(model);
  const names =
    take && words.length > 0
      ? { keyterms: words.slice(0, take.most), provider: { only: take.at } }
      : null;
  const till = AbortSignal.timeout(40_000);
  const ask = async (more: object) => {
    const x = await fetch(`${BASE.openrouter()}/audio/transcriptions`, {
      method: 'POST',
      redirect: 'error',
      signal: till,
      headers: {
        authorization: `Bearer ${keyOf('openrouter')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model, input_audio, ...more }),
    });
    const j: any = await x.json().catch(() => null);
    if (!x.ok || typeof j?.text !== 'string') {
      throw new No(x.ok ? 502 : x.status);
    }
    return {
      text: j.text as string,
      ...(typeof j.usage?.cost === 'number' &&
        j.usage.cost >= 0 && { usd: j.usage.cost as number }),
    };
  };
  // not every place that runs a model takes the names: rather without them than not at all. A service that stumbled gets one more chance too
  try {
    return await ask(names ?? {});
  } catch (e) {
    if (!(e instanceof No) || !(names ? ![401, 402, 403].includes(e.status) : e.status >= 500)) {
      throw e;
    }
    return ask({});
  }
}
/** The words that were spoken, empty when there were none. `seconds` is what the page says it recorded, for the bill. */
export async function hear(r: Dresser, sound: Buffer, seconds = 15): Promise<string> {
  const v = voice();
  if (!v.model) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
  const kind = soundKind(sound);
  if (!kind) {
    throw new Fail(400, 'sound', 'That recording cannot be read.');
  }
  const usd = (Math.max(5, Math.min(120, seconds)) / 60) * v.perMinute;
  const b = budget(r);
  if (usd && b.left < usd) {
    throw noMoney(r, b);
  }
  const letGo = hold(r, usd);
  const paid = (usd: number) => {
    if (usd) {
      r.store.spend('voice', usd);
    }
    r.log.info({ what: 'voice', from: v.from, model: v.model, usd: +usd.toFixed(6) }, 'ai');
  };
  const tidy = (t: string) => t.replace(/\s+/g, ' ').trim().slice(0, 2000);
  try {
    if (v.from === 'openrouter') {
      const x = await routed(v.model, sound, kind, hints(r));
      paid(x.usd ?? usd);
      return tidy(x.text);
    }
    const { model, providerOptions } = ear(v, hints(r));
    const x = await transcribe({
      model,
      audio: new Uint8Array(sound),
      providerOptions,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(40_000),
    });
    paid(usd);
    return tidy(x.text);
  } catch (e) {
    if ((e as Error).name === 'AI_NoTranscriptGeneratedError') {
      if (usd) {
        r.store.spend('voice', usd);
      }
      return '';
    }
    const no =
      e instanceof No
        ? { status: e.status, code: e.status === 402 ? 'no credit left' : 'refused' }
        : refusal(e);
    r.log.error(
      {
        from: v.from,
        model: v.model,
        ...(no ? { status: no.status, code: no.code } : { err: (e as Error).name }),
      },
      'speech',
    );
    throw no && [400, 415, 422].includes(no.status)
      ? new Fail(422, 'unreadable', 'That could not be understood. Try again.')
      : new Fail(502, 'ai_down', 'Speaking does not work right now. Type it instead.');
  } finally {
    letGo();
  }
}
