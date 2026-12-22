// Speaking instead of typing. With a service on the server the sound is recorded here and turned into words there; nothing of it is kept. Without one the browser listens by itself, where it can.
import type { State } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { peek, put, submit } from './store.ts';

/** When to stop: after a pause, once something was said. The room is measured all the time, so a fan or a street does not count as speech, and people do not have to hurry. */
export class Ear {
  #floor = Infinity; #said = 0; #last = 0; #start = -1;
  /** `level`: loudness in dB, about -100 (nothing) to 0. */
  hear(level: number, ms: number): 'wait' | 'speech' | 'end' | 'nothing' {
    if (this.#start < 0) this.#start = this.#last = ms; const t = ms - this.#start; this.#floor = Math.min(level, this.#floor === Infinity ? level : this.#floor + .02); // the quietest moment lately, which may slowly rise
    const loud = level > Math.max(-55, this.#floor + 12); if (loud) { this.#said += 1; this.#last = ms; }
    const spoke = this.#said > 4; if (t > 45_000) return spoke ? 'end' : 'nothing'; if (spoke && ms - this.#last > 1600) return 'end'; if (!spoke && t > 7000) return 'nothing'; return loud ? 'speech' : 'wait';
  }
  get spoke() { return this.#said > 4; }
}
type Speech = { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; onresult: (e: any) => void; onerror: (e: { error: string }) => void; onend: () => void; start: () => void; stop: () => void; abort: () => void };
const Own = (): (new () => Speech) | undefined => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
let kind: 'server' | 'browser' | null = null, broken = false, end: ((cancel?: boolean) => void) | null = null;
/** Which way works here, or null: then there is no microphone. A page that is not opened over https gets none from the browser. */
export const canHear = (s: State) => kind = broken || !window.isSecureContext ? null : s.can?.hear && !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window ? 'server' : Own() ? 'browser' : null;
/** Loudness for the button, 0 to 1. Not part of the state: it changes twenty times a second. */
let level = (_: number) => {}; export const onLevel = (f: (v: number) => void) => { level = f; return () => { level = () => {}; }; };
const BLOCKED = 'Microphone is blocked. Allow it in the settings of the browser.', deaf = (t: string) => { end = null; level(0); put({ voice: 'off', deaf: t }); };
/** What was understood stands in the box for a moment, so that it can be read, and is sent. */
function got(text: string) { end = null; level(0); const t = text.trim(); if (!t) return deaf('Nothing heard'); put({ voice: 'off', text: [peek().text.trim(), t].filter(Boolean).join(' ') }); setTimeout(() => { if (peek().text.endsWith(t)) void submit(); }, 700); }
export const stop = () => end?.(), cancel = () => end?.(true), toggle = () => peek().voice === 'off' ? start() : stop();
export async function start() { if (peek().voice !== 'off' || !kind) return; put({ voice: 'asking', deaf: '' }); return kind === 'server' ? record() : listen(); }

/* ---------- the server listens ---------- */
/** iPhones record mp4, everybody else webm or ogg. */
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
async function record() {
  const sound = new AudioContext(); void sound.resume(); // made while the finger is still down, or an iPhone leaves it switched off
  let mic: MediaStream; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { void sound.close(); return deaf(/NotAllowed|Security/.test((e as Error).name) ? BLOCKED : 'No microphone found'); }
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(mic, { ...(type && { mimeType: type }), audioBitsPerSecond: 32_000 }), parts: Blob[] = [], ear = new Ear(), look = sound.createAnalyser(), wave = new Float32Array(look.fftSize = 1024); sound.createMediaStreamSource(mic).connect(look); let away = false; const began = performance.now();
  const tick = setInterval(() => { look.getFloatTimeDomainData(wave); const db = 20 * Math.log10(Math.sqrt(wave.reduce((a, x) => a + x * x, 0) / wave.length) || 1e-5); level(Math.max(0, Math.min(1, (db + 60) / 50))); if (sound.state !== 'running') return; const x = ear.hear(db, performance.now()); if (x === 'end') finish(); else if (x === 'nothing') { away = true; finish(); deaf('Nothing heard'); } }, 50);
  const finish = () => { clearInterval(tick); if (rec.state !== 'inactive') rec.stop(); mic.getTracks().forEach(t => t.stop()); void sound.close().catch(() => {}); };
  mic.getAudioTracks()[0].addEventListener('ended', finish); // a call came in
  rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  rec.onstop = async () => { if (away) return; if (!parts.length) return deaf('Nothing heard'); put({ voice: 'reading' }); level(0); const mime = (rec.mimeType || type || 'audio/webm').split(';')[0], form = new FormData(); form.append('seconds', String(Math.round((performance.now() - began) / 1000))); form.append('sound', new Blob(parts, { type: mime }), `speech.${mime === 'audio/mp4' ? 'm4a' : mime.split('/')[1]}`); try { got((await api<{ data: { text: string } }>('POST', '/api/voice', form)).data.text); } catch (e) { deaf((e as Error).message); } };
  end = cancelled => { if (cancelled) { away = true; put({ voice: 'off' }); } finish(); }; rec.start(); put({ voice: 'on' });
}
/* ---------- the browser listens ---------- */
function listen() {
  const r = new (Own()!)(); r.lang = navigator.language || 'en-GB'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1; let said = '', gone = false; const before = peek().text;
  r.onresult = e => { said = [...e.results].map((x: any) => x[0].transcript).join(' '); level(.6); put({ text: [before.trim(), said.trim()].filter(Boolean).join(' ') }); };
  r.onerror = e => { gone = true; put({ text: before }); if (e.error === 'aborted') return deaf(''); if (e.error === 'service-not-allowed' || e.error === 'language-not-supported') { broken = true; kind = null; return deaf('Speaking does not work in this browser'); } deaf(e.error === 'not-allowed' ? BLOCKED : e.error === 'no-speech' ? 'Nothing heard' : e.error === 'audio-capture' ? 'No microphone found' : 'Speaking does not work right now'); };
  r.onend = () => { if (gone) return; put({ text: before }); got(said); };
  end = cancelled => { if (cancelled) { gone = true; put({ text: before, voice: 'off' }); r.abort(); } else r.stop(); }; try { r.start(); put({ voice: 'on' }); } catch { deaf('Speaking does not work right now'); }
}
