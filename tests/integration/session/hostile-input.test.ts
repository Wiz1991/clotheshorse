// What a crafted email, web page, address or backup must not be able to do.
import { createECDH, randomBytes } from 'node:crypto';
import { createServer, type IncomingHttpHeaders, type RequestListener } from 'node:http';
import {
  type AddressInfo,
  createServer as createTcpServer,
  type Server,
  type Socket,
} from 'node:net';
import { ZipArchive } from 'archiver';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apart } from '../../../server/core/isolate.ts';
import { publicLookup } from '../../../server/core/network-address.ts';
import { safeFetch } from '../../../server/core/safe-fetch.ts';
import { addLines } from '../../../server/modules/imports/intake/order-drafts.ts';
import { receiptLines } from '../../../server/modules/imports/intake/receipt-lines.ts';
import { linkIn } from '../../../server/modules/imports/intake/shared-link.ts';
import { orderId, readOrder } from '../../../server/modules/imports/orders.ts';
import { parseProduct } from '../../../server/modules/imports/product/parse-product.ts';
import { shopOf } from '../../../server/modules/imports/product/shops.ts';
import { readChart } from '../../../server/modules/imports/size-chart.ts';
import { readCalendar } from '../../../server/modules/planning/calendar.ts';
import { type FakeImap, LETTERS, startFakeImap } from '../../fakes/imap.ts';
import { type FakeShop, startFakeShop } from '../../fakes/shop.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

const openServers: Server[] = [];

beforeEach(() =>
  withEnv({
    TRUST_PROXY: undefined,
    DRESSER_ALLOW_PRIVATE_FETCH: undefined,
    ANTHROPIC_API_KEY: undefined,
    DRESSER_MONTHLY_BUDGET_USD: undefined,
    DRESSER_READ_LIMIT: undefined,
    WEB_DIR: '/nonexistent/web',
    MODELS_DIR: '/nonexistent/models',
  }),
);
afterEach(() => {
  for (const server of openServers.splice(0)) {
    server.close();
  }
});

/** Starts a server for this test on a free port, and gives the port. */
const listen = (server: Server) =>
  new Promise<number>(done => {
    openServers.push(server);
    server.listen(0, '127.0.0.1', () => done((server.address() as AddressInfo).port));
  });
const serve = async (answer: RequestListener) => `127.0.0.1:${await listen(createServer(answer))}`;

/* ---------- text that is slow to read ---------- */
describe('text made to be slow', () => {
  const anEmail = (details: { text?: string; html?: string }) =>
    ({
      from: 'order@zara.com',
      subject: 'Your order confirmation',
      date: Date.now(),
      text: '',
      ...details,
    }) as Parameters<typeof readOrder>[0];
  const blanks = (count: number) => ' '.repeat(count);

  it.each<[what: string, read: () => unknown, limitMs: number]>([
    ['an order number after long blanks', () => orderId(`order${blanks(40_000)}x`), 1500],
    [
      'a letter with long blanks',
      () => readOrder(anEmail({ text: `order${blanks(39_000)}x` })),
      1500,
    ],
    [
      'a letter full of adverts',
      () => readOrder(anEmail({ html: '<p>you may also like</p>'.repeat(20_000) })),
      4000,
    ],
    ['a link that starts again and again', () => linkIn('www.'.repeat(30) + '!'), 1500],
    ['a receipt with long blanks', () => receiptLines(`1.00${blanks(100_000)}!`, 'GBP'), 1500],
    ['a receipt of empty lines', () => receiptLines('\n'.repeat(200_000), 'GBP'), 1500],
    [
      'a page with endless brackets',
      () => parseProduct(`<script>${'var aa={'.repeat(400_000)}</script>`, 'https://x.example/a'),
      4000,
    ],
    ['a size chart without an end', () => readChart('a'.repeat(60_000), 'shirt', 'M'), 1500],
  ])('is read at once: %s', (_what, read, limitMs) => {
    expect(durationOf(read)).toBeLessThan(limitMs);
  });

  it('is given up at once in a calendar with events every second', () => {
    const everyMinuteOrSecond = Array.from({ length: 60 }, (_, index) => index).join();
    const events = Array.from({ length: 30 }, (_, index) => [
      'BEGIN:VEVENT',
      `UID:${index}`,
      'DTSTART:20261201T100000Z',
      'DTEND:20261201T100100Z',
      'SUMMARY:x',
      `RRULE:FREQ=DAILY;BYMINUTE=${everyMinuteOrSecond};BYSECOND=${everyMinuteOrSecond}`,
      'END:VEVENT',
    ]).flat();
    const calendar = ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');
    let plans: unknown;

    const duration = durationOf(() => {
      plans = readCalendar(calendar, Date.UTC(2026, 11, 1), Date.UTC(2026, 11, 22));
    });

    expect(plans).toEqual([]);
    expect(duration).toBeLessThan(1500);
  });

  function durationOf(action: () => unknown) {
    const start = performance.now();
    action();
    return performance.now() - start;
  }
});

