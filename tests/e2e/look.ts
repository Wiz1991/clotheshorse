// By hand: print what a screen offers to a screen reader, to write a scenario against. Needs the image; the fakes are started for it.
//   node tests/e2e/look.ts today "plan>Office day" "setup>Edit sizes"      open a screen, then press the named buttons
//   KEYS=1 with keys   PHONE=1 on an iPhone   OUT=1 signed out   EMPTY=1 no sample   SHOTS=dir pictures too
import { type Browser, chromium, devices, type Page } from '@playwright/test';
import { startAll } from '../fakes/all.ts';
import { signInBrowser } from './support/devices.ts';
import { Dresser } from './support/dresser.ts';
import { testZone } from './support/time.ts';

const { KEYS, PHONE, OUT, EMPTY, SHOTS } = process.env;

/** What lies on top of the screen, else the screen, else whatever there is. */
async function whatIsOpen(page: Page) {
  const onTop = page.locator('[role=dialog],[role=menu],[role=listbox],dialog[open]');
  if (await onTop.count()) {
    return onTop.first();
  }
  const view = page.locator('main#view');
  if (await view.count()) {
    return view.first();
  }
  return page.locator('body').first();
}

/** `path` is a screen, and behind each > a button to press on it. */
async function look(browser: Browser, dresser: Dresser, path: string) {
  const [screen, ...buttons] = path.split('>');
  const context = await browser.newContext({
    ...(PHONE && devices['iPhone 15']),
    locale: 'en-GB',
    timezoneId: testZone(),
  });
  if (!OUT) {
    await signInBrowser(context, dresser);
  }
  const page = await context.newPage();
  page.on('console', message => {
    if (message.type() === 'error') {
      console.log('!!', message.text().slice(0, 300));
    }
  });
  page.on('pageerror', error => console.log('!!', error.message));

  await page.goto(`${dresser.url}/#${screen}`);
  await page.waitForTimeout(700);
  for (const name of buttons) {
    const button = page.getByRole('button', { name: new RegExp(name, 'i') }).first();
    await button.click({ timeout: 3000 });
    await page.waitForTimeout(400);
  }

  const open = await whatIsOpen(page);
  console.log(`\n=== ${path}\n${await open.ariaSnapshot()}`);
  if (SHOTS) {
    const name = path.replace(/\W+/g, '-');
    await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
  }
  await context.close();
}

process.env.FAKES_HOST = 'host.docker.internal';
const { fakes, env, close: closeFakes } = await startAll();
const urls = Object.fromEntries(fakes.map(fake => [fake.name, fake.url]));
process.env.E2E_FAKES = JSON.stringify({ env, urls });

const dresser = new Dresser({ keys: Boolean(KEYS) });
try {
  await dresser.start();
  await dresser.signInAsOwner();
  if (!EMPTY) {
    await dresser.call('POST', '/api/sample');
  }
  const browser = await chromium.launch();
  for (const path of process.argv.slice(2)) {
    await look(browser, dresser, path);
  }
  await browser.close();
} finally {
  await dresser.remove();
  await closeFakes();
}
