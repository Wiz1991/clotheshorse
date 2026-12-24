// Everything that comes from outside: shop links and codes, order emails, receipts, size charts.
import { z } from 'zod';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { NOT_KEPT, TYPES } from '../../../shared/logic.ts';
import type { GarmentFit, GarmentType, ShopPage } from '../../../shared/types.ts';
import type { Module } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { Each } from '../../core/user.ts';
import { describe, typeOf } from '../wardrobe/garment-words.ts';
import { gmailAddress, hasGmail, leaveGmail } from './gmail.ts';
import {
  fail,
  forget,
  keep,
  liftDead,
  linkIn,
  newDraft,
  patch,
  runCut,
  runLift,
  runLink,
  runReceipt,
  runShop,
  tidyInbox,
  tidyMedia,
  type Upload,
} from './intake.ts';
import { hasMail, hostFor, type MailLogin, mailDue, runScan, testMail } from './mail.ts';
import { type Found, type Product, readProduct, shopPicture } from './product.ts';
import { codeOf } from './product-code.ts';
import { sizeChart } from './size-chart.ts';

const looked = z.object({
  text: z.string().trim().min(2, 'Type a link, a code or a few words.').max(60_000),
  draft: z.string().max(40).optional(),
});
const login = z.object({
  host: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9.-]{3,200}$/, 'That is not the name of a mail server.')
    .optional(),
  port: z.number().int().min(1).max(65535).optional(),
  user: z.string().trim().min(3).max(200),
  pass: z.string().min(1, 'The password is missing.').max(400),
  tls: z.boolean().optional(),
});
const chart = z.object({
  text: z.string().max(60_000).optional(),
  url: z.string().max(2000).optional(),
  type: z.enum(Object.keys(TYPES) as [GarmentType, ...GarmentType[]]).optional(),
  size: z.string().trim().max(40).optional(),
});
/** What the words in a web address say when the page itself says nothing: /men/trousers/pleated-wool-trousers-p0754.html */
const slug = (u: string) => {
  let p = new URL(u).pathname;
  try {
    p = decodeURIComponent(p);
  } catch {
    /* as it is */
  }
  return (
    p
      .split('/')
      .reverse()
      .map(x => typeOf(x.replace(/\.\w+$/, '').replace(/[-_+.]+/g, ' ')))
      .find(Boolean) ?? undefined
  );
};

