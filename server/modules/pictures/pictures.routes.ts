// Recreated flat lays, body photos and try-on. Pictures are proposals: the real photo is never replaced or removed by any of this.
import sharp from 'sharp';
import { z } from 'zod';
import { kindOf, slot } from '../../../shared/logic.ts';
import type { BodyPhoto, FlatLay, Item, PictureCall, TryOn } from '../../../shared/types.ts';
import { plainFlat, plainTry } from '../../ai/abilities.ts';
import {
  afford,
  type Book,
  CANCELLED,
  choose,
  hasPictures,
  make,
  NO_KEY,
  waitingAt,
} from '../../ai/picture-models.ts';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { Retry } from '../../core/jobs.ts';
import { Fail, id } from '../../core/store.ts';
import { isAway } from '../../storage/storage.ts';
import { alike, compare, judge, type Known, matchColour, partsOf, plainCut } from './fidelity.ts';
import { lift, tile } from './lift.ts';
import {
  bestPhoto,
  board,
  category,
  dressed,
  drift,
  framePhoto,
  garmentPic,
  ground,
  NOT_YET,
  onGround,
  photoFaults,
  photoProblems,
  pickModel,
  plainText,
  priceOf,
  refuse,
  tryFinds,
  tryPrompt,
} from './try-on.ts';

const PASS = 0.4;
const MINUTE = 6e4; // below this a recreated picture is a different garment and is not offered
const PATTERN: Record<Item['pattern'], string> = {
  plain: '',
  stripe: 'striped ',
  check: 'checked ',
  print: 'printed ',
  colourblock: 'colour-block ',
};
/** The instruction for a flat lay, built only from what is known about this one garment. */
export function flatPrompt(
  i: Item,
  o: { closeup?: number; back?: number; parts?: string[] } = {},
): string {
  const s = slot(i);
  const shoes = s === 'shoes';
  const name =
    `${plainText(i.colour, 30).toLowerCase()} ${PATTERN[i.pattern] ?? ''}${kindOf(i)}`.trim();
  const lay = shoes
    ? 'the pair side by side, seen from the same angle as in picture 1'
    : i.type === 'bag'
      ? 'standing upright, seen straight from the front'
      : `laid flat, front side up, seen straight from above, upright and straight${['top', 'mid', 'outer', 'full'].includes(s) ? ', sleeves relaxed at the sides' : ''}`;
  return `Picture 1 is a photo of one real garment, a ${name}, cut out of its background.${o.closeup ? ` Picture ${o.closeup} is a close-up of its cloth: use it only for the weave. The colour is the one in picture 1.` : ''}${o.back ? ` Picture ${o.back} shows its back: use it only to understand the garment, never show it.` : ''}
Make a plain catalogue picture of this very same garment: ${lay}, creases smoothed by hand, the whole piece in the frame with an even margin, on an empty even ground of colour ${ground(i.hex)}, soft even daylight, almost no shadow.
It must be the same garment, not a similar one. Main colour ${/^#[0-9a-f]{6}$/i.test(i.hex) ? i.hex : 'as in picture 1'}, cloth: ${i.texture}. Keep the exact proportions, width, length, collar, closure, seams, pockets, cuffs and hem.${i.pattern !== 'plain' ? ` Keep the ${({ stripe: 'stripes', check: 'checks', print: 'print', colourblock: 'colour blocks' } as Record<string, string>)[i.pattern]} exactly: same colours, same width, same number, same places.` : ''}${o.parts?.length ? ` It has: ${o.parts.map(p => plainText(p, 80)).join('; ')}.` : ''}
Add nothing, remove nothing, improve nothing. Keep signs of wear. Words and logos stay letter for letter, in the same place and size; if one cannot be read, leave it as unclear as it is. Do not invent what cannot be seen. No person, hanger, props, extra labels, text, border or watermark.`;
}
/** Words on a garment, when the language files are there. Cloth easily looks like letters, so the inside of the body is read at two sizes: `sure` keeps only what both agree on. */
export async function reader(): Promise<Known['read']> {
  const { canRead, readPrint } = await import('../capture/ocr.ts').catch(() => ({
    canRead: () => false,
    readPrint: async () => '',
  }));
  if (!canRead()) {
    return;
  }
  const seen = new WeakMap<Buffer, Promise<[string[], string[]]>>(); // the real one is compared with each version
  const words = async (b: Buffer, cx: number, cy: number) => {
    const m = await sharp(b).metadata();
    const part = (x: number, y: number) => ({
      left: Math.round((m.width! * (1 - x)) / 2),
      top: Math.round((m.height! * (1 - y)) / 2),
      width: Math.round(m.width! * x),
      height: Math.round(m.height! * y),
    });
    const [r, g, k] = await sharp(await sharp(b).extract(part(0.3, 0.5)).flatten().toBuffer())
      .resize(1, 1, { fit: 'fill' })
      .raw()
      .toBuffer();
    const pic = await sharp(
      await sharp(b)
        .flatten({ background: { r, g, b: k } })
        .extract(part(cx, cy))
        .toBuffer(),
    )
      .blur(1.4)
      .png()
      .toBuffer();
    // without something clearly lighter or darker on it there is no print, only grain that would be read as letters
    const v = [...(await sharp(pic).greyscale().resize({ width: 220 }).raw().toBuffer())].sort(
      (a, b) => a - b,
    );
    if (v[Math.floor(v.length * 0.995)] - v[Math.floor(v.length * 0.005)] < 45) {
      return [];
    }
    const t = await readPrint([pic]);
    return [
      ...new Set(
        t
          .split(/\s+/)
          .map(x => x.replace(/[^\p{L}\p{N}]/gu, ''))
          .filter(x => x.length > 2),
      ),
    ];
  };
  return async (b, sure) => {
    const got =
      seen.get(b) ??
      (async (): Promise<[string[], string[]]> => [
        await words(b, 0.58, 0.72),
        await words(b, 0.5, 0.56),
      ])();
    seen.set(b, got);
    const [x, y] = await got;
    const both = x.filter(p => y.some(q => alike(p, q) > 0.85));
    return sure ? (both.length > 12 ? [] : both) : [...x, ...y];
  };
}
const sum = (c: PictureCall[] = []) =>
  Math.round(c.reduce((a, x) => a + (x.usd ?? 0), 0) * 1e4) / 1e4;

