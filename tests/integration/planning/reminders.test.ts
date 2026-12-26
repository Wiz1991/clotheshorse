// When Dresser reminds somebody, in what words, and when it takes that back.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { updateReminders } from '../../../server/modules/planning/reminders.ts';
import { MACHINE } from '../../fakes/machine.ts';
import { startFakeWeather } from '../../fakes/weather.ts';
import { december, setClock } from '../../fixtures/december.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { until } from '../../fixtures/wait.ts';
import { anItem, aPlan, aTrip, NOW } from '../../fixtures/wardrobe.ts';
import { aPhone, pushService } from '../../fixtures/web-push.ts';

vi.mock('web-push', async () =>
  (await import('../../fixtures/web-push.ts')).webPushWithoutSending(),
);

const HOUR = 36e5;

let dresser: TestDresser;

beforeEach(async () => {
  setClock(NOW);
  dresser = await startDresser({ modules: ['planner'] });
});
afterEach(() => dresser.close());

const remindAt = async (time: number) => {
  setClock(time);
  await updateReminders(dresser.server);
};
const noticesAbout = async (key: RegExp) =>
  (await dresser.state()).notices.filter(notice => key.test(notice.key));

/** One outfit for a dinner: a white shirt, jeans, boots and a coat. */
const ownAnOutfit = (shirt: 'clean' | 'dirty') => {
  const { store } = dresser.server;
  const isDirty = shirt === 'dirty';
  const items = [
    anItem({
      id: 'shirt',
      type: 'shirt',
      name: 'Oxford shirt',
      colour: 'White',
      hex: '#ffffff',
      texture: 'oxford',
      f: 4,
      status: isDirty ? 'basket' : 'ready',
      wears: isDirty ? 2 : 0,
    }),
    anItem({
      id: 'jeans',
      type: 'jeans',
      name: 'Slim jeans',
      colour: 'Black',
      hex: '#1b1c20',
      f: 3.2,
    }),
    anItem({
      id: 'boots',
      type: 'boot',
      name: 'Chelsea boots',
      colour: 'Brown',
      hex: '#5a3521',
      f: 3.5,
    }),
    anItem({
      id: 'coat',
      type: 'coat',
      name: 'Overcoat',
      colour: 'Charcoal',
      hex: '#3b3d42',
      f: 4,
    }),
  ];
  store.change(() => items.forEach(item => store.put('item', item)));
};
const planDate = (at: number, details: { id?: string; title?: string } = {}) => {
  const { store } = dresser.server;
  store.change(() => store.put('plan', aPlan({ title: 'Dinner date', at, ...details })));
};
const setWashDays = (washDays: number[]) => {
  const { store } = dresser.server;
  store.change(() => store.setSettings({ washDays }));
};
const wearTheOutfit = (planId?: string) =>
  dresser.post('/api/wear', { ids: ['shirt', 'jeans', 'boots'], occ: 'smartcasual', planId });

describe('the last clean T-shirt', () => {
  const setTees = (...statuses: ('ready' | 'basket')[]) => {
    const { store } = dresser.server;
    store.change(() =>
      statuses.forEach((status, index) =>
        store.put('item', anItem({ id: `tee${index}`, type: 'tee', status })),
      ),
    );
  };
  const notices = () => noticesAbout(/^last:/);

  it('is mentioned once, in the evening, and taken back after the wash', async () => {
    setTees('ready', 'basket', 'basket', 'basket');
    await remindAt(december(22, 14));
    expect(await notices()).toHaveLength(0);

    await remindAt(december(22, 18, 5));
    const [first] = await notices();
    expect(first).toMatchObject({
      title: 'One clean T-shirt left',
      body: '3 are in the laundry.',
    });

    setTees('basket', 'basket', 'basket', 'basket');
    await remindAt(december(23, 9));
    const later = await notices();
    expect(later, 'the same one, with new words').toMatchObject([
      { id: first.id, key: first.key, title: 'No clean T-shirts left' },
    ]);

    setTees('ready', 'ready', 'ready', 'ready');
    await remindAt(december(23, 10));
    expect(await notices()).toHaveLength(0);
  });
});

