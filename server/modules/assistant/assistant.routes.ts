// The conversation with the assistant. One for each person, kept on the server; an answer goes on being made when the page is closed, and can be picked up again.
import { Readable } from 'node:stream';
import { z } from 'zod';
import { pack } from '../../../shared/logic.ts';
import type { Deed } from '../../../shared/orders.ts';
import type { ChatAsk, ChatDone, ChatMessage, ChatPart } from '../../../shared/types.ts';
import type { Module } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { Each } from '../../core/user.ts';
import { modelTurn, ruleTurn } from './assistant.ts';
import { PAGE } from './context.ts';
import { fulfil } from './deeds.ts';
import type { Pending } from './plan-rules.ts';
import { remarks } from './plans/remarks.ts';
import type { Turn } from './turn.ts';

interface Kept {
  messages: ChatMessage[];
  pending?: Pending /** what waits for a tap on a picture, by the id of the question */;
  asks?: Record<string, Deed>;
}
/** How much is kept. Older messages go first. */
const MOST = 80;
const BYTES = 120_000;
const KEY = 'chat'; /** a button to try again stands next to it */
const DOWN = 'Not available right now.';
/** An answer in the making. Everything said so far is kept for a page that comes back to it. */
class Run {
  said: string[] = [];
  open = true;
  stop = new AbortController();
  #heard = new Set<{ next: (s: string) => void; end: () => void }>();
  say(chunk: Record<string, unknown>) {
    const s = `data: ${JSON.stringify(chunk)}\n\n`;
    this.said.push(s);
    for (const h of this.#heard) {
      h.next(s);
    }
  }
  end() {
    if (!this.open) {
      return;
    }
    this.open = false;
    const s = 'data: [DONE]\n\n';
    this.said.push(s);
    for (const h of this.#heard) {
      h.next(s);
      h.end();
    }
    this.#heard.clear();
  }
  /** From the beginning, whenever somebody starts to listen. */
  listen(): Readable {
    const out = new Readable({ read() {} });
    for (const s of this.said) {
      out.push(s);
    }
    if (!this.open) {
      out.push(null);
      return out;
    }
    const h = {
      next: (s: string) => {
        out.push(s);
      },
      end: () => {
        out.push(null);
      },
    };
    this.#heard.add(h);
    out.on('close', () => {
      this.#heard.delete(h);
    });
    return out;
  }
}
const HEAD = {
  'content-type': 'text/event-stream; charset=utf-8',
  'x-vercel-ai-ui-message-stream': 'v1',
  'x-accel-buffering': 'no',
};

