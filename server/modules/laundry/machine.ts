// The washing machine and the dryer on file, and where their manuals are kept.
import type { Fabric, Machine, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';

export const FABRICS = [
  'cotton',
  'synthetic',
  'mixed',
  'delicate',
  'wool',
  'silk',
  'denim',
  'dark',
  'shirts',
  'sport',
  'outdoor',
  'down',
  'towels',
  'hand',
] as const satisfies Fabric[];
/** 'machine' washes, and may dry as well. 'dryer' is one that stands beside it. */
export type Which = 'machine' | 'dryer';
export const CALLED: Record<Which, string> = { machine: 'washing machine', dryer: 'tumble dryer' };
/** Where the manual is kept, and where one waits that was sent and not read yet. */
export const manualFile = (r: Dresser, of: Which = 'machine') =>
    r.media.file(of === 'dryer' ? 'manual-dryer.pdf' : 'manual.pdf'),
  manualNew = (r: Dresser, of: Which = 'machine') =>
    r.media.file(of === 'dryer' ? 'manual-dryer-new.pdf' : 'manual-new.pdf');
export const machine = (r: Dresser, of: Which = 'machine') => r.store.kv<Machine>(of);
const canDry = (m?: Machine | null) => !!m?.programmes.some(p => p.use === 'dry');
/** Puts a machine on file, inside a change. When it is the first that dries, an old "no dryer" no longer holds. */
export function putMachine(r: Dresser, of: Which, m: Machine | null) {
  const dried = canDry(machine(r, of));
  r.store.setKv(of, m);
  if (!dried && canDry(m) && r.store.kv<Partial<Settings>>('settings')?.dryer === false) {
    r.store.setSettings({ dryer: undefined });
  }
}
/** Changes what is on file. Does nothing when the machine was taken away meanwhile. */
export function patchMachine(r: Dresser, of: Which, p: Partial<Machine>) {
  const m = machine(r, of);
  if (m) {
    r.store.change(() => putMachine(r, of, { ...m, ...p }));
  }
}
