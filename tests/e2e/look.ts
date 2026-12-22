// By hand: print what a screen offers to a screen reader, to write a scenario against. Needs the image; the fakes are started for it.
//   node tests/e2e/look.ts today "plan>Office day" "setup>Edit sizes"      open a screen, then press the named buttons      KEYS=1 with keys   PHONE=1 on an iPhone   OUT=1 signed out   EMPTY=1 no sample   SHOTS=dir pictures too
import { chromium, devices } from '@playwright/test';
import { startAll } from '../fakes/all.ts';
import { Clotheshorse } from './horse.ts';
process.env.FAKES_HOST = 'host.docker.internal'; const all = await startAll(); process.env.E2E_FAKES = JSON.stringify({ env: all.env, urls: Object.fromEntries(all.fakes.map(f => [f.name, f.url])) }); const r = new Clotheshorse({ keys: !!process.env.KEYS });
try {
  await r.start(); await r.setUp(); if (!process.env.EMPTY) await r.call('POST', '/api/sample'); const b = await chromium.launch();
  for (const step of process.argv.slice(2)) {
    const c = await b.newContext({ ...(process.env.PHONE && devices['iPhone 15']), locale: 'en-GB', timezoneId: process.env.E2E_TZ ?? 'Europe/London' }), p = await c.newPage(), [s, ...press] = step.split('>'); if (!process.env.OUT) await c.addCookies([{ name: r.cookie.split('=')[0], value: r.cookie.slice(r.cookie.indexOf('=') + 1), url: r.url }]);
    p.on('console', m => m.type() === 'error' && console.log('!!', m.text().slice(0, 300))); p.on('pageerror', e => console.log('!!', e.message));
    await p.goto(r.url + '/#' + s); await p.waitForTimeout(700); for (const x of press) { await p.getByRole('button', { name: new RegExp(x, 'i') }).first().click({ timeout: 3000 }); await p.waitForTimeout(400); }
    const at = p.locator('[role=dialog],[role=menu],[role=listbox],dialog[open]'); console.log(`\n=== ${step}\n` + await ((await at.count()) ? at : (await p.locator('main#view').count()) ? p.locator('main#view') : p.locator('body')).first().ariaSnapshot()); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${step.replace(/\W+/g, '-')}.png`, fullPage: true }); await c.close();
  }
  await b.close();
} finally { await r.remove(); await all.close(); }