export const chat: Module = r => {
  const { app, store, log } = r;
  const runs = new Each<Run | null>(() => null);
  const live = new Set<Run>();
  const load = (): Kept => store.kv<Kept>(KEY) ?? { messages: [] };
  const save = (k: Kept) => {
    let m = k.messages.slice(-MOST);
    while (m.length > 2 && JSON.stringify(m).length > BYTES) {
      m = m.slice(1);
    }
    while (m.length && m[0].role !== 'user') {
      m = m.slice(1);
    }
    const open = new Set(
      m.flatMap(x =>
        x.parts.flatMap(p => (p.type === 'data-ask' && p.data.state === 'open' ? [p.data.id] : [])),
      ),
    );
    const asks = Object.entries(k.asks ?? {}).filter(([q]) => open.has(q));
    store.setKv(
      KEY,
      m.length
        ? {
            messages: m,
            ...(k.pending && { pending: k.pending }),
            ...(asks.length && { asks: Object.fromEntries(asks) }),
          }
        : null,
    );
  };
  /** What the talk is about when nobody says so: the last trip, event or single garment it had to do with that is still there. */
  const last = (m: ChatMessage[]) => {
    for (const x of m.slice(-12).reverse()) {
      for (const p of [...x.parts].reverse()) {
        if (
          p.type === 'data-card' &&
          (p.data.kind === 'trip' || p.data.kind === 'plan') &&
          store.get(p.data.kind, p.data.id)
        ) {
          return p.data.id;
        } else if (
          p.type === 'data-done' &&
          p.data.ids?.length === 1 &&
          store.get('item', p.data.ids[0])
        ) {
          return p.data.ids[0];
        }
      }
    }
    return undefined;
  };

  app.get('/api/chat', async () => ({ data: { messages: load().messages, busy: !!runs.v?.open } }));
  app.delete('/api/chat', async () => {
    runs.v?.stop.abort();
    runs.v = null;
    store.setKv(KEY, null);
    return { ok: true as const, rev: store.rev() };
  });
  app.post('/api/chat/stop', async () => {
    runs.v?.stop.abort();
    return { ok: true as const, rev: store.rev() };
  });
  /** The answer that is being made, for a page that was reloaded or lost its connection. */
  app.get('/api/chat/stream', async (_req, reply) => {
    const run = runs.v;
    return run?.open ? reply.headers(HEAD).send(run.listen()) : reply.code(204).send();
  });

  app.post(
    '/api/chat',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const b = z
        .object({
          text: z.string().trim().max(2000, 'That is too long for one message.').optional(),
          id: z
            .string()
            .regex(/^[\w-]{1,60}$/)
            .optional(),
          about: z.string().max(80).optional(),
          /** the page that is open */
          page: z.string().regex(PAGE).optional().catch(undefined),
          /** answer the last message once more */ again: z.boolean().optional(),
        })
        .parse(req.body);
      if (runs.v?.open) {
        throw new Fail(409, 'busy', 'Still answering the last message.');
      }
      const kept = load();
      const { messages } = kept;
      if (
        b.about &&
        !store.get('trip', b.about) &&
        !store.get('plan', b.about) &&
        !store.get('item', b.about)
      ) {
        throw new Fail(404, 'not_found', 'That is not here any more.');
      }
      if (b.again) {
        while (messages.at(-1)?.role === 'assistant') {
          messages.pop();
        }
        if (!messages.length && !b.text) {
          throw new Fail(409, 'empty', 'There is nothing to answer.');
        }
      }
      if (
        !b.again ||
        (b.text && b.id && messages.at(-1)?.id !== b.id) /* it never got here the first time */
      ) {
        if (!b.text) {
          throw new Fail(400, 'invalid', 'Write something first.');
        }
        messages.push({
          id: b.id && !messages.some(m => m.id === b.id) ? b.id : id('c'),
          role: 'user',
          parts: [{ type: 'text', text: b.text }],
          ...(b.about && { metadata: { about: b.about } }),
        });
      }
      save(kept);
      const ask = messages.at(-1)!;
      const text = ask.parts.flatMap(p => (p.type === 'text' ? [p.text] : [])).join('\n');
      const run = (runs.v = new Run());
      const about = ask.metadata?.about ?? last(messages);
      answer(run, kept, { text, about, page: b.page }).catch(e =>
        log.error({ err: (e as Error).name }, 'chat'),
      );
      return reply.headers(HEAD).send(run.listen());
    },
  );

  /** The message a card belongs to. While an answer is being made the conversation is in other hands. */
  const holder = <K extends 'data-ask' | 'data-done'>(type: K, x: string) => {
    if (runs.v?.open) {
      throw new Fail(409, 'busy', 'Still answering the last message.');
    }
    const kept = load();
    for (const m of kept.messages) {
      for (const p of m.parts) {
        if (p.type === type && p.data.id === x) {
          return { kept, m, d: p.data as K extends 'data-ask' ? ChatAsk : ChatDone };
        }
      }
    }
    throw new Fail(404, 'not_found', 'That is not here any more.');
  };
  /** A tap on one of the pictures. No model is asked again: what is to be done is known since the question. */
  app.post('/api/chat/pick', async req => {
    const b = z
      .object({
        ask: z.string().max(40),
        group: z.number().int().min(0).max(20),
        /** none of them */ item: z.string().max(80).optional(),
      })
      .parse(req.body);
    const { kept, m, d } = holder('data-ask', b.ask);
    const deed = kept.asks?.[d.id];
    if (d.state !== 'open' || !deed) {
      throw new Fail(409, 'done', 'That is dealt with already.');
    }
    if (!b.item) {
      d.state = 'none';
    } else {
      const g = d.groups[b.group];
      if (!g?.ids.includes(b.item)) {
        throw new Fail(400, 'invalid', 'That was not one of them.');
      }
      store.need('item', b.item);
      g.chosen = b.item;
      if (d.groups.every(x => x.chosen)) {
        d.state = 'done';
        m.parts.push(fulfil(r, deed, [...new Set(d.groups.map(x => x.chosen!))]));
      }
    }
    save(kept);
    return { data: m };
  });
  app.post('/api/chat/undo', async req => {
    const b = z.object({ done: z.string().max(80) }).parse(req.body);
    const { kept, m, d } = holder('data-done', b.done);
    if (!d.undo || d.undone) {
      throw new Fail(409, 'done', 'That is dealt with already.');
    }
    store.undo(d.undo);
    d.undone = true;
    save(kept);
    return { data: m };
  });

  /** Makes the answer and keeps it, whoever is still listening. Neither the question nor the answer is logged. */
  async function answer(
    run: Run,
    kept: Kept,
    { text, about, page }: { text: string; about?: string; page?: string },
  ) {
    const reply: ChatMessage = { id: id('c'), role: 'assistant', parts: [] };
    const texts = new Map<string, Extract<ChatPart, { type: 'text' }>>();
    let open = '';
    let done = false;
    live.add(run);
    const step = (t: string) => {
      if (!run.stop.signal.aborted) {
        run.say({ type: 'data-step', data: { text: t }, transient: true });
      }
    };
    const shut = () => {
      if (open) {
        run.say({ type: 'text-end', id: open });
      }
      open = '';
    };
    const write = (k: string, t: string) => {
      let p = texts.get(k);
      if (!p) {
        t = t.trimStart();
        if (!t) {
          return;
        }
        shut();
        p = { type: 'text', text: '' };
        texts.set(k, p);
        reply.parts.push(p);
        open = k;
        run.say({ type: 'text-start', id: k });
      }
      p.text += t;
      run.say({ type: 'text-delta', id: k, delta: t });
    };
    const put = (part: Exclude<ChatPart, { type: 'text' }>) => {
      const k = part.type + part.data.id;
      done = true;
      if (!reply.parts.some(p => p.type !== 'text' && p.id === k)) {
        reply.parts.push({ ...part, id: k } as ChatPart);
      }
      run.say({ ...part, id: k });
    };
    const turn: Turn = {
      r,
      step,
      card: data => put({ type: 'data-card', data }),
      done: d => put({ type: 'data-done', data: { ...d, at: Date.now() } }),
      ask: (data, deed) => {
        (kept.asks ??= {})[data.id] = deed;
        put({ type: 'data-ask', data });
      },
      about,
      page,
      message: text,
      found: new Map(),
      deleted: 0,
    };
    let pending: Pending | undefined;
    const byRules = async () => {
      const x = await ruleTurn(turn, text, kept.pending);
      pending = x.pending;
      write('rules', x.text);
    };
    run.say({ type: 'start', messageId: reply.id });
    step('Working');
    try {
      try {
        for await (const p of modelTurn(turn, kept.messages, run.stop.signal)) {
          write(p.id, p.text);
        }
      } catch (e) {
        if (
          !(e instanceof Fail) ||
          !['no_ai', 'ai_cannot', 'ai_off', 'budget'].includes(e.code) ||
          texts.size ||
          done
        ) {
          throw e;
        }
        await byRules();
      } // no model today: the rules still understand the usual things
      // it made something and then said nothing about it
      if (!texts.size && !run.stop.signal.aborted) {
        const c = reply.parts.findLast(p => p.type === 'data-card');
        const s = store.state('owner');
        const trip = c?.type === 'data-card' ? s.trips.find(t => t.id === c.data.id) : undefined;
        write('rest', ['Done.', ...(trip ? remarks(pack(s, trip)) : [])].join(' '));
      }
      shut();
      run.say(run.stop.signal.aborted ? { type: 'abort' } : { type: 'finish' });
    } catch (e) {
      shut();
      if (run.stop.signal.aborted) {
        run.say({ type: 'abort' });
      } else {
        if (!(e instanceof Fail)) {
          log.error({ err: (e as Error).name }, 'chat');
        }
        run.say({
          type: 'error',
          errorText:
            e instanceof Fail
              ? e.code === 'unreadable'
                ? 'No answer to that. Try other words.'
                : e.code === 'ai_down'
                  ? DOWN
                  : e.message
              : DOWN,
        });
      }
    } finally {
      for (const p of texts.values()) {
        p.text = p.text.trimEnd();
      }
      if (runs.v === run) {
        reply.parts.sort((a, b) => +(a.type !== 'text') - +(b.type !== 'text'));
        if (reply.parts.length) {
          kept.messages.push(reply);
        }
        kept.pending = pending;
        save(kept);
        runs.v = null;
      }
      run.end();
      live.delete(run);
    } // cleared in the meantime: nothing of it is kept
  }
  app.addHook('preClose', async () => {
    for (const x of live) {
      x.stop.abort();
    }
  });
};
