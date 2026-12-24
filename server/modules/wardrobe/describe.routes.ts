// What a garment looks like, in a sentence somebody would use to point at it: "washed-out dark grey, with a band print". It is written once, after the garment was added,
// so that the assistant finds a piece by talking about it, together with labels to match words against. The same look at the picture says which styles it belongs to.
import sharp from 'sharp';
import { slot } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { hasAI } from '../../ai/language.ts';
import type { Module } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { Each } from '../../core/user.ts';
import { type Description, describeGarments, NOTHING_SEEN } from './describer/describer.agent.ts';

const AT_ONCE = 6;
/** The picture to look at. A photo of one's own shows the real shade; from a shop, the one with only the garment. */
const picture = (i: Item) => {
  const p = i.photos;
  return (p.shown === 'shop' && p.shop) || p.front || p.cut || p.shop || p.flat;
};
/** What the description depends on. A cut-out made later from the same photo changes nothing. */
const base = (i: Item) => {
  const p = i.photos;
  return p.front ?? p.shop ?? p.cut ?? p.flat;
};
export const needsLook = (i: Item) =>
  (i.look === undefined || i.labels === undefined) && !!picture(i);

/** A description that is there already stays, and so do styles that somebody chose or that follow from the kind of garment. */
function withDescription(item: Item, { look, styles, labels }: Description): Item {
  const isStyled = item.styles || item.home || item.sport || slot(item) === 'base';
  return {
    ...item,
    look: item.look ?? look,
    labels: item.labels ?? labels,
    ...(!isStyled && styles.length && { styles, src: { ...item.src, styles: 'photo' as const } }),
  };
}

export const describe: Module = r => {
  const { app, store, jobs, media } = r;
  let closing = false;
  app.addHook('onClose', async () => {
    closing = true;
  });
  const each = new Each(() => ({
    t: undefined as NodeJS.Timeout | undefined,
    /** the service did not answer several times: leave it alone until then */ until: 0,
  }));
  const timers = new Set<NodeJS.Timeout>();
  jobs.on(
    'item.look',
    async () => {
      let alone = 0;
      for (const tried = new Set<string>(); !closing; ) {
        const some = store
          .all('item')
          .filter(i => needsLook(i) && !tried.has(i.id))
          .slice(0, alone-- > 0 ? 1 : AT_ONCE);
        if (!some.length) {
          return;
        }
        some.forEach(i => tried.add(i.id));
        const shots = await Promise.all(
          some.map(async i => {
            try {
              return await sharp(await media.read(picture(i)!))
                .resize(768, 768, { fit: 'inside', withoutEnlargement: true })
                .flatten({ background: '#ffffff' })
                .jpeg({ quality: 82 })
                .toBuffer();
            } catch {
              return null;
            }
          }),
        );
        const have = some.flatMap((i, k) => (shots[k] ? [{ i, shot: shots[k]! }] : []));
        if (!have.length) {
          continue;
        }
        let described: Description[];
        try {
          described = await describeGarments(
            r,
            have.map(({ i, shot }) => ({ item: i, picture: shot })),
          );
        } catch (e) {
          if (!(e instanceof Fail) || e.code === 'ai_down') {
            throw e;
          }
          if (e.code !== 'unreadable') {
            return; // no money left or no model that sees: later is soon enough
          }
          // one of them cannot be described: one by one, and the one it was is not asked about again
          if (have.length > 1) {
            alone = have.length;
            for (const h of have) {
              tried.delete(h.i.id);
            }
            continue;
          }
          described = [NOTHING_SEEN];
        }
        store.change(() => {
          for (const [k, { i }] of have.entries()) {
            const now = store.get('item', i.id);
            if (now && needsLook(now) && base(now) === base(i)) {
              store.put('item', withDescription(now, described[k]));
            }
          }
        });
      }
    },
    {
      lane: 'look',
      tries: 3,
      dead: () => {
        each.v.until = Date.now() + 36e5;
      },
    },
  );
  const start = () => {
    if (hasAI() && store.all('item').some(needsLook)) {
      jobs.add('item.look', {}, { key: 'item.look' });
    }
  };
  jobs.every(6 * 36e5, start, 20_000);
  // a few seconds after the last change, so that several things added in a row are looked at together
  const changed = () => {
    const e = each.v;
    if (e.t || e.until > Date.now() || !hasAI()) {
      return;
    }
    const t = setTimeout(() => {
      timers.delete(t);
      e.t = undefined;
      start();
    }, 2500).unref();
    timers.add(t);
    e.t = t;
  };
  store.on('change', changed);
  app.addHook('onClose', async () => {
    store.off('change', changed);
    for (const t of timers) {
      clearTimeout(t);
    }
  });
};
