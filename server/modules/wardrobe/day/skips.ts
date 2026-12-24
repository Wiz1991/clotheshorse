// Outfits that were suggested and passed over.
import { DAY, look, outfitOf, wday } from '../../../../shared/logic.ts';
import type { Store } from '../../../core/store.ts';

const REMEMBERED = 60 * DAY;

/** When each outfit was passed over, by the ids of its pieces with commas between them. */
type Skips = Record<string, number[]>;

export function skipsOf(store: Store) {
  const all = () => store.kv<Skips>('skips') ?? {};
  const saveAll = (skips: Skips) => store.setKv('skips', Object.keys(skips).length ? skips : null);
  const keyOf = (ids: string[]) =>
    look(outfitOf(ids.flatMap(itemId => store.get('item', itemId) ?? [])));

  /** Passed over. The same outfit counts once a day, however often it comes round. */
  const skip = (ids: string[], now = Date.now()) => {
    const key = keyOf(ids);
    const recent = Object.fromEntries(
      Object.entries(all()).filter(([, times]) => now - times.at(-1)! < REMEMBERED),
    );
    const times = recent[key] ?? [];
    if (key.length > 1 && !times.some(time => wday(time) === wday(now))) {
      saveAll({ ...recent, [key]: [...times, now].slice(-2) });
    }
  };
  /** It is worn after all. */
  const unskip = (ids: string[]) => {
    const { [keyOf(ids)]: wasSkipped, ...others } = all();
    if (wasSkipped) {
      saveAll(others);
    }
  };
  const forgetItems = (deleted: Set<string>) => {
    const skips = Object.entries(all());
    const kept = skips.filter(([key]) => !key.split(',').some(itemId => deleted.has(itemId)));
    if (kept.length < skips.length) {
      saveAll(Object.fromEntries(kept));
    }
  };
  return { skip, unskip, forgetItems };
}
