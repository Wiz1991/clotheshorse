// Speech into words, on the service this deployment has for it. The sound is in memory only for as long as that takes: it is never written anywhere, and neither it nor what was said is logged.
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { NoTranscriptGeneratedError, transcribe } from 'ai';
import { detect } from 'tinyld/light';
import { fetchHere } from '../../ai/connect.ts';
import { isOutOfCredit, NOT_HERE, refusal, USED_UP } from '../../ai/failures.ts';
import { access, own, voice } from '../../ai/services.ts';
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
function hints(r: Dresser): string[] {
  const n = new Map<string, number>();
  const add = (t?: string) => {
    const x = t?.replace(/\s+/g, ' ').trim();
    if (x && x.length > 2 && x.length < 40) {
      n.set(x, (n.get(x) ?? 0) + 1);
    }
  };
  for (const item of r.store.all('item')) {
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
/** The model that listens, and how it is told which names to listen for. */
function ear(
  { from, model }: ReturnType<typeof voice>,
  words: string[],
): Pick<Parameters<typeof transcribe>[0], 'model' | 'providerOptions'> {
  if (from === 'gemini') {
    const google = createGoogle(access('gemini'));
    return {
      model: google.transcription(model!),
      providerOptions: { google: { customVocabulary: words, mode: 'SMART' } },
    };
  }
  if (from === 'openrouter') {
    return { model: routed(words).transcription(model!) };
  }
  const home = from === 'other' && own();
  const openai = createOpenAI(
    home ? { apiKey: home.key ?? 'none', baseURL: home.url, fetch: fetchHere } : access('openai'),
  );
  // the older models take their hints as a sentence
  const prompt = `Somebody talks about their clothes: ${words.slice(0, 40).join(', ')}.`;
  return {
    model: openai.transcription(model!),
    providerOptions: { openai: /^gpt-transcribe/.test(model!) ? { keywords: words } : { prompt } },
  };
}
/** OpenRouter takes recordings the way OpenAI does. Only the names go in a field of its own. Which place runs the model cannot be said with an upload, and one that takes no names answers 400: https://openrouter.ai/docs/guides/overview/multimodal/stt */
const routed = (words: string[]) =>
  createOpenAI({
    ...access('openrouter'),
    fetch: (address, options) => {
      const form = options?.body;
      if (form instanceof FormData && words.length) {
        for (const word of words) {
          form.append('keyterms[]', word);
        }
      }
      return fetch(address, options);
    },
  });

/** Which of these languages it was, so that the answer is read out by the right voice. A few words are too little to tell among all there are. */
function languageOf(text: string, spokenHere: string[]): string {
  const only = [...new Set([...spokenHere.map(tag => tag.split('-')[0].toLowerCase()), 'en'])];
  return (only.length > 1 && detect(text, { only })) || only[0];
}

export interface Heard {
  /** Empty when nothing was said. */
  text: string;
  language?: string;
}

/** The words that were spoken. `languages`: those the browser of the person asks for, first to last. */
export async function hear(r: Dresser, sound: Buffer, languages: string[]): Promise<Heard> {
  const chosen = voice();
  if (!chosen.model) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
  if (!soundKind(sound)) {
    throw new Fail(400, 'sound', 'That recording cannot be read.');
  }
  const abortSignal = AbortSignal.timeout(40_000);
  const listen = (words: string[]) =>
    transcribe({
      ...ear(chosen, words),
      audio: new Uint8Array(sound),
      maxRetries: 1,
      abortSignal,
    });
  try {
    const said = await listen(hints(r)).catch(error => {
      // not every model takes the names: rather without them than not at all
      const isRefused = [400, 404, 422].includes(refusal(error)?.status ?? 0);
      if (chosen.from === 'openrouter' && isRefused) {
        return listen([]);
      }
      throw error;
    });
    r.log.info({ what: 'voice', from: chosen.from, model: chosen.model }, 'ai');
    const text = said.text.replace(/\s+/g, ' ').trim().slice(0, 2000);
    // not every service says it, and some write it out
    const language = /^[a-z]{2}$/.test(said.language ?? '') ? said.language : undefined;
    return { text, language: language ?? languageOf(text, languages) };
  } catch (error) {
    if (NoTranscriptGeneratedError.isInstance(error)) {
      return { text: '' };
    }
    const refused = refusal(error);
    const isUsedUp = !!refused && isOutOfCredit(refused);
    r.log.error(
      {
        from: chosen.from,
        model: chosen.model,
        ...(refused
          ? { status: refused.status, code: isUsedUp ? 'no credit left' : refused.code }
          : { err: (error as Error).name }),
      },
      'speech',
    );
    if (isUsedUp) {
      throw new Fail(402, 'ai_used_up', USED_UP);
    }
    throw refused && [400, 415, 422].includes(refused.status)
      ? new Fail(422, 'unreadable', 'That could not be understood. Try again.')
      : new Fail(502, 'ai_down', 'Speaking does not work right now. Type it instead.');
  }
}
