// Changes that wait for a connection: kept, sent in order, once each.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type * as OutboxModule from '../../../web/src/lib/offline/outbox.ts';

type Answer = () => Response | Promise<Response>;

const done: Answer = () => Response.json({ undo: 'token' });
const refuse: Answer = () =>
  Response.json({ error: 'That is gone', code: 'missing' }, { status: 404 });
const loseConnection: Answer = () => Promise.reject(new TypeError('Failed to fetch'));
const showSignInPage: Answer = () => new Response('<html>', { status: 502 });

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
afterEach(() => vi.unstubAllGlobals());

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