describe('a dirty shirt that is needed on Friday evening', () => {
  beforeEach(async () => {
    await dresser.post('/api/push/subscribe', aPhone());
    ownAnOutfit('dirty');
    planDate(december(25, 19, 30));
  });
  const EVENING_BEFORE = december(23, 18, 5);
  /** The moment the wash has to be started by, as the first reminder gives it. */
  const deadline = async () => {
    await remindAt(EVENING_BEFORE);
    return (await noticesAbout(/^wash/))[0].due!;
  };

  it('is not mentioned before the evening before the deadline', async () => {
    await remindAt(NOW);
    expect(await noticesAbout(/^wash/)).toHaveLength(0);

    await remindAt(december(23, 17, 50));
    expect(await noticesAbout(/^wash/)).toHaveLength(0);
  });

  it('is asked for on that evening', async () => {
    await remindAt(EVENING_BEFORE);

    const notices = await noticesAbout(/^wash/);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({
      title: 'Wash the white Oxford shirt today',
      body: 'You need it for Dinner date on Friday.',
      link: '#laundry',
    });
    expect(pushService.sent).toHaveLength(1);
  });

  it('is not pushed a second time that evening', async () => {
    const by = await deadline();

    await remindAt(EVENING_BEFORE);
    await remindAt(december(23, 20));
    await remindAt(by - 2.5 * HOUR);

    expect(pushService.sent).toHaveLength(1);
  });

  it('is asked for again two hours before the deadline', async () => {
    const by = await deadline();

    await remindAt(by - 1.9 * HOUR);

    const notices = await noticesAbout(/^wash/);
    expect(notices).toHaveLength(1);
    expect(notices[0].title).toMatch(/^Start the wash by \d\d:00$/);
    expect(notices[0].body).toContain('white Oxford shirt');
    expect(pushService.sent).toHaveLength(2);
  });

  it('comes with the programme to select when the machine is on file', async () => {
    const by = await deadline();
    const { store } = dresser.server;
    store.change(() => store.setKv('machine', MACHINE));

    await remindAt(by - 1.9 * HOUR);

    expect((await noticesAbout(/^wash/))[0].body).toMatch(
      /(Cottons|Easy Care) · \d0° · \d+ rpm · [\dh ]+\.$/,
    );
  });

  it('is not asked for any more once it is in the machine', async () => {
    const by = await deadline();
    await remindAt(by - 1.9 * HOUR);

    await dresser.post('/api/laundry/start', { load: 'light' });

    await until(async () => (await noticesAbout(/^wash/)).length === 0);
  });

  it('is to be hung up when the machine is done, until that has happened', async () => {
    const by = await deadline();
    const start = by - 1.9 * HOUR;
    await remindAt(start);
    await dresser.post('/api/laundry/start', { load: 'light' });

    await remindAt(start + 2.1 * HOUR);
    expect((await noticesAbout(/^hang/))[0]).toMatchObject({ title: 'Hang up the lights' });

    await dresser.post('/api/laundry/dry', { ids: ['shirt'] });
    await updateReminders(dresser.server);
    expect(await noticesAbout(/^hang/)).toHaveLength(0);
  });
});

it('a wash that is forgotten in the machine is mentioned a second time', async () => {
  ownAnOutfit('dirty');
  await dresser.post('/api/laundry/start', { load: 'light' });
  await remindAt(NOW + 3 * HOUR);
  await remindAt(NOW + 6 * HOUR);

  const notices = await noticesAbout(/^hang/);
  expect(notices, 'it takes the place of the first').toHaveLength(1);
  expect(notices[0].title).toBe('The wash is still in the machine');
  expect(notices[0].body).toMatch(/^Hang up the lights\. The wash finished at \d\d:\d\d\.$/);
});

it('a wash is not mentioned any more once the machine is emptied', async () => {
  ownAnOutfit('dirty');
  await dresser.post('/api/laundry/start', { load: 'light' });
  await remindAt(NOW + 3 * HOUR);
  expect(await noticesAbout(/^hang/)).toHaveLength(1);

  const { load } = await dresser.item('shirt');
  await dresser.post('/api/laundry/empty', { load });
  await updateReminders(dresser.server);

  expect(await noticesAbout(/^hang/)).toHaveLength(0);
});

describe('a shirt that is worn for one plan and needed for the next', () => {
  beforeEach(() => {
    ownAnOutfit('clean');
    planDate(december(24, 19), { id: 'first', title: 'First date' });
    planDate(december(26, 19, 30), { id: 'second' });
  });

  it('is not mentioned before it was worn', async () => {
    for (const time of [december(23, 18, 10), december(24, 12, 10), december(24, 18, 10)]) {
      await remindAt(time);
      expect(await noticesAbout(/^(wash|clean)/), new Date(time).toString()).toHaveLength(0);
    }
  });

  it('is not mentioned while it is worn', async () => {
    setClock(december(24, 19));
    await wearTheOutfit('first');

    await remindAt(december(24, 21));

    expect(await noticesAbout(/^wash/)).toHaveLength(0);
  });

  it('is asked for the morning after', async () => {
    setClock(december(24, 19));
    await wearTheOutfit('first');
    setClock(december(24, 21));
    await dresser.post('/api/return', {});

    await remindAt(december(25, 9));

    expect((await noticesAbout(/^wash/))[0]).toMatchObject({
      title: expect.stringMatching(/^Wash the white Oxford shirt/),
      body: 'You need it for Dinner date tomorrow.',
    });
  });
});

describe('Komoda keeps quiet', () => {
  beforeEach(() => {
    ownAnOutfit('dirty');
    planDate(december(23, 23));
  });

  it('at night', async () => {
    await remindAt(december(22, 23));

    expect((await dresser.state()).notices).toHaveLength(0);
  });

  it('about laundry while somebody is away', async () => {
    const { store } = dresser.server;
    const trip = aTrip({ place: 'Oslo', from: december(22, 8), days: 4, state: 'away' });
    store.change(() => store.put('trip', trip));

    await remindAt(december(23, 9));

    expect(await noticesAbout(/^(wash|basket|hang)/)).toHaveLength(0);
  });
});

