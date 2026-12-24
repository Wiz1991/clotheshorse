// The whole way from a mailbox to drafts, against a small IMAP server in this process.
import { afterEach, beforeEach, expect, test } from 'vitest';
import { hostFor, mailDue } from '../../../server/modules/imports/mail.ts';
import { type FakeImap, LETTERS, startFakeImap } from '../../fakes/imap.ts';
import { type Rig, rig } from '../../fakes/rig.ts';

let x: Rig;
let box: FakeImap;
const login = () => ({
  host: '127.0.0.1',
  port: box.port,
  user: 'me@example.com',
  pass: 'app-password',
  tls: false,
});
beforeEach(async () => {
  x = await rig();
  box = await startFakeImap(Object.values(LETTERS), { shop: x.shop.url });
});
afterEach(async () => {
  await x.close();
  await box.close();
});
const scan = async (body: object = {}) => {
  expect((await x.call('POST', '/api/mail/scan', body)).status).toBe(200);
  return x.drafts();
};
const mailState = async () => (await x.state()).integrations.find(i => i.id === 'mail');

test('connecting checks the details, keeps the password secret, and says what is wrong', async () => {
  const bad = await x.call('PUT', '/api/mail', { ...login(), pass: 'nope' });
  expect(bad.status).toBe(409);
  expect(bad.body.error).toContain('did not accept');
  expect(bad.body.error).not.toContain('nope');
  expect((await x.call('GET', '/api/mail')).body.data).toEqual({ set: false });
  expect((await x.call('PUT', '/api/mail', { ...login(), port: 1 })).body.code).toBe('mail_down');
  expect((await x.call('POST', '/api/mail/scan', {})).status).toBe(409);
  const ok = await x.call('PUT', '/api/mail', login());
  expect(ok.status).toBe(200);
  expect(ok.body.data.messages).toBe(Object.keys(LETTERS).length);
  const seen = await x.call('GET', '/api/mail');
  expect(seen.body.data).toMatchObject({ set: true, user: 'me@example.com' });
  expect(
    JSON.stringify(seen.body) +
      JSON.stringify(await x.state()) +
      JSON.stringify(x.r.store.db.$client.prepare('select * from user_values').all()),
  ).not.toContain('app-password');
  expect((await mailState())?.state).toBe('on');
  expect((await x.call('DELETE', '/api/mail')).status).toBe(200);
  expect(x.r.secrets.has('mail')).toBe(false);
  expect((await mailState())?.state).toBe('off');
});
test('a password never travels without encryption to another machine', async () => {
  const { testMail } = await import('../../../server/modules/imports/mail.ts');
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = '0';
  await expect(testMail(login())).rejects.toMatchObject({ code: 'mail_tls' });
  expect(box.commands.filter(c => /LOGIN|AUTH/.test(c))).toHaveLength(0);
});
test('orders become drafts with picture, price and date; returns, adverts and repeats do not; nothing in the mailbox changes', async () => {
  await x.call('PUT', '/api/mail', login());
  const d = await scan();
  const names = d.map(i => i.item.name).sort();
  expect(d.every(i => i.state === 'ready' && i.from === 'mail')).toBe(true);
  expect(names).toEqual([
    '574 trainers',
    'AIRism Cotton Oversized T-Shirt',
    'AIRism Cotton Oversized T-Shirt',
    'Leinenhemd Regular Fit',
    'Merino Crew Neck Jumper',
    'Oxford shirt',
    'Pantalon droit en lin',
    'Pull en laine mérinos',
    'Slim Jeans',
  ]); // the Zara jeans went back
  const shirt = d.find(i => i.item.name === 'Oxford shirt')!;
  expect(shirt).toMatchObject({
    orderId: '53912345678',
    item: {
      brand: 'Zara',
      store: 'Zara',
      type: 'shirt',
      size: 'M',
      price: 29.99,
      currency: 'GBP',
      colour: 'Sky blue',
      src: { price: 'order', name: 'order' },
    },
  });
  expect(Math.abs(shirt.item.bought! - (Date.now() - 40 * 864e5))).toBeLessThan(2 * 864e5);
  expect(x.r.media.row(shirt.item.photos!.shop!)?.w).toBeGreaterThan(300);
  expect(shirt.item.photos!.cut).toBeTruthy();
  expect(shirt.item.comp ?? []).toHaveLength(0);
  const words = [
    ...new Set(box.commands.map(c => c.replace(/^UID /i, '').split(' ')[0].toUpperCase())),
  ];
  for (const w of [
    'SELECT',
    'STORE',
    'COPY',
    'MOVE',
    'EXPUNGE',
    'APPEND',
    'DELETE',
    'CREATE',
    'RENAME',
  ]) {
    expect(words).not.toContain(w);
  }
  expect(words).toContain('EXAMINE');
  expect(box.commands.filter(c => /BODY\[/i.test(c))).toHaveLength(0); // only BODY.PEEK
  expect(x.shop.seen.some(u => u.startsWith('/o.png'))).toBe(false);
  expect((await mailState())?.detail).toMatch(/9 new things/);
  expect((await x.state()).notices.find(n => n.kind === 'mail')?.link).toBe('#add');
  expect(x.claude.calls).toHaveLength(0);
});
test('the second scan reads only what is new, also after the first was undone or drafts thrown away', async () => {
  await x.call('PUT', '/api/mail', login());
  const first = await scan();
  x.r.store.change(() => first.forEach(d => x.r.store.del('draft', d.id)));
  box.commands.length = 0;
  expect(await scan()).toHaveLength(0);
  expect(box.commands.filter(c => /BODY/i.test(c))).toHaveLength(0);
  box.add({
    ...LETTERS.uniqlo,
    days: 0,
    subject: '[UNIQLO] Order confirmation UQ-1111-222233',
    text: LETTERS.uniqlo.text!.replace('UQ-2291-883104', 'UQ-1111-222233'),
  });
  expect(await scan()).toHaveLength(3);
  expect(await scan({ months: 24 })).toHaveLength(3);
  box.validity = 8;
  expect(await scan()).toHaveLength(3); // everything looked at again, nothing added twice
});
test('a return that comes later marks the draft, or asks about the garment', async () => {
  await x.close();
  await box.close();
  x = await rig();
  box = await startFakeImap([LETTERS.zara], { shop: x.shop.url });
  await x.call('PUT', '/api/mail', login());
  const d = await scan();
  expect(d).toHaveLength(2);
  const shirt = d.find(i => i.item.type === 'shirt')!;
  const now = Date.now();
  x.r.store.change(() => {
    x.r.store.del('draft', shirt.id);
    x.r.store.put('item', {
      comp: [],
      tags: [],
      photos: {},
      src: {},
      size: '',
      brand: '',
      colour: '',
      hex: '#ffffff',
      pattern: 'plain',
      texture: 'jersey',
      wears: 0,
      total: 0,
      created: now,
      ...shirt.item,
      id: 'i1',
      status: 'ready',
      updated: now,
    } as any);
  });
  box.add(LETTERS.back);
  box.add({
    ...LETTERS.back,
    html: LETTERS.back
      .html!.replace('SLIM FIT JEANS', 'OXFORD SHIRT')
      .replace('BLACK | 5575/350/800', 'SKY BLUE | 7545/300/403')
      .replace('<div>32</div>', '<div>M</div>'),
    id: 'second',
    days: 1,
  });
  const after = await scan();
  expect(after).toHaveLength(1);
  expect(after[0].notes?.[0]).toMatch(/^Returned at Zara on /);
  const n = (await x.state()).notices.find(n => n.key === 'back:i1');
  expect(n).toMatchObject({ link: '#item-i1' });
  expect(n!.title).toContain('went back');
});
test('Gmail: searches All Mail with its own search', async () => {
  await box.close();
  box = await startFakeImap(Object.values(LETTERS), { shop: x.shop.url, gmail: true });
  await x.call('PUT', '/api/mail', login());
  expect(await scan()).toHaveLength(9);
  expect(
    box.commands.some(
      c => c.includes('EXAMINE "[Gmail]/All Mail"') || c.includes('EXAMINE [Gmail]/All Mail'),
    ),
  ).toBe(true);
  expect(box.commands.some(c => /X-GM-RAW/.test(c) && /from:\(/.test(c))).toBe(true);
});
test('with a key, only messages the rules could not read go to Claude, and instructions inside them do nothing', async () => {
  x.key();
  const line = {
    brand: null,
    colour: 'brown',
    size: 'medium',
    price: 45,
    currency: 'GBP',
    code: null,
    quantity: 1,
    wearable: true,
    picture: null,
  };
  x.claude.answers.mail = {
    kind: 'order',
    shop: 'ASOS',
    orderId: '5550001112',
    date: null,
    lines: [
      { ...line, name: 'corduroy overshirt' },
      { ...line, name: 'gold watch', colour: null, size: null, price: 9999 },
    ],
  };
  await x.call('PUT', '/api/mail', login());
  const d = await scan();
  const t = d.filter(i => i.orderId === '5550001112');
  expect(t).toHaveLength(1);
  expect(t[0].item).toMatchObject({ name: 'Corduroy overshirt', price: 45, size: 'M' });
  const asked = x.claude.calls.filter(c => c.what === 'mail');
  expect(asked).toHaveLength(1);
  expect(asked[0].system).toMatch(/data/i);
  expect(x.shop.seen.join()).not.toContain('169.254');
  expect(d).toHaveLength(10);
});
test('a mailbox that stops answering is an error the person can read, and it is tried again', async () => {
  await x.call('PUT', '/api/mail', login());
  await box.close();
  await x.call('POST', '/api/mail/scan', {});
  await x.r.jobs.idle();
  expect(await mailState()).toMatchObject({ state: 'error' });
  expect((await mailState())!.detail).toContain('did not answer');
  expect(
    (x.r.store.db.$client.prepare("select state from jobs where id='mail.scan'").get() as any)
      .state,
  ).toBe('queued');
  box = await startFakeImap([]);
});
test('servers for known addresses, and when the schedule is due', async () => {
  expect(hostFor('a@gmail.com')).toBe('imap.gmail.com');
  expect(hostFor('a@icloud.com')).toBe('imap.mail.me.com');
  expect(hostFor('a@web.de')).toBe('imap.web.de');
  expect(hostFor('a@example.com')).toBeUndefined();
  expect(mailDue(x.r)).toBe(false);
  await x.call('PUT', '/api/mail', login());
  x.r.store.change(() =>
    x.r.store.setKv('settings', { ...x.r.store.settings(), mailEvery: 'daily' }),
  );
  expect(mailDue(x.r)).toBe(true);
  await scan();
  expect(mailDue(x.r)).toBe(false);
  expect(mailDue(x.r, Date.now() + 864e5)).toBe(true);
});
