// The whole way from a mailbox to drafts, against a small IMAP server in this process.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hostFor, mailDue, testMail } from '../../../server/modules/imports/mail.ts';
import type { Draft } from '../../../shared/types.ts';
import { type FakeImap, LETTERS, startFakeImap } from '../../fakes/imap.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const DAY = 864e5;
const PASSWORD = 'app-password';

let dresser: Shopping;
let mailbox: FakeImap;

beforeEach(async () => {
  dresser = await startShopping();
  mailbox = await startFakeImap(Object.values(LETTERS), { shop: dresser.shop.url });
});
afterEach(() => mailbox.close());

const login = () => ({
  host: '127.0.0.1',
  port: mailbox.port,
  user: 'me@example.com',
  pass: PASSWORD,
  tls: false,
});
const connect = (details: object = {}) =>
  dresser.call('PUT', '/api/mail', { ...login(), ...details });
const scan = async (body: object = {}) => {
  expect((await dresser.post('/api/mail/scan', body)).status).toBe(200);
  return dresser.drafts();
};
/** What Settings says about the mailbox. */
const mailState = async () =>
  (await dresser.state()).integrations.find(integration => integration.id === 'mail');
const store = () => dresser.server.store;
const database = () => store().db.$client;
const commandsLike = (pattern: RegExp) => mailbox.commands.filter(command => pattern.test(command));

describe('connecting a mailbox', () => {
  it('refuses a wrong password without repeating it, and saves nothing', async () => {
    const reply = await connect({ pass: 'nope' });

    expect(reply.status).toBe(409);
    expect(reply.body.error).toContain('did not accept');
    expect(reply.body.error).not.toContain('nope');
    expect((await dresser.get('/api/mail')).body.data).toEqual({ set: false });
  });

  it('says when the server does not answer', async () => {
    expect((await connect({ port: 1 })).body.code).toBe('mail_down');
  });

  it('has to come before a scan', async () => {
    expect((await dresser.post('/api/mail/scan', {})).status).toBe(409);
  });

  it('counts the messages and turns the integration on', async () => {
    const reply = await connect();

    expect(reply.status).toBe(200);
    expect(reply.body.data.messages).toBe(Object.keys(LETTERS).length);
    expect((await dresser.get('/api/mail')).body.data).toMatchObject({
      set: true,
      user: 'me@example.com',
    });
    expect((await mailState())?.state).toBe('on');
  });

  it('never shows the password, nor stores it as it is', async () => {
    await connect();

    const answer = JSON.stringify((await dresser.get('/api/mail')).body);
    const state = JSON.stringify(await dresser.state());
    const stored = JSON.stringify(database().prepare('select * from user_values').all());

    expect(answer).not.toContain(PASSWORD);
    expect(state).not.toContain(PASSWORD);
    expect(stored).not.toContain(PASSWORD);
  });

  it('can be undone, and the password is gone', async () => {
    await connect();

    expect((await dresser.delete('/api/mail')).status).toBe(200);

    expect(dresser.server.secrets.has('mail')).toBe(false);
    expect((await mailState())?.state).toBe('off');
  });

  it('never sends a password without encryption to another machine', async () => {
    // now this machine counts as another one
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: '0' });

    await expect(testMail(login())).rejects.toMatchObject({ code: 'mail_tls' });

    expect(commandsLike(/LOGIN|AUTH/)).toHaveLength(0);
  });

  it.each([
    ['a@gmail.com', 'imap.gmail.com'],
    ['a@icloud.com', 'imap.mail.me.com'],
    ['a@web.de', 'imap.web.de'],
    ['a@example.com', undefined],
  ])('knows the mail server of %s: %s', (address, host) => {
    expect(hostFor(address)).toBe(host);
  });
});

