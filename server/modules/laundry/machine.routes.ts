// The washing machine: setting it up from a photo, a model number or its manual, and correcting what was read. With `?of=dryer` every route is about the dryer beside it.
import { z } from 'zod';
import type { Machine } from '../../../shared/types.ts';
import { hasAI, hasSearch, NOT_HERE, needBudget } from '../../ai/language.ts';
import type { Module } from '../../core/context.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { as, me } from '../../core/user.ts';
import { serve } from '../../storage/serve.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import {
  machine as current,
  FABRICS,
  manualFile,
  manualNew,
  patchMachine,
  putMachine,
  type Which,
} from './machine.ts';
import { identify } from './machine-identifier/machine-identifier.agent.ts';
import { runMachine, type Work } from './machine-job.ts';

const JOB: Record<Which, string> = { machine: 'machine.read', dryer: 'dryer.read' };
const NAME: Record<Which, string> = { machine: 'Washing machine', dryer: 'Tumble dryer' };
const whichOf = (req: { query: unknown }): Which =>
  z.object({ of: z.enum(['machine', 'dryer']).default('machine') }).parse(req.query ?? {}).of;
const NO_KEY = NOT_HERE;
const num = z.number().finite();
const programme = z.object({
  id: z.string().min(1).max(60),
  name: z.string().trim().min(1, 'Give it a name').max(60),
  use: z.enum(['wash', 'dry', 'washdry', 'other']),
  fabrics: z.array(z.enum(FABRICS)).max(14),
  special: z.enum(FABRICS).optional(),
  action: z.enum(['normal', 'mild', 'verymild']),
  temps: z.array(num.min(0).max(95)).max(12),
  spin: num.min(0).max(2000).optional(),
  kg: num.min(0.5).max(30).optional(),
  minutes: num.min(5).max(600).optional(),
  level: z.enum(['iron', 'cupboard', 'extra', 'time']).optional(),
  quick: z.boolean().optional(),
  softener: z.boolean().optional(),
  about: z.string().max(200).optional(),
  page: num.optional(),
  unsure: z.array(z.enum(['name', 'temps', 'spin', 'kg', 'fabrics', 'level'])).max(6),
  by: z.enum(['manual', 'you', 'example']),
});
const edit = z.object({
  brand: z.string().trim().max(60).optional(),
  model: z.string().trim().max(80).optional(),
  kg: num.min(1).max(30).nullish(),
  dryKg: num.min(0.5).max(30).nullish(),
  spins: z.array(num.min(0).max(2000)).max(16).optional(),
  programmes: z.array(programme).max(60).optional(),
});

