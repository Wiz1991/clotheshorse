// Changes that wait for a connection: kept, sent in order, once each.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type * as OutboxModule from '../../../web/src/lib/offline/outbox.ts';

type Answer = () => Response | Promise<Response>;

const done: Answer = () => Response.json({ undo: 'token' });
const refuse: Answer = () =>
  Response.json({ error: 'That is gone', code: 'missing' }, { status: 404 });
const loseConnection: Answer = () => Promise.reject(new TypeError('Failed to fetch'));
const showSignInPage: Answer = () => new Response('<html>', { status: 502 });

const stumble: Answer = () =>
  Response.json({ error: 'Something went wrong', code: 'server' }, { status: 500 });
/** The connection breaks in the middle of the answer. */
const breakOff: Answer = () =>
  new Response('{"undo":"to', { headers: { 'content-type': 'application/json' } });
const isBusy: Answer = () =>
  Response.json({ error: 'Too many', code: 'slow_down' }, { status: 429 });

let kept: Map<string, string>;
let answers: Answer[];
let sent: { url: string; key: string | null; ago: number }[];

/** The page as it is after opening the app. What was stored before is still there. */
async function openApp(): Promise<typeof OutboxModule> {
  vi.resetModules();
  return import('../../../web/src/lib/offline/outbox.ts');
}

const wash = (key: string, at = Date.now()) => ({
  method: 'POST' as const,
  url: '/api/laundry/basket',
  body: { ids: ['tee'], on: true },
  key,
  at,
});
const wear = (key: string) => ({
  ...wash(key),
  url: '/api/wear',
  body: { ids: ['tee'], style: 'casual' },
});
const takeOff = (key: string) => ({ ...wash(key), url: '/api/wear/cancel', body: {} });

beforeEach(() => {
  kept = new Map();
  answers = [];
  sent = [];
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => kept.get(name) ?? null,
    setItem: (name: string, value: string) => kept.set(name, value),
    removeItem: (name: string) => kept.delete(name),
  });
  vi.stubGlobal('fetch', async (url: string, { headers }: RequestInit) => {
    const given = new Headers(headers);
    sent.push({
      url,
      key: given.get('x-dresser-change'),
      ago: Number(given.get('x-dresser-ago')),
    });
    return (answers.shift() ?? done)();
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('what waits is still there after the app was closed', async () => {
  const before = await openApp();
  before.addToOutbox(wash('first'));

  const after = await openApp();

  expect(after.listWaiting().map(change => change.key)).toEqual(['first']);
  expect(after.hasUnsent()).toBe(true);
});

test('changes go in the order they were made, with their age', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('first', Date.now() - 60_000));
  outbox.addToOutbox(wash('second'));

  await outbox.sendOutbox(() => {});

  expect(sent.map(change => change.key)).toEqual(['first', 'second']);
  expect(sent[0]?.ago).toBeGreaterThanOrEqual(60_000);
  expect(sent[1]?.ago).toBeLessThan(5000);
});

test('a sent change stays until a state shows it', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('first'));
  await outbox.sendOutbox(() => {});

  expect(outbox.hasUnsent()).toBe(false);
  expect(outbox.listSentKeys()).toEqual(['first']);

  outbox.dropFromOutbox(['first']);
  expect(outbox.listWaiting()).toEqual([]);
  expect(kept.size).toBe(0);
});

test.each([
  ['nobody answers', loseConnection],
  ['something else answers', showSignInPage],
  ['the answer breaks off', breakOff],
])('when %s, everything waits for the next try with the same key', async (_name, answer) => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('first'));
  outbox.addToOutbox(wash('second'));
  answers = [answer];

  await outbox.sendOutbox(() => {});
  expect(sent).toHaveLength(1);
  expect(outbox.listWaiting()).toHaveLength(2);

  await outbox.sendOutbox(() => {});
  expect(sent.map(change => change.key)).toEqual(['first', 'first', 'second']);
});

test('one the server refuses is reported and does not hold up the rest', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('gone'));
  outbox.addToOutbox(wash('fine'));
  answers = [refuse];
  const onRefused = vi.fn();

  await outbox.sendOutbox(onRefused);

  expect(onRefused).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'gone' }));
  expect(outbox.listSentKeys()).toEqual(['fine']);
});