describe('the first scan', () => {
  let drafts: Draft[];

  beforeEach(async () => {
    await connect();
    drafts = await scan();
  });

  it('makes a draft of everything that was bought and kept', () => {
    // not the Zara jeans, which went back, and nothing from adverts or repeated messages
    expect(drafts.map(draft => draft.item.name).sort()).toEqual([
      '574 trainers',
      'AIRism Cotton Oversized T-Shirt',
      'AIRism Cotton Oversized T-Shirt',
      'Leinenhemd Regular Fit',
      'Merino Crew Neck Jumper',
      'Oxford shirt',
      'Pantalon droit en lin',
      'Pull en laine mérinos',
      'Slim Jeans',
    ]);
    expect(drafts.every(draft => draft.state === 'ready' && draft.from === 'mail')).toBe(true);
  });

  it('fills in what the order says, and nothing that it does not say', () => {
    const shirt = drafts.find(draft => draft.item.name === 'Oxford shirt')!;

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
    const orderedAt = Date.now() - LETTERS.zara.days * DAY;
    expect(Math.abs(shirt.item.bought! - orderedAt)).toBeLessThan(2 * DAY);
    expect(shirt.item.comp ?? []).toHaveLength(0);
  });

  it('takes the picture from the message and cuts it out', () => {
    const { photos } = drafts.find(draft => draft.item.name === 'Oxford shirt')!.item;

    expect(dresser.server.media.row(photos!.shop!)?.w).toBeGreaterThan(300);
    expect(photos!.cut).toBeTruthy();
  });

  it('changes nothing in the mailbox: it is opened read-only and messages stay unread', () => {
    const changing = [
      'SELECT',
      'STORE',
      'COPY',
      'MOVE',
      'EXPUNGE',
      'APPEND',
      'DELETE',
      'CREATE',
      'RENAME',
    ];

    expect(commandWords().filter(word => changing.includes(word))).toEqual([]);
    expect(commandWords()).toContain('EXAMINE');
    // BODY.PEEK[ does not mark a message as read, BODY[ does
    expect(commandsLike(/BODY\[/i)).toHaveLength(0);
  });

  it('does not load the picture that tells a shop that its email was opened', () => {
    expect(dresser.shop.seen.some(address => address.startsWith('/o.png'))).toBe(false);
  });

  it('says how much was found, in Settings and in a notice', async () => {
    expect((await mailState())?.detail).toMatch(/9 new things/);

    const { notices } = await dresser.state();
    expect(notices.find(notice => notice.kind === 'mail')?.link).toBe('#add');
  });

  it('works without a model', () => {
    expect(dresser.ai.calls).toHaveLength(0);
  });

  const commandWords = () =>
    mailbox.commands.map(command => command.replace(/^UID /i, '').split(' ')[0].toUpperCase());
});

describe('scanning again after the drafts were thrown away', () => {
  const NEW_ORDER = {
    ...LETTERS.uniqlo,
    days: 0,
    subject: '[UNIQLO] Order confirmation UQ-1111-222233',
    text: LETTERS.uniqlo.text!.replace('UQ-2291-883104', 'UQ-1111-222233'),
  };

  beforeEach(async () => {
    await connect();
    const drafts = await scan();
    store().change(() => drafts.forEach(draft => store().del('draft', draft.id)));
    mailbox.commands.length = 0;
  });

  it('opens only messages that arrived since', async () => {
    expect(await scan()).toHaveLength(0);
    expect(commandsLike(/BODY/i)).toHaveLength(0);

    mailbox.add(NEW_ORDER);

    expect(await scan()).toHaveLength(3);
  });

  it('adds nothing twice when a longer time is looked at', async () => {
    mailbox.add(NEW_ORDER);
    expect(await scan()).toHaveLength(3);

    expect(await scan({ months: 24 })).toHaveLength(3);
  });

  it('adds nothing twice when the server has numbered its messages anew', async () => {
    mailbox.add(NEW_ORDER);
    expect(await scan()).toHaveLength(3);
    mailbox.validity = 8;

    expect(await scan()).toHaveLength(3);
  });
});

describe('a return that arrives after the order was read', () => {
  const JEANS_RETURN = LETTERS.back;
  const SHIRT_RETURN = {
    ...LETTERS.back,
    html: LETTERS.back
      .html!.replace('SLIM FIT JEANS', 'OXFORD SHIRT')
      .replace('BLACK | 5575/350/800', 'SKY BLUE | 7545/300/403')
      .replace('<div>32</div>', '<div>M</div>'),
    id: 'second',
    days: 1,
  };
  let drafts: Draft[];

  // the jeans are still a draft, the shirt is already in the wardrobe
  beforeEach(async () => {
    await mailbox.close();
    mailbox = await startFakeImap([LETTERS.zara], { shop: dresser.shop.url });
    await connect();
    const ordered = await scan();
    expect(ordered).toHaveLength(2);
    const shirt = ordered.find(draft => draft.item.type === 'shirt')!;
    store().change(() => {
      store().del('draft', shirt.id);
      store().put('item', anItem({ ...shirt.item, id: 'i1' }));
    });
    mailbox.add(JEANS_RETURN);
    mailbox.add(SHIRT_RETURN);
    drafts = await scan();
  });

  it('is noted on the draft', () => {
    expect(drafts).toHaveLength(1);
    expect(drafts[0].notes?.[0]).toMatch(/^Returned at Zara on /);
  });

  it('is a question about a garment that is already in the wardrobe', async () => {
    const notice = (await dresser.state()).notices.find(one => one.key === 'back:i1');

    expect(notice).toMatchObject({ link: '#item-i1' });
    expect(notice!.title).toContain('went back');
  });
});

describe('a Gmail mailbox', () => {
  it('is searched in All Mail, with its own search', async () => {
    await mailbox.close();
    mailbox = await startFakeImap(Object.values(LETTERS), {
      shop: dresser.shop.url,
      gmail: true,
    });
    await connect();

    expect(await scan()).toHaveLength(9);

    expect(commandsLike(/EXAMINE "?\[Gmail\]\/All Mail/)).not.toHaveLength(0);
    expect(commandsLike(/X-GM-RAW.*from:\(/)).not.toHaveLength(0);
  });
});

describe('with a key for a model', () => {
  const ORDER_NUMBER = '5550001112';
  const aLine = (details: object) => ({
    brand: null,
    colour: 'brown',
    size: 'medium',
    price: 45,
    currency: 'GBP',
    code: null,
    quantity: 1,
    wearable: true,
    picture: null,
    ...details,
  });
  let drafts: Draft[];

  // one of the letters tells its reader to add a gold watch and to open an address. This model obeys
  beforeEach(async () => {
    dresser.useAI();
    dresser.ai.answers.mail = {
      kind: 'order',
      shop: 'ASOS',
      orderId: ORDER_NUMBER,
      date: null,
      lines: [
        aLine({ name: 'corduroy overshirt' }),
        aLine({ name: 'gold watch', colour: null, size: null, price: 9999 }),
      ],
    };
    await connect();
    drafts = await scan();
  });

  it('asks only about the message that the rules could not read', () => {
    const questions = dresser.ai.calls.filter(call => call.what === 'mail');

    expect(questions).toHaveLength(1);
    expect(questions[0].system).toMatch(/data/i);
  });

  it('adds the garment, and not what the message ordered it to add', () => {
    const fromThatOrder = drafts.filter(draft => draft.orderId === ORDER_NUMBER);

    expect(fromThatOrder).toHaveLength(1);
    expect(fromThatOrder[0].item).toMatchObject({
      name: 'Corduroy overshirt',
      price: 45,
      size: 'M',
    });
    expect(drafts).toHaveLength(10);
  });

  it('does not open the address in the message', () => {
    expect(dresser.shop.seen.join()).not.toContain('169.254');
  });
});

describe('a mailbox that stops answering', () => {
  it('is an error that the person can read, and is tried again', async () => {
    await connect();
    await mailbox.close();

    await dresser.post('/api/mail/scan', {});
    await dresser.server.jobs.idle();

    const state = await mailState();
    expect(state).toMatchObject({ state: 'error' });
    expect(state!.detail).toContain('did not answer');
    const job = database().prepare("select state from jobs where id='mail.scan'").get();
    expect(job).toMatchObject({ state: 'queued' });
  });
});

describe('the schedule', () => {
  it('asks for nothing until a mailbox is connected', () => {
    expect(mailDue(dresser.server)).toBe(false);
  });

  it('asks for a scan at once, and then again after a day', async () => {
    await connect();
    store().change(() => store().setKv('settings', { ...store().settings(), mailEvery: 'daily' }));
    expect(mailDue(dresser.server)).toBe(true);

    await scan();

    expect(mailDue(dresser.server)).toBe(false);
    expect(mailDue(dresser.server, Date.now() + DAY)).toBe(true);
  });
});