export const imports: Module = r => {
  const { app, store, jobs, secrets } = r;
  const slow = { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } };
  const dead = (p: { id: string }, e: string) => {
    fail(r, p.id, /^[A-Z].*[.]$/.test(e) ? e : 'This could not be finished. Try again.');
  };
  jobs.on(
    'draft.link',
    p =>
      runLink(r, p).catch(e => {
        throw e instanceof Fail && e.code !== 'ai_down' ? Object.assign(e, { final: true }) : e;
      }),
    { lane: 'net', tries: 3, dead },
  );
  jobs.on('draft.shop', p => runShop(r, p), {
    lane: 'net',
    tries: 2,
    dead: p => {
      patch(r, p.id, { state: 'ready', step: undefined });
    },
  });
  jobs.on('draft.cut', p => runCut(r, p), {
    lane: 'cpu',
    tries: 1,
    dead: p => {
      patch(r, p.draft, { state: 'ready', step: undefined });
    },
  });
  let closing = false;
  app.addHook('preClose', async () => {
    closing = true;
  });
  jobs.on('draft.lift', p => runLift(r, p, () => closing), {
    lane: 'img',
    tries: 20,
    dead: p => liftDead(r, p),
  });
  jobs.on('draft.receipt', p => runReceipt(r, p), {
    lane: 'ai',
    tries: 3,
    dead: (p, e) => {
      dead(p, e);
      forget(r, p.files).catch(e => r.log.error(e));
    },
  });
  jobs.on('mail.scan', p => runScan(r, p), { lane: 'mail', tries: 4 }); // its own lane: a first scan takes minutes and must not hold up a link
  jobs.every(
    36e5,
    () => {
      if (mailDue(r)) {
        jobs.add('mail.scan', {}, { key: 'mail.scan' });
      }
    },
    90_000,
  );
  jobs.every(6 * 36e5, () => tidyMedia(r), 10 * 60_000);
  jobs.every(864e5, () => tidyInbox(r), 15 * 60_000);

  app.post('/api/lookup', slow, async req => {
    const { text, draft } = looked.parse(req.body);
    const link = linkIn(text);
    if (link) {
      webUrl(link);
    } else if (text.length < 300 && namesUnkept(text)) {
      throw new Fail(422, 'not_kept', NOT_KEPT);
    }
    const from = link || text.length > 300 ? ('link' as const) : ('code' as const);
    const old = draft ? store.need('draft', draft) : null;
    const d = old
      ? patch(r, old.id, {
          state: 'working',
          step: 'Starting',
          error: undefined,
          // what the label left in doubt still is; what an earlier shop answered is not
          notes: old.item.photos?.label
            ? old.notes?.filter(note => !note.includes('does not let this server'))
            : undefined,
          candidates: undefined,
        })!
      : newDraft(r, {
          from,
          step: 'Starting',
          ...(from === 'code' &&
            codeOf(text) && { item: { code: codeOf(text)!.code, src: { code: 'label' } } }),
        });
    jobs.add('draft.link', { id: d.id, text });
    return { ok: true, rev: store.rev(), data: d };
  });

  app.post('/api/receipts', slow, async req => {
    const media: string[] = [];
    const files: Upload[] = [];
    let text = '';
    try {
      if (req.isMultipart()) {
        for await (const p of req.parts()) {
          if (p.type === 'field') {
            if (p.fieldname === 'text') {
              text = String(p.value ?? '').slice(0, 200_000);
            }
            continue;
          }
          const b = await p.toBuffer();
          const name =
            (p.filename ?? 'the file').replace(/[^\p{L}\d ._-]/gu, '').slice(0, 80) || 'the file';
          if (!b.length) {
            continue;
          }
          if (b.subarray(0, 1024).includes('%PDF-')) {
            files.push(await keep(r, b, name, 'pdf'));
          } else if (/\.eml$/i.test(name) || p.mimetype === 'message/rfc822') {
            files.push(await keep(r, b, name, 'mail'));
          } else if (/^text\/plain/.test(p.mimetype) || /\.txt$/i.test(name)) {
            text += '\n' + b.toString('utf8').slice(0, 200_000);
          } else {
            media.push((await r.media.save(b, 'receipt', { max: 3000 })).id);
          }
        }
      } else {
        text = z.object({ text: z.string().max(200_000) }).parse(req.body).text;
      }
      if (!media.length && !files.length && text.trim().length < 5) {
        throw new Fail(
          400,
          'empty',
          'Add a picture, a PDF, a saved email or the text of a receipt.',
        );
      }
    } catch (e) {
      await forget(r, files).catch(() => {});
      throw e;
    }
    const d = newDraft(r, { from: 'receipt', step: 'Reading' });
    jobs.add('draft.receipt', { id: d.id, media, files, text });
    return { ok: true, rev: store.rev(), data: d };
  });

  app.get('/api/mail', async () => {
    const m = secrets.json<MailLogin>('mail');
    return {
      data: m
        ? {
            set: true,
            host: m.host,
            port: m.port,
            user: m.user,
            tls: m.tls,
            last: store.kv<number>('mail:last'),
          }
        : { set: false },
    };
  });
  app.put(
    '/api/mail',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async req => {
      const b = login.parse(req.body);
      const host = b.host ?? hostFor(b.user);
      if (!host) {
        throw new Fail(
          400,
          'mail_host',
          'Which mail server is it? It usually looks like imap.example.com.',
        );
      }
      const l: MailLogin = {
        host,
        port: b.port ?? 993,
        user: b.user,
        pass: /gmail|google|icloud|mail\.me|yahoo/.test(host) ? b.pass.replace(/\s/g, '') : b.pass,
        tls: b.tls ?? b.port !== 143,
      }; // app passwords are shown with spaces in them
      const t = await testMail(l);
      const was = secrets.json<MailLogin>('mail');
      store.change(() => {
        secrets.set('mail', JSON.stringify(l));
        if (was?.user !== l.user) {
          store.setKv('mail:last', null);
        }
      });
      mark(r, 'mail', 'on', 'Connected');
      return {
        ok: true,
        rev: store.rev(),
        data: { host: l.host, user: l.user, messages: t.messages },
      };
    },
  );
  // somebody came back from Google's page with the permission: note the address, then read the last months
  app.server.on('dresser:google', (part: string) => {
    if (
      part !== 'mail' ||
      (store.kv('mail:address') && store.get('integration', 'mail')?.state === 'on')
    ) {
      return; /* it was the calendar that was connected */
    }
    jobs.clear('mail.gmail');
    jobs.add('mail.gmail', {}, { key: 'mail.gmail' });
  });
  jobs.on(
    'mail.gmail',
    async () => {
      const { emailAddress } = await gmailAddress(r);
      store.change(() => {
        store.setKv('mail:address', emailAddress);
      });
      mark(r, 'mail', 'on', 'Connected');
      jobs.clear('mail.scan');
      jobs.add('mail.scan', { quiet: true }, { key: 'mail.scan' });
    },
    {
      lane: 'mail',
      tries: 3,
      dead: (_p, e) => {
        mark(r, 'mail', 'error', e);
      },
    },
  );
  app.delete('/api/google/mail', async () => {
    await leaveGmail(r);
    store.change(() => {
      store.setKv('mail:address', null);
      store.setKv('mail:gmail', null);
      if (!secrets.has('mail')) {
        store.setKv('mail:last', null);
      }
      jobs.cancel('mail.scan');
    });
    mark(r, 'mail', secrets.has('mail') ? 'on' : 'off');
    return { ok: true, rev: store.rev() };
  });
  app.delete('/api/mail', async () => {
    store.change(() => {
      secrets.set('mail', null);
      store.setKv('mail:cursor', null);
      store.setKv('mail:last', null);
      jobs.cancel('mail.scan');
    });
    mark(r, 'mail', hasGmail(r) ? 'on' : 'off');
    return { ok: true, rev: store.rev() };
  });
  app.post('/api/mail/scan', slow, async req => {
    const { months } = z
      .object({ months: z.number().int().min(1).max(120).optional() })
      .parse(req.body ?? {});
    if (!hasMail(r)) {
      throw new Fail(409, 'no_mail', 'Connect a mailbox in Settings first.');
    }
    const busy = jobs.open('mail.scan').some(j => j.state === 'running');
    if (!busy) {
      jobs.clear('mail.scan');
      jobs.add('mail.scan', { months, quiet: true }, { key: 'mail.scan' });
      mark(r, 'mail', 'on', 'Looking for order emails');
    }
    return { ok: true, rev: store.rev(), data: { busy } };
  });

  /** One product is asked about once for what it is and once for every size, so its page is kept for a minute. */
  const kept = new Each<{ u: string; f: Found } | null>(() => null);
  const page = async (u: string) => {
    const was = kept.v;
    if (was?.u === u) {
      return was.f;
    }
    const f = await readProduct(r, u, { web: false });
    if (f.state === 'ok') {
      const mine = (kept.v = { u, f });
      setTimeout(() => {
        if (kept.v === mine) {
          kept.v = null;
        }
      }, 60_000).unref();
    }
    return f;
  };
  const about = async (p: Product): Promise<ShopPage> => {
    const image = await shopPicture(r, p.images, { max: 1000 }).catch(() => null);
    return {
      shop: p.shop,
      price: p.price,
      currency: p.currency,
      ...(image && { image }),
      item: {
        ...describe(p.name, p.colour),
        name: p.name,
        ...(p.brand && { brand: p.brand }),
        comp: p.comp,
      },
    };
  };
  app.post('/api/fit/sizechart', slow, async req => {
    const { text, url, type, size } = chart.parse(req.body);
    const done = (data: {
      fit: GarmentFit;
      note?: string;
      type?: GarmentType;
      name?: string;
      sizes?: string[];
      about?: ShopPage;
    }) => ({ ok: true, rev: store.rev(), data });
    if (!text?.trim() && !url) {
      throw new Fail(400, 'empty', 'Paste the size chart, or a link to the product.');
    }
    if (type ? !size : text?.trim()) {
      throw new Fail(400, 'invalid', type ? 'Which size?' : 'Which type?');
    }
    if (text?.trim()) {
      const c = await sizeChart(r, text, type!, size!);
      return done({ fit: c.fit, note: c.note });
    }
    const u = webUrl(url!).href;
    const f = await page(u);
    const note =
      f.state === 'ok'
        ? undefined
        : f.state === 'blocked'
          ? 'This shop does not let the server read its pages. Open the size chart yourself, copy it and paste it here.'
          : f.message;
    if (!type) {
      return done({
        fit: {},
        note,
        ...(f.state === 'ok'
          ? {
              type: typeOf(f.product.name) ?? slug(u),
              name: f.product.name,
              sizes: [...new Set(f.product.sizes.map(s => s.size))],
              about: await about(f.product),
            }
          : { type: slug(u) }),
      }); // first of all: what is it?
    }
    if (f.state !== 'ok') {
      return done({ fit: {}, note });
    }
    const c = await sizeChart(r, f.html ?? f.text, type, size!, !!f.html);
    return done({ fit: c.fit, note: c.note });
  });
};