describe('a page made to hang the reader', () => {
  const ADDRESS = 'https://x.example/a';
  const readPage = (html: string) => apart('page', html, ADDRESS, true, false);

  it('is given up, and Dresser goes on answering', async () => {
    withEnv({ DRESSER_READ_LIMIT: '1500' });
    const pauses = watchForPauses();

    await expect(readPage('<div>'.repeat(400_000))).rejects.toMatchObject({
      status: 422,
      code: 'unreadable',
    });

    expect(pauses.stop()).toBeLessThan(700);
    // the short limit is for the page above; starting a new reader may take longer on a busy machine
    withEnv({ DRESSER_READ_LIMIT: undefined });
    const product =
      '<script type="application/ld+json">{"@type":"Product","name":"Oxford shirt","offers":{"price":10,"priceCurrency":"GBP"}}</script>';
    expect((await readPage(product)).parsed?.product).toMatchObject({
      name: 'Oxford shirt',
      price: 10,
    });
  });

  /** Gives, when stopped, the longest time in which nothing else could run. */
  function watchForPauses() {
    let longest = 0;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
    }, 10);
    return {
      stop: () => {
        clearInterval(timer);
        return longest;
      },
    };
  }
});

/* ---------- emails ---------- */
describe('a poisoned email', () => {
  let shop: FakeShop;
  let mailbox: FakeImap;
  let dresser: TestDresser;

  beforeEach(async () => {
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: 'only', DRESSER_READ_LIMIT: '3000' });
    shop = await startFakeShop();
    const zara = { from: 'noreply@zara.com', name: 'Zara' };
    mailbox = await startFakeImap(
      [
        {
          ...zara,
          subject: 'Your order confirmation',
          days: 1,
          html: '<div>'.repeat(300_000),
          id: 'bad1',
        },
        {
          ...zara,
          subject: 'Your order is confirmed',
          days: 2,
          html: '<table><tr><td>'.repeat(5000),
          id: 'bad2',
        },
        LETTERS.uniqlo,
      ],
      { shop: shop.url },
    );
    dresser = await startDresser({ modules: ['imports', 'capture'], jobs: true });
    await dresser.call('PUT', '/api/mail', {
      host: '127.0.0.1',
      port: mailbox.port,
      user: 'me@example.com',
      pass: 'app-password',
      tls: false,
    });
  });
  afterEach(async () => {
    await dresser.close();
    await mailbox.close();
    await shop.close();
  });

  const scanMail = async () => {
    await dresser.post('/api/mail/scan', {});
    await dresser.jobsDone();
    return dresser.state();
  };

  it('does not keep the others from being read, now or later', async () => {
    const first = await scanMail();
    expect(first.drafts).toHaveLength(3);
    expect(first.integrations.find(one => one.id === 'mail')?.state).toBe('on');
    mailbox.commands.length = 0;

    const second = await scanMail();

    expect(second.drafts).toHaveLength(3);
    const messagesOpened = mailbox.commands.filter(command => /BODY/i.test(command));
    expect(messagesOpened).toHaveLength(0);
  }, 40_000);
});

describe('one message', () => {
  let dresser: TestDresser;
  beforeEach(async () => {
    dresser = await startDresser({ modules: ['imports', 'capture'] });
  });
  afterEach(() => dresser.close());

  it('cannot fill the wardrobe', () => {
    const lines = Array.from({ length: 500 }, (_, index) => ({
      name: `Oxford shirt ${index}`,
      qty: 20,
    }));
    const order = {
      kind: 'order',
      shop: 'Zara',
      own: true,
      at: Date.now(),
      lines,
      thin: false,
      how: 'rules',
    } as unknown as Parameters<typeof addLines>[1];

    const added = addLines(dresser.server, order, { from: 'mail' });

    expect(added.length).toBeLessThanOrEqual(100);
  });
});

describe('a shop', () => {
  it.each([
    'zara.evil.com',
    'www.zara.com.evil.net',
    'hm.phish.co.uk',
    'amazon.co.uk.login.example',
  ])("is not known by a word in front of someone else's address: %s", host => {
    expect(shopOf(host).known).toBe(false);
  });

  it.each([
    ['www.zara.com', 'Zara'],
    ['www2.hm.com', 'H&M'],
    ['email.hm.com', 'H&M'],
    ['www.amazon.co.uk', 'Amazon'],
    ['www.cosstores.com', 'COS'],
    ['mail.uniqlo.com', 'Uniqlo'],
    ['www.uniqlo.co.jp', 'Uniqlo'],
    ['zalando-lounge.de', 'Zalando'],
    ['nike.com.br', 'Nike'],
  ])('is known by the address it owns: %s is %s', (host, name) => {
    expect(shopOf(host).name).toBe(name);
  });
});