test('Undo takes back what waits, and gives the way back for what was sent', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('sent'));
  await outbox.sendOutbox(() => {});
  outbox.addToOutbox(wash('waits'));

  expect(await outbox.takeBack('waits')).toBeUndefined();
  expect(outbox.hasUnsent()).toBe(false);
  expect(await outbox.takeBack('sent')).toBe('token');
});

test('an outfit put on and taken off without a connection leaves nothing to send', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('basket'));
  outbox.addToOutbox(wear('on'));
  outbox.addToOutbox(takeOff('off'));

  expect(outbox.listWaiting().map(change => change.key)).toEqual(['basket']);
});

describe('with a connection', () => {
  const LONG = 60 * 60_000;
  const refresh = async () => {};

  test.each([
    ['the server is busy', isBusy],
    ['a proxy answers for it', showSignInPage],
    ['it stumbles', stumble],
  ])('when %s, it is tried again by itself', async (_name, answer) => {
    vi.useFakeTimers();
    const outbox = await openApp();
    outbox.addToOutbox(wash('first'));
    answers = [answer, answer];

    const stop = outbox.keepSending(() => {}, refresh);
    await vi.advanceTimersByTimeAsync(1000);
    expect(outbox.hasUnsent()).toBe(true);
    await vi.advanceTimersByTimeAsync(25_000);

    expect(sent.map(change => change.key)).toEqual(['first', 'first', 'first']);
    expect(outbox.hasUnsent()).toBe(false);
    stop();
  });

  test('one that comes while the last is being sent is not forgotten', async () => {
    vi.useFakeTimers();
    const outbox = await openApp();
    outbox.addToOutbox(wash('first'));
    let isAdded = false;
    const addOne = async () => {
      if (!isAdded) {
        isAdded = true;
        outbox.addToOutbox(wash('second'));
      }
    };

    const stop = outbox.keepSending(() => {}, addOne);
    await vi.advanceTimersByTimeAsync(20_000);

    expect(sent.map(change => change.key)).toEqual(['first', 'second']);
    stop();
  });

  test('one the server always fails on is given up, said, and lets the rest go', async () => {
    vi.useFakeTimers();
    const outbox = await openApp();
    outbox.addToOutbox(wash('broken'));
    outbox.addToOutbox(wash('fine'));
    answers = Array(10).fill(stumble);
    const onRefused = vi.fn();

    const stop = outbox.keepSending(onRefused, refresh);
    await vi.advanceTimersByTimeAsync(LONG);

    expect(onRefused).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'broken' }));
    expect(outbox.listSentKeys()).toEqual(['fine']);
    stop();
  });

  test('a server in trouble for half an hour loses nothing, however often somebody taps', async () => {
    vi.useFakeTimers();
    const outbox = await openApp();
    outbox.addToOutbox(wash('first'));
    const end = Date.now() + 30 * 60_000;
    answers = Array(500).fill(() => (Date.now() < end ? stumble() : done()));
    const onRefused = vi.fn();

    let stop = outbox.keepSending(onRefused, refresh);
    for (let tap = 0; tap < 30; tap++) {
      await vi.advanceTimersByTimeAsync(1000);
      stop();
      outbox.addToOutbox(wash(`tap ${tap}`));
      stop = outbox.keepSending(onRefused, refresh);
    }
    await vi.advanceTimersByTimeAsync(LONG);

    expect(onRefused).not.toHaveBeenCalled();
    expect(outbox.listSentKeys()).toHaveLength(31);
    stop();
  });

  test('nothing is sent any more after stopping', async () => {
    vi.useFakeTimers();
    const outbox = await openApp();
    outbox.addToOutbox(wash('first'));
    answers = [isBusy];

    const stop = outbox.keepSending(() => {}, refresh);
    await vi.advanceTimersByTimeAsync(1000);
    stop();
    await vi.advanceTimersByTimeAsync(LONG);

    expect(sent).toHaveLength(1);
  });
});

test('Undo of one that got no answer asks the server to take it back', async () => {
  const outbox = await openApp();
  outbox.addToOutbox(wash('unclear'));
  answers = [loseConnection];
  await outbox.sendOutbox(() => {});

  expect(await outbox.takeBack('unclear')).toBeUndefined();
  await outbox.sendOutbox(() => {});

  expect(sent.map(change => change.url)).toEqual([
    '/api/laundry/basket',
    '/api/undo/change/unclear',
  ]);
});