export const images: Module = r => {
  const { app, store, media, jobs, log } = r;
  const said = (e: string) => e.replace(/\s*Trying again soon\.$/, ' Try again later.');
  let closing = false;
  app.addHook('preClose', async () => {
    closing = true;
  });
  /** Orders are written into the record they belong to, so they survive a restart. */
  const book = (kind: 'flatlay' | 'tryon', key: string): Book => ({
    calls: () => store.get(kind, key)?.calls ?? [],
    alive: () => store.get(kind, key)?.state === 'working',
    stopping: () => closing,
    save: c => {
      const d = store.get(kind, key);
      if (!d) {
        return;
      }
      const rest = (d.calls ?? []).filter(
        x => x.key !== c.key || (x.state === 'failed' && x.at !== c.at),
      );
      d.calls = [...rest, c];
      d.cost = sum(d.calls);
      store.put(kind as 'flatlay', d as FlatLay);
    },
  });
  const step = (kind: 'flatlay' | 'tryon', key: string, text: string) =>
    store.change(() => {
      const d = store.get(kind, key);
      if (d?.state === 'working') {
        store.put(kind as 'flatlay', { ...d, step: text } as FlatLay);
      }
    });
  const finish = (kind: 'flatlay' | 'tryon', key: string, p: Partial<FlatLay & TryOn>) =>
    store.change(() => {
      const d = store.get(kind, key);
      if (d) {
        store.put(kind as 'flatlay', { ...d, step: undefined, ...p } as FlatLay);
      }
    });
  /** Faults in our own code are tried three times; waiting for a service may take longer. */
  const guard =
    (
      kind: 'flatlay' | 'tryon',
      run: (key: string) => Promise<void>,
      find: (p: any, tries: number) => string | null,
    ) =>
    async (p: any, j: { tries: number }) => {
      const key = find(p, j.tries);
      if (!key) {
        return;
      }
      try {
        await run(key);
      } catch (e: any) {
        if (e instanceof Retry || isAway(e)) {
          step(kind, key, e.message);
          throw e;
        }
        if (e instanceof Fail) {
          throw Object.assign(e, { final: true });
        }
        if (e?.final) {
          throw e;
        }
        log.error({ kind, err: String(e?.message ?? e) }, 'picture job');
        throw Object.assign(
          new Error('Something went wrong while making the picture. Nothing of yours was changed.'),
          { final: j.tries >= 3 },
        );
      }
    };

  /* ---------- flat lays ---------- */
  const working = (itemId: string) =>
    store.all('flatlay').find(f => f.itemId === itemId && f.state === 'working');
  const begin = (itemId: string) =>
    store.change(() => {
      for (const f of store.all('flatlay')) {
        if (f.itemId === itemId) {
          store.del('flatlay', f.id);
        }
      }
      return store.put('flatlay', {
        id: id('f'),
        itemId,
        state: 'working',
        step: 'Waiting to start',
        candidates: [],
        created: Date.now(),
      });
    }).data!;
  async function flat(key: string) {
    const f = store.need('flatlay', key);
    const item = store.get('item', f.itemId);
    if (!item) {
      store.change(() => store.del('flatlay', key));
      return;
    }
    const p = item.photos;
    const src = p.cut ?? p.front;
    if (!src && p.shop) {
      // only the shop's pictures, of somebody wearing it
      const shots: Buffer[] = [];
      for (const m of [p.shop, ...(p.more ?? [])].slice(0, 4)) {
        if (media.row(m)) {
          shots.push(await media.read(m));
        }
      }
      const got = await lift(r, item, shots, {
        book: book('flatlay', key),
        key: 'lift',
        tell: t => step('flatlay', key, t),
      });
      return void finish(
        'flatlay',
        key,
        got
          ? { state: 'ready', candidates: [got], error: undefined }
          : { state: 'failed', error: 'No picture came close enough to the shop photo.' },
      );
    }
    if (!src) {
      throw new Fail(
        422,
        'no_picture',
        'There is no photo of this item to work from. Add one first.',
      );
    }
    const model = waitingAt(f.calls) ?? choose('flat');
    if (!model) {
      throw new Fail(409, 'no_images', NO_KEY);
    }
    const real = p.cut ? await media.read(p.cut) : await tile(await media.read(src));
    const extra = async (m?: string) =>
      m && (await media.exists(m))
        ? sharp(await media.read(m))
            .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
            .flatten({ background: '#fff' })
            .jpeg({ quality: 92 })
            .toBuffer()
        : null;
    const main = await onGround(real, item.hex);
    const close = await extra(p.texture);
    const behind = await extra(p.back);
    const pics = [main, ...(close ? [close] : []), ...(behind ? [behind] : [])];
    let parts = f.parts;
    if (!parts) {
      step('flatlay', key, 'Listing the details to keep');
      parts = await partsOf(r, pics);
      finish('flatlay', key, { parts, step: 'Making two versions' });
    } else {
      step('flatlay', key, 'Making two versions');
    }
    const raw = await make(
      r,
      model,
      {
        what: 'flatlay',
        prompt: flatPrompt(item, {
          closeup: close ? 2 : undefined,
          back: behind ? (close ? 3 : 2) : undefined,
          parts,
        }),
        images: pics,
        n: 2,
        ratio: 5 / 6,
      },
      book('flatlay', key),
      'flat',
    );
    step('flatlay', key, 'Comparing them with your photo');
    const read = await reader();
    const done: FlatLay['candidates'] = [];
    const known: Known = { type: item.type, pattern: item.pattern, read };
    for (const m of raw) {
      try {
        let cut = await tile(await media.read(m));
        const even = await matchColour(real, cut);
        if (even) {
          cut = even.image;
        }
        let v = await compare(real, cut, known);
        if (v.score >= PASS) {
          v = await judge(r, real, cut, v, parts);
        }
        if (even) {
          v.checks = v.checks.map(c =>
            c.name === 'Colour' && c.ok
              ? { ...c, note: 'Brought back to the colour in your photo.' }
              : c,
          );
        }
        log.info(
          { model: model.id, score: v.score, failed: v.checks.filter(c => !c.ok).map(c => c.name) },
          'flat lay checked',
        );
        done.push({
          media: v.score >= PASS ? (await media.save(cut, 'flat')).id : '',
          model: model.id,
          score: v.score,
          checks: v.checks,
        });
      } catch (e: any) {
        log.warn({ err: String(e?.message ?? e) }, 'a flat lay could not be checked');
      }
    }
    const good = done.filter(c => c.media).sort((a, b) => b.score - a.score);
    const why = [
      ...new Set(done.flatMap(c => c.checks.filter(x => !x.ok && x.note).map(x => x.note!))),
    ]
      .slice(0, 2)
      .join(' ');
    finish(
      'flatlay',
      key,
      good.length
        ? { state: 'ready', candidates: good, error: undefined }
        : {
            state: 'failed',
            error: `Neither version came close enough to your photo. ${why}`.trim(),
          },
    );
  }
  jobs.on(
    'flatlay',
    guard('flatlay', flat, (p: { itemId: string }, tries) => {
      const w = working(p.itemId);
      if (w) {
        return w.id;
      }
      if (!store.get('item', p.itemId)) {
        return null;
      }
      // asked for by another part of the app: make the record here. After a restart a finished one means the work was already done and paid.
      return tries > 1 && store.all('flatlay').some(f => f.itemId === p.itemId)
        ? null
        : begin(p.itemId).id;
    }),
    {
      tries: 20,
      lane: 'img',
      dead: (p: { itemId: string }, e) => {
        const w = working(p.itemId);
        if (w && e !== CANCELLED) {
          finish('flatlay', w.id, { state: 'failed', error: said(e) });
        }
      },
    },
  );
  app.post<{ Params: { id: string } }>('/api/items/:id/flatlay', async req => {
    const item = store.need('item', req.params.id);
    if (!hasPictures()) {
      throw new Fail(409, 'no_images', NO_KEY);
    }
    if (!item.photos?.cut && !item.photos?.front && !item.photos?.shop) {
      throw new Fail(
        422,
        'no_picture',
        'There is no photo of this item to work from. Add one first.',
      );
    }
    const now = working(item.id);
    if (now) {
      return { data: plainFlat(now) };
    }
    const m = choose('flat');
    if (!m) {
      throw new Fail(409, 'no_images', NO_KEY);
    }
    await afford(
      r,
      m.price(
        { what: 'flatlay', prompt: '', images: [Buffer.alloc(0)], n: 2, ratio: 5 / 6 },
        m.batch > 1 ? 2 : 1,
      ),
    );
    const f = begin(item.id);
    jobs.add('flatlay', { itemId: item.id }, { key: 'flatlay:' + item.id });
    return { data: plainFlat(f) };
  });
  app.post<{ Params: { id: string } }>('/api/flatlays/:id/choose', async req => {
    const { media: pick } = z.object({ media: z.string().max(40).nullable() }).parse(req.body);
    const f = store.need('flatlay', req.params.id);
    if (pick && !f.candidates.some(c => c.media === pick)) {
      throw new Fail(404, 'not_found', 'That picture is not one of these.');
    }
    return store.change(
      () => {
        const item = store.need('item', f.itemId);
        const photos = { ...item.photos };
        if (pick) {
          photos.flat = pick;
          photos.shown = 'flat';
        } else {
          delete photos.flat;
          photos.shown = photos.cut ? 'cut' : photos.front ? 'front' : 'shop';
        }
        store.del('flatlay', f.id);
        return store.put('item', { ...item, photos, updated: Date.now() });
      },
      pick ? 'Picture changed' : 'Real photo kept',
    );
  });
  app.delete<{ Params: { id: string } }>('/api/flatlays/:id', async req => {
    const f = store.need('flatlay', req.params.id);
    return store.change(
      () => {
        store.del('flatlay', f.id);
      },
      f.state === 'working' ? undefined : 'Discarded',
    );
  });

  /* ---------- body photos ---------- */
  const adult = () => {
    if (store.settings().adultConfirmed !== true) {
      throw NOT_YET.adult();
    }
  };
  const taken = async (req: Req) => {
    const f = await req.file();
    if (!f) {
      throw new Fail(400, 'no_file', 'Choose a photo first.');
    }
    const buf = await f.toBuffer();
    const field = (k: string) => (f.fields[k] as any)?.value;
    return {
      buf,
      field,
      kind: z
        .enum(['front', 'threequarter', 'side', 'back', 'face'])
        .parse(field('kind') ?? 'front'),
    };
  };
  const unreadable = () =>
    new Fail(
      415,
      'bad_image',
      'That file is not a picture this app can read. JPEG, PNG and WebP work.',
    );
  /** What the camera screen asks after each picture, while nothing is kept yet. Looks and forgets. */
  app.post('/api/body/check', async req => {
    const { buf, kind } = await taken(req);
    return {
      data: await photoFaults(buf, kind).catch(() => {
        throw unreadable();
      }),
    };
  });
  app.post('/api/body/photos', async req => {
    adult();
    const { buf, field, kind } = await taken(req);
    let bad: string[];
    try {
      bad = await photoProblems(buf, kind);
    } catch {
      throw unreadable();
    }
    if (bad.length && field('anyway') !== '1') {
      throw new Fail(422, 'photo_check', bad.join(' '));
    }
    const m = await media.save(buf, 'body', { max: 3000 });
    const saved = store.change(() => {
      for (const o of store.all('bodyphoto')) {
        if (o.kind === kind) {
          store.del('bodyphoto', o.id);
        }
      }
      return store.put('bodyphoto', { id: m.id, kind, at: Date.now() } satisfies BodyPhoto);
    }, 'Photo added');
    if (kind !== 'face') {
      await tryFinds(r).catch(e => r.log.error(e));
    }
    return { ...saved, notes: bad }; // finds from before this photo get their picture now
  });
  app.delete<{ Params: { id: string } }>('/api/body/photos/:id', async req => {
    store.need('bodyphoto', req.params.id);
    return store.change(() => {
      store.del('bodyphoto', req.params.id);
    }, 'Photo deleted');
  });

  /* ---------- try-on ---------- */
  /** Take back a picture that was never ordered, or one that is no longer needed. */
  const forget = (t: TryOn) =>
    store.change(() => {
      store.del('tryon', t.id);
      const d = t.deal ? store.get('deal', t.deal) : undefined;
      if (d?.tryon === t.id) {
        store.put('deal', { ...d, tryon: undefined });
      }
    });
  async function wear(key: string) {
    const t = store.need('tryon', key);
    const find = t.deal ? store.get('deal', t.deal) : undefined;
    if (t.deal && !t.calls?.length && (!find || find.state === 'hidden')) {
      forget(t);
      return;
    } // discarded before its turn came
    const items = dressed(r, t);
    const no = refuse(items);
    if (no) {
      throw no;
    }
    adult();
    if (!store.get('bodyphoto', t.photo)) {
      throw new Fail(409, 'no_photo', 'The photo of you is gone. Add one, then try again.');
    }
    const model = waitingAt(t.calls) ?? pickModel(r, items);
    if (!model) {
      throw new Fail(409, 'no_images', NO_KEY);
    }
    step('tryon', key, items.length > 1 ? 'Dressing you in the whole outfit' : 'Putting it on');
    const mine = store.get('bodyphoto', t.photo)!;
    const { image: person, ratio } = await framePhoto(await media.read(t.photo));
    const got = await Promise.all(
      items.map(async i => {
        const g = garmentPic(i)!;
        return { item: i, buf: await media.read(g.id), plain: g.plain };
      }),
    );
    const one = items.length > 1 && model.refs < items.length + 1;
    const face =
      !one && model.refs > items.length + 1 && mine.kind !== 'back'
        ? store.all('bodyphoto').find(p => p.kind === 'face')
        : undefined;
    const clothes = one
      ? [await board(got)]
      : await Promise.all(got.map(g => onGround(g.buf, g.item.hex)));
    const close = face
      ? [
          await sharp(await media.read(face.id))
            .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 92 })
            .toBuffer(),
        ]
      : [];
    const [m] = await make(
      r,
      model,
      {
        what: 'tryon',
        prompt: tryPrompt(items, store.settings().body ?? {}, {
          board: one,
          face: face ? items.length + 2 : undefined,
          short: model.from === 'fashn',
        }),
        images: [person, ...clothes, ...close],
        n: 1,
        ratio,
        category: category(items[0]),
        plain: got[0].plain,
      },
      book('tryon', key),
      'try',
    );
    step('tryon', key, 'Checking that only the clothes changed');
    const checks = await drift(person, await media.read(m), {
      hat: items.some(i => i.type === 'cap' || i.type === 'beanie'),
      kind: mine.kind,
    }).catch(() => []);
    store.change(() => {
      if (!store.get('tryon', key)) {
        return;
      }
      finish('tryon', key, { state: 'ready', media: m, model: model.id, checks });
      const d = t.deal && store.get('deal', t.deal);
      if (d && d.tryon !== key) {
        store.put('deal', { ...d, tryon: key });
      }
      if (t.deal) {
        for (const x of store.all('tryon')) {
          if (x.deal === t.deal && x.id !== key) {
            store.del('tryon', x.id);
          }
        }
      }
    }); // the newest picture of a find takes the place of the last one
  }
  jobs.on(
    'tryon',
    guard('tryon', wear, (p: { id: string }) =>
      store.get('tryon', p.id)?.state === 'working' ? p.id : null,
    ),
    {
      tries: 20,
      lane: 'img',
      dead: (p: { id: string; auto?: boolean }, e) => {
        const t = store.get('tryon', p.id);
        if (t && p.auto && !t.calls?.length) {
          forget(t);
        } else {
          finish('tryon', p.id, { state: 'failed', error: said(e) });
        }
      },
    },
  );
  app.post('/api/tryon', async req => {
    const b = z
      .object({
        ids: z
          .array(z.string().max(60))
          .min(1, 'Pick something to try on.')
          .max(8, 'Try at most eight items at once.'),
        photo: z.string().max(60).optional(),
      })
      .parse(req.body);
    const ids = [...new Set(b.ids)];
    adult();
    const items = dressed(r, { ids });
    const no = refuse(items);
    if (no) {
      throw no;
    }
    if (!hasPictures()) {
      throw NOT_YET.key();
    }
    const photo = b.photo ? store.need('bodyphoto', b.photo) : bestPhoto(store.all('bodyphoto'));
    if (!photo || photo.kind === 'face') {
      throw NOT_YET.photo();
    }
    const model = pickModel(r, items);
    if (!model) {
      throw NOT_YET.key();
    }
    const order = items.map(i => i.id);
    const same = store
      .all('tryon')
      .find(
        t =>
          !t.deal && t.state === 'working' && t.photo === photo.id && t.ids.join() === order.join(),
      );
    if (same) {
      return { data: plainTry(same) };
    }
    await afford(r, priceOf(model, items));
    const t = store.change(() =>
      store.put('tryon', {
        id: id('t'),
        ids: order,
        photo: photo.id,
        state: 'working',
        step: 'Waiting to start',
        model: model.id,
        created: Date.now(),
      }),
    ).data!;
    jobs.add('tryon', { id: t.id }, { key: 'tryon:' + t.id, at: 1 });
    return { data: plainTry(t) }; // at 1: somebody is looking at the screen, so it goes before the flat lays
  });
  app.patch<{ Params: { id: string } }>('/api/tryon/:id', async req => {
    const { keep } = z.object({ keep: z.boolean() }).parse(req.body);
    return store.change(() =>
      plainTry(store.put('tryon', { ...store.need('tryon', req.params.id), keep })),
    );
  });
  app.delete<{ Params: { id: string } }>('/api/tryon/:id', async req => {
    const t = store.need('tryon', req.params.id);
    return store.change(
      () => {
        store.del('tryon', t.id);
      },
      t.state === 'working' ? undefined : 'Try-on deleted',
    );
  });

  /* ---------- upkeep ---------- */
  /** Deleted pictures really go once they can no longer be brought back by undo. Work that lost its job is not left spinning. */
  async function tidy(now = Date.now()) {
    const queued = new Set(
      jobs.open('flatlay', 'tryon').map(j => `${j.kind}:${j.payload.itemId ?? j.payload.id}`),
    );
    const off = new Set(store.unkept().map(i => i.id));
    for (const f of store.all('flatlay')) {
      if (!off.has(f.itemId) && !store.get('item', f.itemId) && f.created < now - 10 * MINUTE) {
        store.change(() => store.del('flatlay', f.id));
      } else if (
        f.state === 'working' &&
        f.created < now - 2 * MINUTE &&
        !queued.has('flatlay:' + f.itemId)
      ) {
        jobs.add('flatlay', { itemId: f.itemId }, { key: 'flatlay:' + f.itemId });
      }
    }
    for (const t of store.all('tryon')) {
      if (t.state === 'working' && t.created < now - 2 * MINUTE && !queued.has('tryon:' + t.id)) {
        jobs.add('tryon', { id: t.id }, { key: 'tryon:' + t.id });
      }
    }
    // the picture of a discarded find goes once undo has run out; the find itself and its shop picture stay
    for (const t of store.all('tryon')) {
      if (t.deal && t.state !== 'working') {
        const d = store.get('deal', t.deal);
        if (
          !d
            ? t.created < now - 11 * MINUTE
            : d.state === 'hidden' && (d.discarded ?? 0) < now - 11 * MINUTE
        ) {
          forget(t);
        }
      }
    }
    const old = media.old(now - 10 * MINUTE, ['flat', 'tryon', 'body', 'raw']);
    if (!old.length) {
      return;
    }
    const used = store.mentions([], now);
    for (const i of old) {
      if (!used.includes(i)) {
        await media.remove(i);
      }
    }
  }
  jobs.every(5 * MINUTE, () => tidy(), 20_000);
  (r as Dresser & { tidyPictures?: typeof tidy }).tidyPictures = tidy; // by hand in tests
  r.people.forAll(() => {
    void tryFinds(r).catch(e => log.error(e));
  }); // finds from before there was a service for pictures get theirs now
};
