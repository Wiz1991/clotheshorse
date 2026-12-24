// A private calendar address, as Google, Apple and Outlook give them: a plan in two days, one that repeats, an all-day one and one that was cancelled.
// By hand:    node tests/fakes/calendar.ts 8896   then add http://localhost:8896/private.ics
import http from 'node:http';
import type { AddressInfo } from 'node:net';

const DAY = 864e5;
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');
const at = (days: number, h: number) => new Date(Date.now() + days * DAY).setUTCHours(h, 0, 0, 0);
export const ics = () =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dresser//Test//EN',
    'BEGIN:VEVENT',
    'UID:dinner@test',
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(at(2, 19))}`,
    `DTEND:${utc(at(2, 21))}`,
    'SUMMARY:Dinner at Kiln',
    'LOCATION:Soho\\, London',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:standup@test',
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(at(-7, 9))}`,
    `DTEND:${utc(at(-7, 10))}`,
    'RRULE:FREQ=WEEKLY;COUNT=5',
    'SUMMARY:Client meeting',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:off@test',
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(at(4, 18))}`,
    'STATUS:CANCELLED',
    'SUMMARY:Cancelled drinks',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
export async function startFakeCalendar(port = 0) {
  const server = http.createServer((req, res) => {
    if (req.url !== '/private.ics') {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': 'text/calendar; charset=utf-8' });
    res.end(ics());
  });
  await new Promise<void>(ok => server.listen(port, '127.0.0.1', ok));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () =>
      new Promise<void>(ok => {
        server.closeAllConnections();
        server.close(() => ok());
      }),
  };
}
if (import.meta.main) {
  const c = await startFakeCalendar(+(process.argv[2] ?? 8896));
  console.log(`${c.url}/private.ics`);
}