describe('a trip that nobody finished', () => {
  it('is asked about once it is over, and other reminders come again', async () => {
    const { store } = dresser.server;
    const shirt = anItem({ name: 'Blue shirt', type: 'shirt', status: 'packed' });
    const trip = aTrip({
      place: 'Oslo',
      from: december(18, 8),
      days: 3,
      state: 'away',
      packed: [shirt.id],
    });
    store.change(() => {
      store.put('item', shirt);
      store.put('trip', trip);
      for (let i = 0; i < 14; i++) {
        store.put('item', anItem({ type: 'hoodie', hex: '#222222', status: 'basket', wears: 1 }));
      }
    });

    const WEDNESDAY = 3;
    setWashDays([WEDNESDAY]);

    await remindAt(december(20, 11));
    expect(await noticesAbout(/^back:/)).toHaveLength(0);

    await remindAt(december(23, 11));
    expect(await noticesAbout(/^back:/)).toMatchObject([
      { title: 'Back from Oslo?', link: `#trip-${trip.id}` },
    ]);
    expect(await noticesAbout(/^basket:/)).toHaveLength(1);
  });
});

describe('wash days', () => {
  const [MONDAY, WEDNESDAY, THURSDAY, SATURDAY] = [1, 3, 4, 6];

  it('are when a full basket is mentioned, and no other day', async () => {
    const { store } = dresser.server;
    store.change(() => {
      for (let i = 0; i < 14; i++) {
        const type = i % 2 ? 'hoodie' : 'tee';
        store.put('item', anItem({ type, hex: '#222222', status: 'basket', wears: 1 }));
      }
    });
    setWashDays([WEDNESDAY, SATURDAY]);

    await remindAt(december(22, 11));
    expect(await noticesAbout(/^basket/), 'Tuesday').toHaveLength(0);

    await remindAt(december(23, 9, 5));
    expect((await noticesAbout(/^basket/))[0], 'Wednesday').toMatchObject({
      title: 'Darks make a full load',
      body: '14 things in the basket, and today is a wash day.',
    });

    await remindAt(december(24, 9, 5));
    expect(await noticesAbout(/^basket/), 'Thursday').toHaveLength(0);

    await remindAt(december(26, 9, 5));
    expect(await noticesAbout(/^basket/), 'Saturday').toHaveLength(1);
  });

  it('put off a wash for a plan to the last one that is early enough', async () => {
    ownAnOutfit('dirty');
    planDate(december(27, 19));
    setWashDays([WEDNESDAY, THURSDAY]);

    for (const day of [22, 23]) {
      await remindAt(december(day, 10));
      expect(await noticesAbout(/^wash/), String(day)).toHaveLength(0);
    }

    await remindAt(december(24, 9, 5));
    expect(await noticesAbout(/^wash1/)).toHaveLength(1);
  });

  it('do not hold up a wash when none of them is early enough', async () => {
    ownAnOutfit('dirty');
    planDate(december(27, 19));
    setWashDays([MONDAY]);

    await remindAt(december(22, 10));

    expect(await noticesAbout(/^wash1/)).toHaveLength(1);
  });
});

describe('the outfit in the morning', () => {
  let weather: Awaited<ReturnType<typeof startFakeWeather>>;
  beforeEach(async () => {
    weather = await startFakeWeather();
    withEnv(weather.env);
    const place = { name: 'London', lat: 51.5085, lon: -0.1257 };
    await dresser.patch('/api/settings', { place, morning: true });
    await dresser.jobsDone();
    ownAnOutfit('clean');
    planDate(december(23, 9));
  });
  afterEach(() => weather.close());

  it('comes with the weather and the plan it is for', async () => {
    await remindAt(december(23, 7, 45));

    expect((await noticesAbout(/^morning/))[0]).toMatchObject({
      body: expect.stringMatching(/^-?\d+° and dry\. Dinner date at 09:00\.$/),
      link: '#today',
    });
  });

  it('is taken back once somebody is dressed', async () => {
    await remindAt(december(23, 7, 45));

    await wearTheOutfit();
    await remindAt(december(23, 18, 10));

    expect(await noticesAbout(/^morning/)).toHaveLength(0);
  });
});

describe('packing for a trip', () => {
  beforeEach(() => {
    ownAnOutfit('clean');
    const { store } = dresser.server;
    const trip = aTrip({
      from: december(24, 8),
      days: 2,
      acts: ['smartcasual'],
      temp: 14,
      rain: false,
    });
    store.change(() => store.put('trip', trip));
  });

  it('is not mentioned in the morning of the day before', async () => {
    await remindAt(december(23, 7, 45));

    expect(await noticesAbout(/^pack/)).toHaveLength(0);
  });

  it('is mentioned the evening before, with the weather and the time to leave', async () => {
    await remindAt(december(23, 18, 10));

    expect((await noticesAbout(/^pack/))[0].body).toMatch(
      /^\d+ things, 14° and dry\. You leave tomorrow at 08:00\.$/,
    );
  });
});
