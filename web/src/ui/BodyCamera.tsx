// Photos of the person. A full-screen camera with an outline to stand in, which counts down and goes through the poses by itself, so nobody has to hold the phone.
// After it, or without a camera, one box for each pose: take it again, choose a file, save. Nothing is stored before "Save" and the confirmation behind it.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Fault } from '../../../shared/pose.ts';
import { api, type ApiFail } from '../lib/api.ts';
import { forUpload, smaller, type Px } from '../lib/photo.ts';
import { cropTo, detail, FAULT, light, MAIN, place, POSES, tilted, type Hint, type Kind } from '../lib/pose.ts';
import { useApp } from '../lib/store.tsx';
import { FileInput } from './add/Choose.tsx';
import { useConfirm } from './Confirm.tsx';
import { Icon, mediaUrl, Sheet, Spinner, StateIcon, type IconName } from './kit.tsx';
import { PoseGuide, PosePicture } from './PoseOutline.tsx';
import { Button } from './shadcn/button.tsx';
import { Dialog, DialogContent, DialogTitle } from './shadcn/dialog.tsx';

interface Shot { file: Blob; url: string; faults: Fault[] }
type Shots = Partial<Record<Kind, Shot>>;
/** Why there is no live picture. */
type No = 'blocked' | 'none' | 'busy' | 'https';
const NO: Record<No, string> = { blocked: 'Camera is blocked', none: 'No camera found', busy: 'Camera is in use', https: 'Camera needs https' };
const canCam = () => !!navigator.mediaDevices?.getUserMedia; // missing on a page without https
/** Ask the server what it thinks of a picture, before anything is kept. No answer means nothing is known, not that all is well. */
async function faultsOf(k: Kind, file: Blob): Promise<Fault[]> { const f = new FormData(); f.append('kind', k); f.append('file', await smaller(file), k + '.jpg'); try { return (await api<{ data: Fault[] }>('POST', '/api/body/check', f)).data; } catch { return []; } }

