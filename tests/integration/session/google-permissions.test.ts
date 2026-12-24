// Letting Dresser read order emails and the calendar at Google, from the button to the clothes and plans, and taking it back.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../../../server/core/schema.ts';
import { as, OWNER, pretend } from '../../../server/core/user.ts';
import { type Account, startGoogle } from '../../fakes/google.ts';
import { type FakeShop, startFakeShop } from '../../fakes/shop.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { Browser, GOOGLE_ENV } from '../../fixtures/google-browser.ts';
import { OWNER_EMAIL } from '../../fixtures/session.ts';

const SECOND_MAILBOX = 'ann.shopping@example.com';

let dresser: TestDresser;
let google: ReturnType<typeof startGoogle>;
let shop: FakeShop;
let browser: Browser;

beforeEach(async () => {
  pretend();
  withEnv(GOOGLE_ENV);
  shop = await startFakeShop();
  google = startGoogle([
    {
      sub: '100',
      email: OWNER_EMAIL,
      name: 'Ann Example',
      mail: [
        anOrderEmail('g1', 3, '1001', 'Merino Crew Neck Jumper'),
        {
          id: 'g2',
          from: 'friend@example.org',
          subject: 'Your order confirmation',
          days: 2,
          raw: 'secret',
        },
        { id: 'g3', from: 'news@uniqlo.eu', subject: 'New season', days: 1, raw: 'x' },
      ],
      events: someEvents(),
    },
    {
      sub: '400',
      email: SECOND_MAILBOX,
      name: 'Ann',
      mail: [anOrderEmail('h1', 5, '2002', 'Oxford Shirt')],
    },
  ]);
  dresser = await startDresser({ modules: ['imports', 'system', 'planner'], jobs: true });
  browser = aBrowser();
  await browser.signIn(OWNER_EMAIL);
});
afterEach(async () => {
  await dresser.close();
  google.close();
  await shop.close();
});

const aBrowser = () => new Browser(dresser.server, google);

/** Connects a part and waits until what it leads to has been read. */
async function connect(...choice: Parameters<Browser['connect']>) {
  const back = await browser.connect(...choice);
  await dresser.jobsDone();
  return back;
}
async function scanMail(from = browser) {
  const answer = await from.open('POST', '/api/mail/scan', {});
  await dresser.jobsDone();
  return answer;
}
async function disconnect(part: 'mail' | 'calendar') {
  await browser.open('DELETE', '/api/google/' + part);
  await dresser.jobsDone();
}
const mailIn = async (from: Browser) =>
  (await from.state()).integrations.find(one => one.id === 'mail');
const foundClothes = async () => (await browser.state()).drafts.map(draft => draft.item.name);
const plans = async () =>
  (await browser.state()).plans
    .sort((one, other) => one.at - other.at)
    .map(plan => [plan.title, plan.occ, plan.source]);