export const machine: Module = r => {
  const { app, store, jobs, media } = r;
  const slow = { config: { rateLimit: { max: 20, timeWindow: '10 minutes' } } };
  /** Never throws: a reading that is done must not start again because of a file. */
  const drop = async (w: Work) => {
    try {
      await media.files.remove([manualNew(r, w.of)]);
      for (const m of w.media ?? []) {
        await media.remove(m);
      }
    } catch (e) {
      r.log.error(e);
    }
  };
  for (const which of ['machine', 'dryer'] as const) {
    jobs.on(
      JOB[which],
      async (w: Work) => {
        try {
          await runMachine(r, { ...w, of: which });
          const m = current(r, which);
          if (m?.at === w.at && m.state === 'ready') {
            const n = m.programmes.filter(p => p.unsure.length).length;
            await notify(r, {
              key: which,
              kind: 'job',
              title: `${NAME[which]} ready`,
              body: `${m.programmes.length} programmes${n ? `, ${n} to check` : ''}`,
              link: '#laundry-' + which,
            });
          }
          await drop({ ...w, of: which });
        } catch (e) {
          throw e instanceof Fail && e.code !== 'ai_down' && e.code !== 'timeout'
            ? Object.assign(e, { final: true })
            : e;
        }
      },
      {
        tries: 3,
        lane: 'machine',
        dead: (w: Work, e) => {
          if (current(r, which)?.at === w.at) {
            patchMachine(r, which, {
              state: 'failed',
              step: undefined,
              error:
                /^[A-Z][^{}<>]*$/.test(e) && e.length < 160 ? e : 'The manual could not be read',
            });
          }
          void drop({ ...w, of: which });
        },
      },
    );
  }

  const blank = (): Machine => ({
    brand: '',
    model: '',
    spins: [],
    drawer: {},
    programmes: [],
    notes: [],
    state: 'ready',
    at: Date.now(),
  });
  /** One reading at a time. A new one replaces what waits. */
  const begin = (of: Which, w: Omit<Work, 'at' | 'of'>, p: Partial<Machine> = {}) => {
    if (!hasAI()) {
      throw new Fail(409, 'no_ai', NO_KEY);
    }
    needBudget(r);
    const at = Date.now();
    unnotify(r, of);
    return store.change(() => {
      putMachine(r, of, {
        ...blank(),
        ...current(r, of),
        ...p,
        at,
        state: 'working',
        step: 'Starting',
        error: undefined,
        models: undefined,
      });
      jobs.cancel(JOB[of]);
      jobs.add(JOB[of], { ...w, of, at });
      return current(r, of);
    });
  };

  /** Brand and model from photos of the plate. Nothing is saved: the person sees it first. */
  app.post('/api/machine/photo', slow, async req => {
    if (!hasAI()) {
      throw new Fail(409, 'no_ai', 'Photos cannot be read on this server. Type the model.');
    }
    const photos: Buffer[] = [];
    for await (const p of req.parts()) {
      if (p.type === 'file') {
        photos.push(await p.toBuffer());
      }
    }
    if (!photos.length) {
      throw new Fail(400, 'no_file', 'Choose a photo first');
    }
    return { data: await identify(r, photos.slice(0, 4), whichOf(req)) };
  });
  /* people in one home share a machine: whoever comes later takes over what is already read. Only the machine, never who it belongs to */
  const others = (of: Which) => {
    const seen = new Set<string>();
    return r.people
      .all()
      .filter(u => u.id !== me())
      .map(u => ({ id: u.id, m: as(u.id, () => current(r, of)) }))
      .filter(
        (o): o is { id: string; m: Machine } =>
          !!o.m && !o.m.sample && o.m.state !== 'working' && o.m.programmes.length > 0,
      )
      .filter(({ m }) => {
        const k = `${m.brand} ${m.model}`.toLowerCase();
        return !seen.has(k) && !!seen.add(k);
      });
  };
  app.get('/api/machine/home', async req => ({
    data: others(whichOf(req)).map(({ m }) => ({ brand: m.brand, model: m.model })),
  }));
  app.post('/api/machine/home', slow, async req => {
    const b = z.object({ brand: z.string().max(60), model: z.string().max(80) }).parse(req.body);
    const of = whichOf(req);
    const o = others(of).find(({ m }) => m.brand === b.brand && m.model === b.model);
    if (!o) {
      throw new Fail(404, 'not_found', 'That machine is not here any more');
    }
    const from = as(o.id, () => manualFile(r, of));
    const has = !!(await media.files.head(from));
    if (has) {
      await media.files.copy(from, manualFile(r, of));
    }
    return store.change(() => {
      putMachine(r, of, {
        ...o.m,
        at: Date.now(),
        state: 'ready',
        step: undefined,
        error: undefined,
        found: undefined,
        ...(o.m.manual && { manual: { ...o.m.manual, file: has } }),
      });
      return current(r, of);
    }, 'Machine added');
  });
  /** Save brand and model. With a key the manual is looked for at once; without one the programmes are typed in. */
  app.post('/api/machine', slow, async req => {
    const b = z
      .object({
        brand: z.string().trim().max(60),
        model: z.string().trim().min(2, 'Type the model').max(80),
        kg: num.min(1).max(30).optional(),
      })
      .parse(req.body);
    const of = whichOf(req);
    const was = current(r, of);
    const other = !was || was.model.toLowerCase() !== b.model.toLowerCase();
    const next = {
      ...b,
      sample: undefined,
      ...(other && {
        programmes: [],
        notes: [],
        manual: undefined,
        spins: [],
        drawer: {},
        found: undefined,
        kg: b.kg,
        dryKg: undefined,
      }),
    };
    if (hasSearch()) {
      return begin(of, { from: 'find' }, next);
    }
    return store.change(() => {
      putMachine(r, of, {
        ...blank(),
        ...was,
        ...next,
        state: 'ready',
        error: undefined,
        step: undefined,
        at: Date.now(),
      });
      return current(r, of);
    }, 'Machine saved');
  });
  /** The manual itself: an address, a PDF or photos of its pages. */
  app.post('/api/machine/manual', slow, async req => {
    if (!hasAI()) {
      throw new Fail(409, 'no_ai', NO_KEY);
    }
    const of = whichOf(req);
    const m = current(r, of);
    if (!m) {
      throw new Fail(409, 'no_machine', 'Add the machine first');
    }
    if (!req.isMultipart()) {
      const b = z
        .object({ url: z.string().max(2000), title: z.string().max(200).optional() })
        .parse(req.body);
      webUrl(b.url);
      return begin(of, { from: 'url', url: b.url, title: b.title });
    }
    let pdf: Buffer | undefined;
    let name = '';
    const ids: string[] = [];
    try {
      for await (const p of req.parts({ limits: { fileSize: 60 * 1024 * 1024, files: 12 } })) {
        if (p.type === 'file') {
          const b = await p.toBuffer();
          if (b.subarray(0, 1024).includes('%PDF-')) {
            pdf = b;
            name = (p.filename ?? '').replace(/\.pdf$/i, '').slice(0, 120);
          } else {
            ids.push((await media.save(b, 'manual', { max: 2600 })).id);
          }
        }
      }
      if (!pdf && !ids.length) {
        throw new Fail(400, 'no_file', 'Choose a PDF or photos');
      }
    } catch (e) {
      for (const i of ids) {
        await media.remove(i);
      }
      throw e;
    }
    if (pdf) {
      for (const i of ids) {
        await media.remove(i);
      }
      await media.files.put(manualNew(r, of), pdf);
      return begin(of, { from: 'file', title: name || 'Manual' });
    }
    return begin(of, { from: 'photos', media: ids, title: 'Photos of the manual' });
  });
  app.get('/api/machine/manual', async (req, reply) => {
    const key = manualFile(r, whichOf(req));
    const f = await media.files.head(key);
    const no = () => new Fail(404, 'not_found', 'There is no manual');
    if (!f) {
      throw no();
    }
    return serve(
      req,
      reply,
      {
        type: 'application/pdf',
        etag: `${f.bytes}-${Math.round(f.at)}`,
        load: async () => ({
          bytes: f.bytes,
          open: async span => {
            const x = await media.files.open(key, span);
            if (!x) {
              throw no();
            }
            return x.stream;
          },
        }),
      },
      { 'content-disposition': 'inline; filename="manual.pdf"' },
    );
  });
  app.patch('/api/machine', async req => {
    const b = edit.parse(req.body);
    const of = whichOf(req);
    const m = current(r, of);
    if (!m) {
      throw new Fail(409, 'no_machine', 'Add the machine first');
    }
    if (m.state === 'working') {
      throw new Fail(409, 'busy', 'The manual is still being read');
    }
    return store.change(() => {
      putMachine(r, of, {
        ...m,
        ...b,
        sample: undefined,
        kg: b.kg === null ? undefined : (b.kg ?? m.kg),
        dryKg: b.dryKg === null ? undefined : (b.dryKg ?? m.dryKg),
        state: 'ready',
        error: undefined,
      });
      return current(r, of);
    }, 'Saved');
  });
  /** Stop reading and keep what was there. */
  app.post('/api/machine/stop', async req => {
    const of = whichOf(req);
    const m = current(r, of);
    if (!m) {
      throw new Fail(409, 'no_machine', 'Add the machine first');
    }
    return store.change(() => {
      jobs.cancel(JOB[of]);
      store.setKv(of, { ...m, at: Date.now(), state: 'ready', step: undefined, error: undefined });
      return current(r, of);
    });
  });
  /** Take the machine away. */
  app.delete('/api/machine', async req => {
    const of = whichOf(req);
    unnotify(r, of);
    return store.change(() => {
      jobs.cancel(JOB[of]);
      store.setKv(of, null);
    }, 'Machine removed');
  });
};