export function BodyCamera({ kinds = MAIN, files, close, done = close }: { kinds?: Kind[]; /** start with choosing files */ files?: boolean; close: () => void; /** after saving */ done?: () => void }) {
  const { s, say, refresh } = useApp(), { first, sheet } = useConfirm(), [shots, setShots] = useState<Shots>({}), [no, setNo] = useState<No | null>(!files && !canCam() ? 'https' : null), [live, setLive] = useState<Kind[] | null>(files || !canCam() ? null : kinds), [pick, setPick] = useState(!!files || !canCam()), [busy, wait] = useState(''), [leave, setLeave] = useState(false);
  const all = useRef(shots), have = Object.keys(shots).length > 0, odd = Object.values(shots).some(x => x.faults.length); all.current = shots;
  useEffect(() => () => { for (const x of Object.values(all.current)) URL.revokeObjectURL(x.url); }, []);
  const put = (k: Kind, x?: Shot) => setShots(o => { const { [k]: old, ...rest } = o; if (old && old.url !== x?.url) URL.revokeObjectURL(old.url); return x ? { ...rest, [k]: x } : rest; });
  const choose = async (k: Kind, f?: File) => { if (!f) return; wait(k); try { await smaller(f, 40); put(k, { file: f, url: URL.createObjectURL(f), faults: await faultsOf(k, f) }); } catch (e) { say((e as Error).message, { bad: true }); } wait(''); };
  const save = async () => { wait('save'); try { for (const k of kinds) { const x = all.current[k]; if (!x) continue; const f = new FormData(); f.append('kind', k); f.append('anyway', '1'); f.append('file', await forUpload(x.file), k + '.jpg'); await api('POST', '/api/body/photos', f); put(k); } await refresh(); say('Saved'); done(); } catch (e) { await refresh(); say((e as ApiFail).message, { bad: true }); wait(''); } };
  const out = () => { if (live && have) setLive(null); else if (have) setLeave(true); else close(); };
  return <Dialog open onOpenChange={o => { if (!o) out(); }}><DialogContent showCloseButton={false} aria-describedby={undefined} onOpenAutoFocus={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()} className="inset-0 top-0 left-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none data-[state=open]:zoom-in-100">
    <DialogTitle className="sr-only">Photos</DialogTitle>
    {live ? <Live key={live.join()} kinds={live} put={put} end={() => setLive(null)} close={out} files={() => { setPick(true); setLive(null); }} fail={n => { setNo(n); setPick(true); setLive(null); }} />
      : <div className="mx-auto grid h-full w-full max-w-3xl grid-rows-[auto_minmax(0,1fr)_auto] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex h-14 items-center gap-1 px-2 sm:px-4"><Button variant="ghost" size="icon" aria-label="Close" title="Close" onClick={out}><Icon k="close" /></Button><h1 className="text-lg font-medium">Photos</h1></div>
        <div className="overflow-y-auto px-4 pt-2 pb-6 sm:px-6">
          {no && <div className="mb-4 flex min-h-11 items-center justify-between gap-4 text-sm" role="status"><span>{NO[no]}</span>{no !== 'https' && no !== 'none' && <Button variant="outline" size="sm" onClick={() => { setNo(null); setPick(false); setLive(kinds.filter(k => !shots[k]).length ? kinds.filter(k => !shots[k]) : kinds); }}>Try again</Button>}</div>}
          <ul className={'grid gap-x-2 gap-y-6 sm:gap-x-4 ' + (kinds.length > 1 ? 'grid-cols-3' : 'mx-auto max-w-60')}>{kinds.map(k => { const x = shots[k], old = s.bodyPhotos.find(p => p.kind === k), name = POSES[k].name, word = pick ? x || old ? 'Change' : 'Choose' : x || old ? 'Retake' : 'Take'; return <li key={k} className="text-sm">
            <div className="relative mb-2 aspect-[2/3] overflow-hidden bg-tile">{x ? <img src={x.url} alt={`${name} photo`} className="absolute inset-0 size-full object-cover" /> : old ? <img src={mediaUrl(old.id, 480)} alt={`${name} photo`} className="absolute inset-0 size-full object-cover" /> : <PosePicture k={k} />}{busy === k && <span className="absolute inset-0 grid place-items-center bg-white/80 [&_*]:text-neutral-900"><Spinner /></span>}</div>
            {name}<span className={'flex items-center gap-1 text-[13px] text-muted-foreground' + (odd ? ' min-h-5' : '')} role="status">{!!x?.faults.length && <><StateIcon k="warn" />{FAULT[x.faults[0]][1]}</>}</span>
            {pick ? <Button asChild variant="outline" size="sm" className="relative mt-2 w-full px-2 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"><label>{word}<FileInput label={`${word} ${name.toLowerCase()} photo`} on={f => choose(k, f[0])} /></label></Button> : <Button variant="outline" size="sm" className="mt-2 w-full px-2" aria-label={`${word} ${name.toLowerCase()} photo`} onClick={() => setLive([k])}>{word}</Button>}</li>; })}</ul></div>
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-6">{canCam() && no !== 'none' ? <Button variant="ghost" size="sm" className="-ml-3 font-normal" onClick={() => { setNo(null); setPick(!pick); }}>{pick ? 'Use camera' : 'Choose photos'}</Button> : <span />}<Button disabled={!have || !!busy} onClick={() => first(save, kinds.map(k => shots[k]?.file).find(Boolean))}>{busy === 'save' ? <Spinner label="Saving" /> : 'Save'}</Button></div></div>}
    {sheet}
    {leave && <Sheet title="Discard photos?" close={() => setLeave(false)}><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => setLeave(false)}>Cancel</Button><Button variant="destructive" size="sm" onClick={close}>Discard</Button></div></Sheet>}
  </DialogContent></Dialog>;
}

