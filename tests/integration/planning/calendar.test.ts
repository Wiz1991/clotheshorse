// A private calendar address becomes plans, and long events a suggestion to pack.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { syncCalendar } from '../../../server/modules/planning/calendar.ts';
import type { Plan } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { setClock } from '../../fixtures/december.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { startHttpServer } from '../../fixtures/http-server.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

const HOUR = 36e5;

const anEvent = (...lines: string[]) =>
  ['BEGIN:VEVENT', 'DTSTAMP:20261201T000000Z', ...lines, 'END:VEVENT'].join('\r\n');
const aCalendar = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:x', ...events, 'END:VCALENDAR'].join('\r\n');

const EVENTS = {
  // every Tuesday, but not on the 29th
  gym: anEvent(
    'UID:gym',
    'SUMMARY:Gym',
    'DTSTART;TZID=Europe/London:20261201T180000',
    'DTEND;TZID=Europe/London:20261201T190000',
    'RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270107T000000Z',
    'EXDATE;TZID=Europe/London:20261229T180000',
  ),
  gymMovedToWednesday: anEvent(
    'UID:gym',
    'SUMMARY:Gym',
    'RECURRENCE-ID;TZID=Europe/London:20270105T180000',
    'DTSTART;TZID=Europe/London:20270106T200000',
    'DTEND;TZID=Europe/London:20270106T210000',
  ),
  dinner: anEvent(
    'UID:dinner',
    'SUMMARY:Dinner with Sam',
    'DTSTART:20261224T193000Z',
    'DTEND:20261224T220000Z',
    'LOCATION:Brat\\, London',
    'ATTENDEE:mailto:sam@example.com',
    'DESCRIPTION:secret',
  ),
  cancelled: anEvent(
    'UID:gone',
    'SUMMARY:Client meeting',
    'STATUS:CANCELLED',
    'DTSTART:20261223T100000Z',
    'DTEND:20261223T110000Z',
  ),
  teamMeeting: anEvent(
    'UID:standup',
    'SUMMARY:Team meeting',
    'DTSTART:20261223T090000Z',
    'DTEND:20261223T093000Z',
  ),
  secondMeetingThatDay: anEvent(
    'UID:second',
    'SUMMARY:Interview',
    'DTSTART:20261223T140000Z',
    'DTEND:20261223T150000Z',
  ),
  birthday: anEvent(
    'UID:bday',
    "SUMMARY:Anna's birthday",
    'DTSTART;VALUE=DATE:20261226',
    'DTEND;VALUE=DATE:20261227',
  ),
  wedding: anEvent(
    'UID:wed',
    'SUMMARY:Wedding of Jo and Max',
    'DTSTART;VALUE=DATE:20270102',
    'DTEND;VALUE=DATE:20270103',
  ),
  lisbon: anEvent(
    'UID:lis',
    'SUMMARY:Lisbon',
    'DTSTART;VALUE=DATE:20270108',
    'DTEND;VALUE=DATE:20270112',
  ),
  unclear: anEvent(
    'UID:odd',
    'SUMMARY:Fitting with Rosa',
    'DTSTART:20261230T100000Z',
    'DTEND:20261230T110000Z',
  ),
  farAway: anEvent('UID:late', 'SUMMARY:Dinner in March', 'DTSTART:20270301T190000Z'),
};
const FULL_CALENDAR = aCalendar(...Object.values(EVENTS));

let dresser: TestDresser;
let ai: FakeAI;
let calendar: { url: string; close: () => Promise<void>; body: string; status: number };

beforeEach(async () => {
  setClock(NOW);
  ai = await startFakeAI();
  const server = await startHttpServer((_request, response) => {
    response.writeHead(calendar.status, { 'content-type': 'text/calendar' });
    response.end(calendar.body);
  });
  calendar = { ...server, body: FULL_CALENDAR, status: 200 };
  withEnv({ ANTHROPIC_BASE_URL: ai.url, DRESSER_ALLOW_PRIVATE_FETCH: '1' });
  dresser = await startDresser({ modules: ['planner'] });
});
afterEach(async () => {
  await dresser.close();
  await calendar.close();
  await ai.close();
});

const sync = () => syncCalendar(dresser.server);
const connect = async () => {
  const { store } = dresser.server;
  store.change(() => store.setSettings({ calendars: [calendar.url + '/secret.ics'] }));
  await sync();
};
const calendarPlans = (): Plan[] =>
  dresser.server.store
    .all('plan')
    .filter(plan => plan.source === 'calendar')
    .sort((one, other) => one.at - other.at);
const planCalled = (title: string) => calendarPlans().find(plan => plan.title === title);
const suggestions = async () =>
  (await dresser.state()).notices.filter(notice => notice.key.startsWith('trip-suggest'));
const calendarInSettings = async () =>
  (await dresser.state()).integrations.find(one => one.id === 'calendar')!;

