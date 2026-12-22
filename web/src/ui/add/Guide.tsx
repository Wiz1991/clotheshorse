// The four photos of a garment: what they are called, how to take them, an outline of what they show, and what a check says in a few words.
import { advice } from '../../lib/photo.ts';
import type { CheckResult } from '../../../../shared/types.ts';
import type { Pic, ShotKind } from './queue.ts';
export const SHOT: Record<ShotKind, { name: string; tip: string }> = {
  front: { name: 'Front', tip: 'Flat on a plain sheet, in daylight' },
  texture: { name: 'Fabric', tip: 'One hand away, light from the side' },
  label: { name: 'Label', tip: 'Flat, text sharp' },
  back: { name: 'Back', tip: 'Optional' },
};
const TEE = 'M43 24 25 32 10 54l15 10 8-9v49h54V55l8 9 15-10-15-22-18-8';
export function Guide({ k, className = 'size-28' }: { k: ShotKind; className?: string }) {
  return <svg viewBox="0 0 120 120" className={'text-neutral-400 ' + className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {k === 'front' ? <><path d={TEE} /><path d="M43 24c3 14 31 14 34 0" /></> : k === 'back' ? <><path d={TEE} /><path d="M43 24c6 5 28 5 34 0" /></>
      : k === 'texture' ? <path d={[30, 45, 60, 75, 90].map(y => `M22 ${y}l9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9`).join('')} />
      : <><path d="M34 20h52v80H34z" /><path d="M44 34h32M44 44h32M44 54h20" /><path d="m45 71 3 13h16l3-13M45 73q5.500 4 11 0t11 0" /></>}
  </svg>;
}
/** What is wrong, as the thing to do next. The long version stays in lib/photo.ts. */
export function short(r?: Pick<CheckResult, 'id' | 'state' | 'label'>): string {
  if (!r) return ''; const t = r.label;
  switch (r.id) {
    case 'light': return /bright/i.test(t) ? r.state === 'bad' ? 'Too bright' : 'A bit bright' : /detail/i.test(t) ? 'Needs more light' : r.state === 'bad' ? 'Too dark' : 'A bit dark';
    case 'sharp': return r.state === 'bad' ? 'Blurred, hold still' : 'Check the focus';
    case 'weave': return 'Move closer';
    case 'read': return /blurred/i.test(t) ? 'Blurred, hold still' : /small/i.test(t) ? 'Move closer' : 'No text found';
    case 'frame': return /small/i.test(t) ? 'Move closer' : /find|background/i.test(t) ? 'Use a plain background' : 'Step back';
    case 'cast': return 'Use daylight';
    case 'size': return 'Photo is small';
  }
}
/** One line for one picture. */
export const verdict = (p: Pic) => p.state === 'failed' ? (p.error ?? 'Photo could not be opened').replace(/\.$/, '') : short(advice(p.check));