/* ---------- the live camera ---------- */
/** Stays as it was set until the app is closed. */
const last = { secs: 5, mute: false, want: { facing: 'user' } as { facing?: 'user' | 'environment'; id?: string } };
interface Cam { front: boolean; id?: string; ids: string[] }
/** The camera, on only while this is on screen and the page is in front. */
function useStream(video: RefObject<HTMLVideoElement | null>, want: typeof last.want, fail: (n: No) => void) {
  const [cam, setCam] = useState<Cam | null>(null), no = useRef(fail); no.current = fail;
  useEffect(() => {
    let off = false, opening = false, stream: MediaStream | null = null; const end = (s: MediaStream | null) => s?.getTracks().forEach(t => { t.onended = null; t.stop(); });
    const stop = () => { end(stream); stream = null; if (video.current) video.current.srcObject = null; setCam(null); };
    const start = async () => {
      if (stream || opening || document.hidden) return; opening = true;
      try {
        // more than any camera has, so each gives the most it can
        const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(want.id ? { deviceId: { exact: want.id } } : { facingMode: { ideal: want.facing } }), width: { ideal: 4032 }, height: { ideal: 3024 }, ...{ resizeMode: 'none' } } }); opening = false;
        if (off || document.hidden) return end(got); stream = got; const v = video.current!, t = got.getVideoTracks()[0], set = t.getSettings(); t.onended = () => { stop(); no.current('busy'); };
        v.srcObject = got; await v.play(); const ids = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').map(d => d.deviceId); if (stream === got) setCam({ front: set.facingMode !== 'environment', id: set.deviceId, ids });
      } catch (e) { opening = false; const n = (e as Error).name; if (off || document.hidden || n === 'AbortError') return; stop(); no.current(n === 'NotAllowedError' || n === 'SecurityError' ? 'blocked' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none' : 'busy'); }
    };
    const seen = () => { if (document.hidden) stop(); else start(); }; start(); document.addEventListener('visibilitychange', seen); for (const e of ['pagehide', 'hashchange']) addEventListener(e, stop); // React keeps a screen that was left until the next one has loaded; the camera does not wait for that
    return () => { off = true; document.removeEventListener('visibilitychange', seen); for (const e of ['pagehide', 'hashchange']) removeEventListener(e, stop); stop(); };
  }, [want.facing, want.id]);
  return cam;
}
/** Keep the screen on while somebody stands in front of it. */
function useAwake() { useEffect(() => { let off = false, lock: { release(): unknown; released: boolean } | null = null; const get = async () => { if (off || document.hidden || lock && !lock.released) return; try { const l = await (navigator as any).wakeLock?.request('screen'); if (off) l?.release(); else lock = l ?? null; } catch { /* not supported */ } }; get(); document.addEventListener('visibilitychange', get); return () => { off = true; document.removeEventListener('visibilitychange', get); lock?.release(); }; }, []); }
/** Is the phone upright? Only where the browser tells without asking; an iPhone would put a question in the way. */
function useTilt() { const [t, set] = useState(false); useEffect(() => { const E = (globalThis as any).DeviceOrientationEvent; if (!E || typeof E.requestPermission === 'function') return; let n = 0; const on = (e: DeviceOrientationEvent) => { if (e.beta === null || e.gamma === null) return; n = tilted(e.beta, e.gamma) ? Math.min(20, n + 1) : Math.max(0, n - 2); set(n > 12); }; addEventListener('deviceorientation', on); return () => removeEventListener('deviceorientation', on); }, []); return t; }