describe('Connect Gmail', () => {
  it('has to be pressed before mail is read', async () => {
    expect((await scanMail()).status).toBe(409);
  });

  it('asks for reading mail, also when nobody is there, and comes back to the settings', async () => {
    const { asked, sentTo } = await connect('mail', OWNER_EMAIL);

    expect(sentTo).toMatch(/#you-connections$/);
    expect(asked.get('scope')).toContain('https://www.googleapis.com/auth/gmail.readonly');
    expect(asked.get('access_type')).toBe('offline');
  });

  it('is one press, and the orders are there', async () => {
    await connect('mail', OWNER_EMAIL);

    expect((await mailIn(browser))?.state).toBe('on');
    expect(await foundClothes()).toEqual(['Merino Crew Neck Jumper']);
    expect(as(OWNER, () => dresser.server.store.kv('mail:address'))).toBe(OWNER_EMAIL);
  });

  it('opens only messages of the shops on the list', async () => {
    await connect('mail', OWNER_EMAIL);

    const opened = google.calls.filter(call => /messages\//.test(call));
    expect(opened.join()).not.toMatch(/g2/);
    // its subject, not the message
    expect(opened.filter(call => call === 'gmail /messages/g3')).toHaveLength(1);
  });

  it('keeps the tokens unreadable in the database', async () => {
    await connect('mail', OWNER_EMAIL);

    const [account] = dresser.server.store.db.select().from(schema.accounts).all();
    expect(JSON.stringify([account.accessToken, account.refreshToken])).not.toMatch(
      /ya29|refresh-/,
    );
    expect(account.refreshToken).toBeTruthy();
  });

  it('survives a later sign-in on another device and a token that ran out', async () => {
    await connect('mail', OWNER_EMAIL);
    const otherDevice = aBrowser();
    await otherDevice.signIn(OWNER_EMAIL);
    google.expire();
    google.calls.length = 0;

    await scanMail(otherDevice);

    expect(google.calls).toContain('token refresh_token');
    expect((await mailIn(otherDevice))?.state).toBe('on');
    expect((await otherDevice.state()).drafts).toHaveLength(1);
  });
});

describe('another Gmail address for the shop emails', () => {
  it('is read for the person who connected it', async () => {
    await connect('mail', SECOND_MAILBOX);

    expect(await foundClothes()).toEqual(['Oxford Shirt']);
    expect((await browser.state()).me!.email).toBe(OWNER_EMAIL);
  });

  it('does not become a way in', async () => {
    await connect('mail', SECOND_MAILBOX);
    const other = aBrowser();

    const back = await other.signIn(SECOND_MAILBOX);

    expect(back.sentTo).toContain('error=not_allowed');
    expect(other.isSignedIn).toBe(false);
  });
});

describe('a mailbox that cannot be read', () => {
  it('stays off when the person said no to it, and can be connected after all', async () => {
    await connect('mail', OWNER_EMAIL, { withoutMail: true });
    expect((await mailIn(browser))?.state ?? 'off').toBe('off');

    await connect('mail', OWNER_EMAIL);

    expect((await mailIn(browser))!.state).toBe('on');
  });

  it('asks to connect again when it was taken back at Google, and then works again', async () => {
    await connect('mail', OWNER_EMAIL);
    google.state.revoked = true;
    google.expire();

    await scanMail();

    expect(await mailIn(browser)).toMatchObject({
      state: 'error',
      detail: expect.stringContaining('Connect Gmail again'),
    });
    google.state.revoked = false;
    await connect('mail', OWNER_EMAIL);
    expect((await mailIn(browser))!.state).toBe('on');
  });

  it('says so when the Gmail API of the server is switched off', async () => {
    await connect('mail', OWNER_EMAIL);
    google.state.off = true;

    await scanMail();

    expect((await mailIn(browser))!.detail).toContain('Gmail API is switched off');
  });
});

describe('disconnecting Gmail', () => {
  beforeEach(async () => {
    await connect('mail', OWNER_EMAIL);
    await disconnect('mail');
  });

  it('gives the permission back at Google and stops reading', async () => {
    expect(google.calls).toContain('revoke');
    expect((await mailIn(browser))!.state).toBe('off');
    expect((await scanMail()).status).toBe(409);
  });

  it('leaves the person signed in, and able to sign in', async () => {
    expect((await browser.open('GET', '/api/state')).status).toBe(200);
    expect((await aBrowser().signIn(OWNER_EMAIL)).sentTo).toBe('/');
  });
});

describe('Google Calendar', () => {
  it('asks only for what was pressed', async () => {
    const { asked } = await connect('calendar', OWNER_EMAIL);

    expect(asked.get('scope')).toContain('calendar.events.readonly');
    expect(asked.get('scope')).not.toContain('gmail');
    expect(asked.get('include_granted_scopes')).toBe('false');
    expect(google.calls.some(call => call.startsWith('gmail'))).toBe(false);
  });

  it('becomes plans: every repeat, and nothing cancelled, refused or about where one works', async () => {
    await connect('calendar', OWNER_EMAIL);

    expect(await plans()).toEqual([
      ['Gym', 'sporty', 'calendar'],
      ['Dinner at Kiln', 'smartcasual', 'calendar'],
      ['Gym', 'sporty', 'calendar'],
    ]);
  });
});

describe('Google Calendar beside Gmail', () => {
  let askedForMail: URLSearchParams;

  beforeEach(async () => {
    await connect('calendar', OWNER_EMAIL);
    ({ asked: askedForMail } = await connect('mail', OWNER_EMAIL));
  });

  it('asks for both when Gmail comes on top, or the calendar would stop working', async () => {
    expect(askedForMail.get('scope')).toMatch(/calendar\.events\.readonly/);
    expect(askedForMail.get('scope')).toContain('gmail.readonly');
    expect((await browser.state()).drafts).toHaveLength(1);
    expect((await browser.open('GET', '/api/secrets')).body.data.google).toMatchObject({
      ready: true,
      mail: true,
      calendar: true,
      user: OWNER_EMAIL,
    });
  });

  it('leaves Gmail when the calendar is given back', async () => {
    google.calls.length = 0;

    await disconnect('calendar');

    expect(await plans()).toEqual([]);
    expect(google.calls).not.toContain('revoke');
    expect((await scanMail()).status).toBe(200);
  });

  it('does not ask again for what was given back', async () => {
    await disconnect('calendar');

    const { asked } = await connect('mail', OWNER_EMAIL);

    expect(asked.get('scope')).not.toContain('calendar');
  });

  it('gives the permission back at Google with the last one', async () => {
    await disconnect('calendar');
    google.calls.length = 0;

    await disconnect('mail');

    expect(google.calls).toContain('revoke');
  });
});

/* ---------- what is in the accounts ---------- */
function anOrderEmail(id: string, days: number, order: string, garment: string) {
  const from = 'noreply@uniqlo.eu';
  const subject = 'Your order confirmation';
  const raw = [
    `From: Uniqlo <${from}>`,
    `To: ${OWNER_EMAIL}`,
    `Subject: ${subject}`,
    `Date: ${new Date(Date.now() - 3 * 864e5).toUTCString()}`,
    `Message-ID: <${order}@uniqlo.eu>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Thank you for your order',
    `Order number: ${order}`,
    '',
    garment,
    'Colour: Navy',
    'Size: M',
    'Quantity: 1',
    '£39.90',
    '',
    'Total £39.90',
    '',
  ].join('\r\n');
  return { id, from, subject, days, raw };
}

/** Two dinners that are off, a place to work, one dinner, and a weekly repeat of which the second was moved. */
function someEvents(): Account['events'] {
  const inDays = (days: number, hour: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, 0, 0, 0);
    return date;
  };
  const at = (days: number, hour: number) => ({ dateTime: inDays(days, hour).toISOString() });
  const wholeDay = (days: number) => ({ date: inDays(days, 12).toLocaleDateString('sv') });
  return [
    {
      id: 'a',
      summary: 'Dinner at Kiln',
      location: 'Kiln, Brewer St',
      start: at(2, 19),
      end: at(2, 21),
    },
    {
      id: 'b',
      summary: 'Dinner that is off',
      status: 'cancelled',
      start: at(3, 19),
      end: at(3, 21),
    },
    {
      id: 'c',
      summary: 'Dinner I said no to',
      start: at(4, 19),
      end: at(4, 21),
      attendees: [{ self: true, responseStatus: 'declined' }],
    },
    {
      id: 'd',
      summary: 'Office',
      eventType: 'workingLocation',
      start: wholeDay(1),
      end: wholeDay(2),
    },
    {
      id: 'r_1',
      recurringEventId: 'r',
      originalStartTime: at(1, 18),
      summary: 'Gym',
      start: at(1, 18),
      end: at(1, 19),
    },
    {
      id: 'r_2',
      recurringEventId: 'r',
      originalStartTime: at(8, 18),
      summary: 'Gym',
      start: at(8, 20),
      end: at(8, 21),
    },
  ];
}
