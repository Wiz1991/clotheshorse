// Notices in the app, and which of them reach a phone.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type NewNotice,
  notify,
  unnotify,
} from '../../../server/modules/notifications/notifications.ts';
import { updateReminders } from '../../../server/modules/planning/reminders.ts';
import { december, setClock } from '../../fixtures/december.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { startHttpServer } from '../../fixtures/http-server.ts';
import { NOW } from '../../fixtures/wardrobe.ts';
import { aPhone, pushService } from '../../fixtures/web-push.ts';

vi.mock('web-push', async () =>
  (await import('../../fixtures/web-push.ts')).webPushWithoutSending(),
);

let dresser: TestDresser;

beforeEach(async () => {
  setClock(NOW);
  withEnv({ DRESSER_URL: 'https://dresser.example.com/' });
  dresser = await startDresser({ modules: ['planner'] });
});
afterEach(() => dresser.close());

const subscribe = (phone: object) => dresser.post('/api/push/subscribe', phone);
const push = (key: string, details: Partial<NewNotice> = {}) =>
  notify(
    dresser.server,
    { key, kind: 'wash', title: 'About ' + key, link: '#laundry', ...details },
    { push: true },
  );
const pushedKeys = () => pushService.sent.map(({ body }) => body.tag);

describe('switching notifications on', () => {
  it('takes a phone', async () => {
    expect((await subscribe(aPhone())).status).toBe(200);
  });

  it('refuses an address on the home network', async () => {
    const answer = await subscribe({ ...aPhone(), endpoint: 'https://192.168.1.4/x' });

    expect(answer.status).toBe(400);
  });

  it('gives every phone the same key', async () => {
    const first = await dresser.get('/api/push/key');
    const second = await dresser.get('/api/push/key');

    expect(second.body.data.key).toBe(first.body.data.key);
  });

  it('is only for somebody who is signed in', async () => {
    const answer = await dresser.call('GET', '/api/push/key', undefined, { cookie: '' });

    expect(answer.status).toBe(401);
  });
});

describe('a notice', () => {
  beforeEach(async () => {
    await subscribe(aPhone());
  });

  it('is updated when the same key comes again, and pushed only once', async () => {
    await push('shirt', { body: 'one' });
    await push('shirt', { body: 'two' });

    const { notices } = await dresser.state();
    const aboutShirt = notices.filter(notice => notice.key === 'shirt');
    expect(aboutShirt.map(notice => notice.body)).toEqual(['two']);
    expect(pushService.sent).toHaveLength(1);
    expect(pushService.sent[0].body).toMatchObject({
      title: 'About shirt',
      body: 'one',
      link: '#laundry',
      url: 'https://dresser.example.com/#laundry',
      tag: 'shirt',
    });
  });

  it('is pushed three times a day at most, the last one only for something with a deadline', async () => {
    await push('first');
    await push('second');
    await push('offer', { kind: 'deal' });
    expect(pushedKeys()).toEqual(['first', 'second']);

    await push('third');
    await push('fourth');
    expect(pushedKeys()).toEqual(['first', 'second', 'third']);
  });

  it('waits at night until 7:30, and is dropped when it is no longer true by then', async () => {
    for (const key of ['first', 'second', 'third']) {
      await push(key);
    }
    pushService.sent = [];
    setClock(december(22, 23));
    await push('night');
    await push('stale');
    unnotify(dresser.server, 'stale');

    setClock(december(23, 7));
    await updateReminders(dresser.server);
    expect(pushedKeys()).toEqual([]);

    setClock(december(23, 7, 40));
    await updateReminders(dresser.server);
    expect(pushedKeys()).toEqual(['night']);
  });
});

describe('the test notification', () => {
  const sendTest = () => dresser.post('/api/push/test');

  it('needs a phone or a topic', async () => {
    expect((await sendTest()).status).toBe(409);
  });

  it('forgets a phone that is no longer registered', async () => {
    await subscribe(aPhone(1));
    await subscribe({ subscription: aPhone(2) });
    pushService.failing['https://push.example.com/1'] = 410;

    const answer = await sendTest();

    expect(answer.body.data.sent).toBe(1);
    const phones = dresser.server.store.kv<{ endpoint: string }[]>('push:subs')!;
    expect(phones.map(phone => phone.endpoint)).toEqual(['https://push.example.com/2']);
  });

  it('shows in Settings that push is off after the last phone was removed', async () => {
    await subscribe(aPhone());

    await dresser.call('DELETE', '/api/push/subscribe', {
      endpoint: 'https://push.example.com/1',
    });

    const { integrations } = await dresser.state();
    expect(integrations.find(one => one.id === 'push')!.state).toBe('off');
  });

  it('reaches phones and ntfy, with the password of the topic in a header and an absolute link', async () => {
    const posts: object[] = [];
    const ntfy = await startHttpServer(async (request, response) => {
      const body = Buffer.concat(await request.toArray()).toString();
      const { authorization } = request.headers;
      posts.push({ url: request.url, authorization, ...JSON.parse(body) });
      response.end('{}');
    });
    await subscribe(aPhone());
    await dresser.patch('/api/settings', {
      ntfy: ntfy.url.replace('//', '//me:pw@') + '/my-topic',
    });

    const answer = await sendTest();
    await ntfy.close();

    expect(answer.body.data.sent).toBe(2);
    expect(posts[0]).toMatchObject({
      url: '/',
      topic: 'my-topic',
      title: 'Notifications work',
      click: 'https://dresser.example.com/#today',
      authorization: 'Basic ' + Buffer.from('me:pw').toString('base64'),
    });
  });
});