const NOTES = { tick: [[880, 0, .09]], go: [[1320, 0, .4]], done: [[880, 0, .12], [1320, .13, .22]], bad: [[330, 0, .16], [330, .24, .16]] } as const;
/** Short beeps, for whoever cannot see the screen. A sound needs a tap first, so it is made in the press of Start. */
function useBeeps() {
  const c = useRef<AudioContext | null>(null); useEffect(() => () => { c.current?.close().catch(() => {}); c.current = null; }, []);
  return { ready: () => { try { c.current ??= new AudioContext(); c.current.resume(); } catch { /* silent then */ } },
    play: (k: keyof typeof NOTES) => { const a = c.current; if (!a || last.mute) return; for (const [hz, at, len] of NOTES[k]) { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .01); g.gain.setValueAtTime(.35, t + len - .03); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len); } } };
}
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, free = (c: HTMLCanvasElement) => { c.width = c.height = 0; }; // iOS keeps the memory of a canvas until told otherwise
const pause = (ms: number, s: AbortSignal) => new Promise<void>((ok, no) => { if (s.aborted) return no(s.reason); const t = setTimeout(() => { s.removeEventListener('abort', stop); ok(); }, ms), stop = () => { clearTimeout(t); no(s.reason); }; s.addEventListener('abort', stop, { once: true }); });
/** A small copy of what the frame shows. */
const glance = (v: HTMLVideoElement, c: HTMLCanvasElement): Px | null => { if (!v.videoWidth) return null; const r = cropTo(v.videoWidth, v.videoHeight), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height); };
/** Several pictures in about a second at the full size of the camera, of which the sharpest is kept. Two canvases, however many pictures: one is the best so far. */
async function burst(v: HTMLVideoElement, s: AbortSignal): Promise<Blob> {
  const r = cropTo(v.videoWidth, v.videoHeight), look = canvas(320, 400), eye = look.getContext('2d', { willReadFrequently: true })!; let best = canvas(r.w, r.h), next = canvas(r.w, r.h), top = -1; const from = performance.now();
  try {
    for (let n = 0; n < 4 || performance.now() - from < 900; n++) {
      if (n) await pause(110, s); next.getContext('2d')!.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      eye.drawImage(next, r.w * .2, r.h * .06, r.w * .6, r.h * .5, 0, 0, 320, 400); const d = detail(eye.getImageData(0, 0, 320, 400)); if (d > top) { top = d; [best, next] = [next, best]; }
    }
    return await new Promise<Blob>((ok, no) => best.toBlob(b => b ? ok(b) : no(new Error('This picture could not be saved. Try again.')), 'image/jpeg', .94));
  } finally { [best, next, look].forEach(free); }
}