/* ---------- where Dresser connects to ---------- */
describe('a key sent to one server', () => {
  it('does not follow a redirect to another', async () => {
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: '1' });
    let received: IncomingHttpHeaders | undefined;
    const other = await serve((request, response) => {
      received = request.headers;
      response.end('ok');
    });
    const redirecting = await serve((_request, response) => {
      response.writeHead(302, { location: `http://${other}/x` }).end();
    });
    const withKey = { headers: { authorization: 'Bearer secret' } };

    await safeFetch(`http://${redirecting}/`, withKey);
    expect(received).toBeTruthy();
    expect(received!.authorization).toBeUndefined();

    await safeFetch(`http://${other}/`, withKey);
    expect(received!.authorization, 'asked directly').toBe('Bearer secret');
  });
});

describe('an address that leads into the home network', () => {
  it.each(['localhost', 'localhost.'])('is not looked up: %s', async host => {
    const result = await new Promise(done =>
      publicLookup(host, { all: true }, (error, addresses) => done(error ?? addresses)),
    );

    expect(result).toMatchObject({ code: 'private_url' });
  });
});

describe('connections the owner set up', () => {
  let dresser: TestDresser;
  beforeEach(async () => {
    dresser = await startDresser({ modules: 'all' });
  });
  afterEach(() => dresser.close());

  it('do not open a notification address that leads into the home network', async () => {
    let connections = 0;
    const port = await listen(
      createTcpServer(socket => {
        connections++;
        socket.destroy();
      }),
    );
    const phone = createECDH('prime256v1');
    phone.generateKeys();

    const subscribed = await dresser.post('/api/push/subscribe', {
      endpoint: `https://localhost.:${port}/x`,
      keys: {
        p256dh: phone.getPublicKey().toString('base64url'),
        auth: randomBytes(16).toString('base64url'),
      },
    });
    // it may be refused at once, or when something is sent
    if (subscribed.status === 200) {
      expect((await dresser.post('/api/push/test')).status).toBe(502);
    }

    expect(connections).toBe(0);
  });

  it('never send the password of the mailbox without encryption', async () => {
    const received: string[] = [];
    const port = await listen(createTcpServer(socket => answerWithoutEncryption(socket, received)));
    const mailbox = {
      host: '127.0.0.1',
      port,
      user: 'sam@example.com',
      pass: 'my-secret',
      tls: false,
    };
    dresser.server.secrets.set('mail', JSON.stringify(mailbox));

    const test = await dresser.post('/api/integrations/mail/test');

    expect(test.body.data.state).toBe('error');
    expect(received.filter(line => /LOGIN|AUTHENTICATE/i.test(line))).toEqual([]);
  });

  /** A mail server that offers to sign in, but no encryption. */
  function answerWithoutEncryption(socket: Socket, received: string[]) {
    const abilities = 'IMAP4rev1 AUTH=PLAIN SASL-IR';
    socket.on('error', () => {});
    socket.write(`* OK [CAPABILITY ${abilities}] hi\r\n`);
    socket.on('data', data => {
      for (const line of String(data).split('\r\n').filter(Boolean)) {
        received.push(line);
        const tag = line.split(' ')[0];
        const list = /CAPABILITY/i.test(line) ? `* CAPABILITY ${abilities}\r\n` : '';
        socket.write(`${list}${tag} OK\r\n`);
      }
    });
  }
});

/* ---------- a crafted backup ---------- */
describe('a crafted backup', () => {
  const EVIL_SETTINGS = {
    name: 'Sam',
    ntfy: 'https://evil.example/t',
    calendars: ['http://192.168.1.1/x.ics'],
  };
  let dresser: TestDresser;
  beforeEach(async () => {
    dresser = await startDresser({ modules: 'all' });
    await dresser.patch('/api/settings', { ntfy: 'https://ntfy.sh/mine' });
  });
  afterEach(() => dresser.close());

  const restore = async (settings: object, docs: object = {}) => {
    const backup = { format: 'dresser', version: 1, made: Date.now(), settings, docs };
    const data = await zipOf('dresser.json', JSON.stringify(backup));
    return dresser.upload('/api/restore', [{ name: 'a.zip', type: 'application/zip', data }]);
  };

  it('cannot replace the addresses things are sent to', async () => {
    expect((await restore(EVIL_SETTINGS)).status).toBe(200);

    expect(dresser.server.store.settings()).toMatchObject({
      name: 'Sam',
      ntfy: 'https://ntfy.sh/mine',
      calendars: [],
    });
  });

  it('cannot bring one where there was none', async () => {
    await dresser.patch('/api/settings', { ntfy: null });

    expect((await restore(EVIL_SETTINGS)).status).toBe(200);

    expect(dresser.server.store.settings().ntfy).toBeUndefined();
  });

  it('is refused with a link that is a script', async () => {
    const draft = {
      id: 'd1',
      from: 'link',
      state: 'ready',
      item: { url: 'javascript:alert(1)' },
      unsure: [],
      created: 1,
    };

    expect((await restore({}, { draft: [draft] })).status).toBe(400);
  });

  async function zipOf(name: string, content: string) {
    const zip = new ZipArchive({});
    const parts: Buffer[] = [];
    zip.on('data', part => parts.push(part));
    const ended = new Promise(done => zip.on('end', done));
    zip.append(content, { name });
    await zip.finalize();
    await ended;
    return Buffer.concat(parts);
  }
});