describe('plans from a calendar', () => {
  it('are repeated, moved and all-day events that clothes matter for', async () => {
    await connect();

    const plans = calendarPlans().map(plan => [
      plan.title,
      plan.occ,
      new Date(plan.at).toISOString(),
    ]);
    expect(plans).toEqual([
      ['Gym', 'sporty', '2026-12-22T18:00:00.000Z'],
      ['Team meeting', 'smartcasual', '2026-12-23T09:00:00.000Z'],
      ['Dinner with Sam', 'smartcasual', '2026-12-24T19:30:00.000Z'],
      ['Wedding of Jo and Max', 'smart', new Date(2027, 0, 2, 12).toISOString()],
      ['Gym', 'sporty', '2027-01-06T20:00:00.000Z'],
    ]);
  });

  it('know the first part of the address', async () => {
    await connect();

    expect(planCalled('Dinner with Sam')!.place).toBe('Brat');
  });

  it('show in Settings that the calendar works', async () => {
    await connect();

    expect(await calendarInSettings()).toMatchObject({ state: 'on' });
  });

  it('are two for a meeting and a dinner on one day, and one for two meetings', async () => {
    calendar.body = aCalendar(
      anEvent(
        'UID:m1',
        'DTSTART:20261228T100000Z',
        'DTEND:20261228T110000Z',
        'SUMMARY:Client meeting',
      ),
      anEvent(
        'UID:m2',
        'DTSTART:20261228T130000Z',
        'DTEND:20261228T140000Z',
        'SUMMARY:Meeting with Jo',
      ),
      anEvent(
        'UID:d1',
        'DTSTART:20261228T190000Z',
        'DTEND:20261228T210000Z',
        'SUMMARY:Dinner with Anna',
      ),
    );

    await connect();
    await sync();

    expect(calendarPlans().map(plan => plan.title)).toEqual(['Client meeting', 'Dinner with Anna']);
  });
});

describe('a trip in a calendar', () => {
  it('is suggested for packing, and never added by itself', async () => {
    await connect();

    expect((await dresser.state()).trips).toHaveLength(0);
    expect((await suggestions())[0]).toMatchObject({
      title: 'Pack for Lisbon?',
      link: '#plan',
      kind: 'trip',
    });
  });

  it('is not suggested again once that was dismissed', async () => {
    await connect();
    const [suggestion] = await suggestions();

    await dresser.post(`/api/notices/${suggestion.id}/dismiss`);
    await sync();

    expect(await suggestions()).toHaveLength(0);
  });
});

describe('the next sync', () => {
  beforeEach(connect);

  it('moves a plan with its event and keeps what the person changed', async () => {
    const dinner = planCalled('Dinner with Sam')!;
    await dresser.patch('/api/plans/' + dinner.id, { occ: 'smartcasual', at: dinner.at - HOUR });

    const dinnerADayLater = EVENTS.dinner.replace('20261224T193000Z', '20261225T183000Z');
    calendar.body = aCalendar(...Object.values({ ...EVENTS, dinner: dinnerADayLater }));
    await sync();

    expect(calendarPlans().find(plan => plan.id === dinner.id)).toMatchObject({
      occ: 'smartcasual',
      at: Date.UTC(2026, 11, 25, 17, 30),
    });
  });

  it('does not bring back a plan the person removed', async () => {
    const meeting = planCalled('Team meeting')!;
    await dresser.delete('/api/plans/' + meeting.id);

    await sync();

    expect(calendarPlans().find(plan => plan.id === meeting.id)!.hidden).toBe(true);
  });

  it('removes the plan of an event that is gone, and leaves the others', async () => {
    const [gym] = calendarPlans();
    const { wedding: _, ...others } = EVENTS;

    calendar.body = aCalendar(...Object.values(others));
    await sync();

    expect(calendarPlans().some(plan => plan.occ === 'smart')).toBe(false);
    expect(calendarPlans().some(plan => plan.id === gym.id)).toBe(true);
  });

  it('keeps every plan when the calendar does not answer, and names no address', async () => {
    const plansBefore = calendarPlans();

    calendar.status = 500;
    await sync();

    expect(calendarPlans()).toHaveLength(plansBefore.length);
    const { state, detail } = await calendarInSettings();
    expect(state).toBe('error');
    expect(detail).not.toContain('127.0.0.1');
  });

  it('says so when the address is a web page', async () => {
    calendar.body = '<html>hello</html>';
    await sync();

    expect((await calendarInSettings()).detail).toMatch(/not a calendar/);
  });

  it('removes all of its plans when the address was taken out', async () => {
    await dresser.patch('/api/settings', { calendars: [] });
    await dresser.jobsDone();

    expect(calendarPlans()).toHaveLength(0);
  });
});

describe('titles the rules do not know', () => {
  const questions = () => ai.calls.filter(call => call.what === 'calendar');
  beforeEach(async () => {
    withEnv({ ANTHROPIC_API_KEY: 'fake' });
    ai.answers.calendar = { events: [{ n: 0, occasion: 'smart' }] };
    await connect();
  });

  it('get their style from the model', () => {
    expect(planCalled('Fitting with Rosa')?.occ).toBe('smart');
  });

  it('are all that is sent to it', () => {
    const [question] = questions();

    expect(question.text).toContain('fitting with rosa');
    expect(JSON.stringify(question.body)).not.toMatch(/sam@example|secret|Brat|dinner with sam/i);
  });

  it('are asked about once', async () => {
    expect(questions()).toHaveLength(1);

    await sync();

    expect(questions()).toHaveLength(1);
  });
});