type Phase = 'ready' | 'count' | 'shoot' | 'check' | 'done' | 'fix';
const Tool = ({ k, name, on, children, ...p }: { k?: IconName; name: string; on: () => void; children?: ReactNode; disabled?: boolean }) => <button type="button" aria-label={name} title={name} onClick={on} className="grid h-12 min-w-12 place-items-center rounded-full px-2 text-[15px] tabular-nums outline-offset-2 outline-white disabled:invisible" {...p}>{k ? <Icon k={k} size={24} /> : children}</button>;
function Live({ kinds, put, end, close, files, fail }: { kinds: Kind[]; put: (k: Kind, x: Shot) => void; end: () => void; close: () => void; files: () => void; fail: (n: No) => void }) {
  const video = useRef<HTMLVideoElement>(null), [want, setWant] = useState(last.want), cam = useStream(video, want, fail), tilt = useTilt(), beep = useBeeps(), [mute, setMute] = useState(last.mute), [secs, setSecs] = useState(last.secs); useAwake();
  const [at, setAt] = useState(0), [phase, setPhase] = useState<Phase>('ready'), [left, setLeft] = useState(0), [hint, setHint] = useState<Hint | 'fits' | null>(null), [still, setStill] = useState<Shot | null>(null), [again, setAgain] = useState<Fault | null>(null), run = useRef<AbortController | null>(null), choice = useRef<((x: 'use' | 'again') => void) | null>(null), k = kinds[at], running = phase !== 'ready', main = useRef<HTMLButtonElement>(null);
  const stop = () => { run.current?.abort(); run.current = null; setPhase('ready'); setStill(null); setAgain(null); };
  useEffect(() => { main.current?.focus({ preventScroll: true }); }, [!cam, phase === 'fix']); useEffect(() => () => run.current?.abort(), []); useEffect(() => { if (!cam) stop(); }, [cam]);
  // the live picture is looked at four times a second; a hint has to be there twice in a row
  useEffect(() => { setHint(null); if (!cam || phase !== 'ready' && phase !== 'count') return; const c = canvas(214, 320); let was: unknown = null; const t = setInterval(() => { const p = video.current && glance(video.current, c); if (!p) return; const h = light(p) ?? (phase === 'count' ? place(p, k) : null); if (h === was) setHint(h); was = h; }, 250); return () => { clearInterval(t); free(c); }; }, [cam, phase, k]);
  const start = async () => {
    beep.ready(); run.current?.abort(); const { signal: s } = run.current = new AbortController();
    try {
      for (let i = at; i < kinds.length; i++) { setAt(i); const kind = kinds[i];
        for (let go = 0; ; go++) {
          setStill(null); setPhase('count'); for (let n = secs; n > 0; n--) { setLeft(n); beep.play('tick'); await pause(1000, s); }
          setPhase('shoot'); beep.play('go'); const file = await burst(video.current!, s); if (s.aborted) return; const url = URL.createObjectURL(file); setStill({ file, url, faults: [] }); setPhase('check');
          const faults = await faultsOf(kind, file); if (s.aborted) return URL.revokeObjectURL(url); const x = { file, url, faults }; put(kind, x); setStill(x);
          // once more by itself, then it goes on: whoever stands there alone must not get stuck. What is wrong is said again at the end. A camera that is too weak does not get better
          if (!faults.length || go || faults[0] === 'small') { setAgain(null); beep.play(faults.length ? 'bad' : 'done'); setPhase('done'); await pause(1100, s); break; }
          setAgain(faults[0]); beep.play('bad'); setPhase('fix'); const said = await Promise.race([new Promise<'use' | 'again'>(ok => { choice.current = ok; }), pause(3500, s)]); choice.current = null; if (said === 'use') { setAgain(null); break; }
        }
      }
      end();
    } catch (e) { if (!s.aborted) { stop(); fail('busy'); } }
  };
  /** A phone or tablet has a front and a back; a laptop has a list. */
  const flip = () => { stop(); const { front, id = '', ids } = cam!, w = navigator.maxTouchPoints > 0 ? { facing: front ? 'environment' as const : 'user' as const } : { id: ids[(ids.indexOf(id) + 1) % ids.length] }; last.want = w; setWant(w); };
  const p = POSES[k], warn = tilt && phase !== 'fix' ? 'Straighten phone' : null, step = again ? FAULT[again][0] : p.say, flaw = still?.faults[0];
  const text = !cam ? 'Allow camera' : phase === 'ready' ? warn ?? (hint && hint !== 'fits' ? hint : p.name) : phase === 'count' ? warn ?? (hint && hint !== 'fits' ? hint : left < 3 || hint === 'fits' && k === 'front' ? 'Stand still' : step) : phase === 'shoot' ? 'Stand still' : phase === 'check' ? 'Checking' : phase === 'fix' ? step : flaw ? FAULT[flaw][1] : 'Done';
  return <div className="grid h-full grid-rows-[auto_auto_minmax(0,1fr)_auto] bg-black pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] text-white select-none [@media(max-height:480px)]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] [@media(max-height:480px)]:grid-rows-[auto_minmax(0,1fr)]">
    <div className="flex h-12 items-center justify-between px-1"><Tool k="close" name="Close" on={() => { stop(); close(); }} />
      {kinds.length > 1 && <span className="flex gap-1.5" role="img" aria-label={`${at + 1} of ${kinds.length}`}>{kinds.map((x, i) => <span key={x} className={'h-1 w-7 rounded-full ' + (i <= at ? 'bg-white' : 'bg-white/30')} />)}</span>}
      <Tool k={mute ? 'mute' : 'sound'} name={mute ? 'Sound on' : 'Sound off'} on={() => { last.mute = !mute; setMute(!mute); }} /></div>
    {/* read from the other side of the room */}
    <p role="status" className="flex h-14 items-center justify-center gap-2 px-2 text-center sm:h-20 text-[min(11vw,6.5vh,3.25rem)] leading-none font-medium whitespace-nowrap [@media(max-height:480px)]:col-start-1 [@media(max-height:480px)]:row-start-2 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:text-[min(4.6vw,2.5rem)] [@media(max-height:480px)]:whitespace-normal">{phase === 'done' && !flaw && <Icon k="ok" size={36} stroke="#4ade80" />}{text}</p>
    <div className="grid min-h-0 place-items-center [container-type:size] [@media(max-height:480px)]:col-start-2 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:w-[66vh]">
      <div className="relative aspect-[2/3] w-[min(100cqw,66.666cqh)] overflow-hidden bg-neutral-900 [container-type:size]">
        <video ref={video} playsInline muted autoPlay aria-hidden="true" className={'absolute inset-0 size-full object-cover' + (cam?.front ? ' -scale-x-100' : '') + (cam ? '' : ' opacity-0')} />
        {still && <img src={still.url} alt="" className={'absolute inset-0 size-full object-cover' + (cam?.front ? ' -scale-x-100' : '')} />}
        {phase !== 'done' && phase !== 'check' && <PoseGuide k={k} mirror={!cam || cam.front} ok={hint === 'fits' && (k === 'front' || k === 'back')} />}
        {!cam && <span className="absolute inset-0 grid place-items-center [&_*]:text-white"><Spinner /></span>}
        {phase === 'count' && <span role="timer" aria-live="assertive" className={'absolute inset-0 grid justify-items-center leading-none font-medium tabular-nums [text-shadow:0_0_.08em_rgb(0_0_0/.55)] ' + (k === 'face' ? 'items-end pb-[3cqh] text-[28cqh]' : 'items-center text-[46cqh]')}>{left}</span>}
        {phase === 'shoot' && <span className="absolute inset-0 animate-out bg-white duration-500 fade-out fill-mode-forwards motion-reduce:hidden" />}
      </div></div>
    <div className="flex h-24 items-center justify-center gap-3 px-3 sm:gap-8 [@media(max-height:480px)]:col-start-3 [@media(max-height:480px)]:row-span-2 [@media(max-height:480px)]:row-start-1 [@media(max-height:480px)]:h-full [@media(max-height:480px)]:flex-col [@media(max-height:480px)]:gap-2">
      {phase === 'fix' ? <><Button ref={main} variant="outline" className="min-w-28 border-white/50 bg-black text-white hover:bg-white/10 hover:text-white dark:border-white/50 dark:bg-black" onClick={() => choice.current?.('again')}>Retake</Button><Button className="min-w-28 bg-white text-black hover:bg-white/90" onClick={() => choice.current?.('use')}>Use</Button></>
        : <><Tool k="photo" name="Choose photos" on={() => { stop(); files(); }} disabled={running} />
          <Tool name={`Timer, ${secs} seconds`} on={() => { last.secs = secs === 5 ? 10 : 5; setSecs(last.secs); }} disabled={running}>{secs} s</Tool>
          <button ref={main} type="button" disabled={!cam} onClick={running ? stop : start} className={'grid size-18 place-items-center rounded-full border-2 border-white text-[15px] font-medium outline-offset-4 outline-white disabled:opacity-40 ' + (running ? '' : 'bg-white text-black')}>{running ? 'Stop' : 'Start'}</button>
          <Tool k="flip" name="Switch camera" on={flip} disabled={running || !cam || cam.ids.length < 2} /><span className="w-12" aria-hidden="true" /></>}
    </div></div>;
}
