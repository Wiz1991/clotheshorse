// The test function every scenario uses: a fresh Dresser, a browser signed in to it, and a check at the end that nothing went wrong quietly.
import { mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';
import type { State } from '../../shared/types.ts';
import { Dresser } from './dresser.ts';
import { W } from './words.ts';
export { expect, Dresser, W };
export interface Problems { list: string[]; allow: (...r: RegExp[]) => void }
interface Fixtures { /** what is in the wardrobe at the start; 'new' was never opened */ begin: 'new' | 'empty' | 'sample'; keys: boolean; env: Record<string, string>; /** more for docker run */ args: string[]; /** takes seconds of every processor, so only two of these run at a time */ heavy: boolean; turn: void; dresser: Dresser; problems: Problems }
/** Collect console errors, crashes and failed requests of a page. */
export function watch(page: Page, list: string[], name = '') {
  page.on('console', m => { if (m.type() === 'error') list.push(`${name}console: ${m.text()} ${m.location().url ?? ''}`); }); page.on('pageerror', e => list.push(`${name}crash: ${e.message}`));
  page.on('response', r => { if (r.status() >= 400) list.push(`${name}${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  page.on('requestfailed', r => { const why = r.failure()?.errorText ?? ''; if (!/abort|cancel/i.test(why) && !r.url().includes('/api/events')) list.push(`${name}failed: ${r.method()} ${r.url()} ${why}`); });
}
export const signIn = (c: BrowserContext, dresser: Dresser, cookie = dresser.cookie) => c.addCookies([{ name: cookie.split('=')[0], value: cookie.slice(cookie.indexOf('=') + 1), url: dresser.url, httpOnly: true, sameSite: 'Lax' }]);
/** Cutting a garment out needs 1.5 GB and all processors for some seconds. More than two at once on one computer slow each other down to minutes. */
const SLOTS = +(process.env.E2E_HEAVY ?? 2);
async function slot() { for (;;) { for (let n = 0; n < SLOTS; n++) { const d = join(process.env.E2E_SLOTS!, String(n)); try { mkdirSync(d); return () => rmdirSync(d); } catch { /* taken */ } } await new Promise(r => setTimeout(r, 250)); } }
export const test = base.extend<Fixtures>({
  begin: ['sample', { option: true }], keys: [false, { option: true }], env: [{}, { option: true }], args: [[], { option: true }], heavy: [false, { option: true }],
  turn: [async ({ heavy }, use) => { const done = heavy ? await slot() : null; try { await use(); } finally { done?.(); } }, { timeout: 1_200_000 }],
  dresser: async ({ begin, keys, env, args, turn }, use, info) => { void turn;
    const dresser = new Dresser({ keys, env, args });
    try { await dresser.start(); if (begin !== 'new') await dresser.setUp(); if (begin === 'sample') await dresser.call('POST', '/api/sample'); await use(dresser); if (info.status !== info.expectedStatus) await info.attach('server log', { body: await dresser.logs(), contentType: 'text/plain' }); } finally { await dresser.remove(); }
  },
  baseURL: async ({ dresser }, use) => use(dresser.url),
  context: async ({ context, dresser }, use) => { if (dresser.cookie) await signIn(context, dresser); await use(context); },
  problems: [async ({ page }, use) => { const list: string[] = [], ok: RegExp[] = []; watch(page, list); await use({ list, allow: (...r) => { ok.push(...r); } }); expect(list.filter(x => !ok.some(r => r.test(x))), 'errors in the browser').toEqual([]); }, { auto: true }],
});
/** A second person, phone or tablet looking at the same Dresser. */
export async function another(browser: Browser, dresser: Dresser, o: { cookie?: string; signedIn?: boolean } & Parameters<Browser['newContext']>[0] = {}) { const { cookie, signedIn = true, ...rest } = o, c = await browser.newContext({ baseURL: dresser.url, locale: 'en-GB', timezoneId: process.env.E2E_TZ, ...rest }); if (signedIn) await signIn(c, dresser, cookie); return c.newPage(); }
/** Open a screen by its hash and wait until it has drawn. */
export async function open(page: Page, screen: string) { await page.goto('/#' + screen); await expect(page.locator('main#view')).toBeVisible(); await expect(page.locator('main#view .spinrow, .fullmsg')).toHaveCount(0); await expect(page.locator('main#view').getByRole('heading').first()).toBeVisible(); }
/** A plan in its week, with the panel or the sheet of that day open. */
export async function openPlan(page: Page, id: string) { await open(page, 'today'); await page.goto('/#plan-' + id); await expect(page.getByRole('group', { name: 'Outfits', exact: true })).toBeVisible(); }
/** Opens a load on Laundry, unless it is open: the first one is from the start. */
export async function openLoad(page: Page, name: string) { const row = page.getByRole('list', { name: W.laundry.loads }).getByRole('button', { name: new RegExp('^' + name) }).first(); await expect(row).toBeVisible(); if (await row.getAttribute('aria-pressed') !== 'true' && await row.getAttribute('aria-expanded') !== 'true') await row.click(); }
/** The way back on the page of the machine. */
export const toLaundry = (page: Page) => page.getByTitle('Laundry', { exact: true }).click();
/** Closes a sheet if one is open. On a laptop the same thing stands beside the page. */
export async function shut(page: Page) { if (await page.getByRole('dialog').isVisible()) await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); }
/** The first of several candidates that is on screen: lets a test survive a change of wording. */
export async function pick(...c: Locator[]): Promise<Locator> { const any = c.slice(1).reduce((a, b) => a.or(b), c[0]); await expect(any.first()).toBeVisible(); for (const l of c) for (const x of await l.all()) if (await x.isVisible()) return x; return any.first(); }
/** The password box itself, not the button that shows it. */
export const secret = (p: Page | Locator) => p.locator('input[type=password]');
/** Type a town and take the first suggestion that fits. */
export async function choosePlace(p: Page | Locator, town: string, land: RegExp) { await p.getByRole('combobox', { name: /town|city|where|place/i }).fill(town); await p.getByRole('listbox').getByRole('option', { name: land }).first().click(); }
export const button = (p: Page | Locator, name: RegExp | string) => p.getByRole('button', { name });
/** The control that belongs to a heading: settings are rows with a title on the left and what you can do on the right. */
export const beside = (p: Page, title: RegExp | string, role: 'button' | 'link' | 'switch' | 'textbox' = 'button') => p.locator('main#view').getByRole('heading', { name: title }).first().locator('xpath=ancestor::*[.//button or .//a or .//input][1]').getByRole(role);
/** The button that puts one garment in the laundry. */
export const soil = (p: Page | Locator, name: string) => p.getByRole('button', { name: `${name}: laundry`, exact: true });
/** Come home: press the button, change what is asked, and Done. */
export const goHome = async (p: Page, change?: (sheet: Locator) => Promise<unknown>) => { await p.getByRole('button', { name: W.backHome, exact: true }).click(); const d = p.getByRole('dialog', { name: W.backHome }); await expect(d).toBeVisible(); await change?.(d); await d.getByRole('button', { name: W.done, exact: true }).click(); await expect(d).toBeHidden(); };
/** Keep or Laundry for one piece in that sheet. */
export const sorted = (sheet: Locator, name: string, to: 'keep' | 'toBasket') => sheet.getByRole('group', { name, exact: true }).getByRole('button', { name: W[to], exact: true });
export const toast = (p: Page) => p.locator('#toast');
export const undo = async (p: Page) => { await toast(p).getByRole('button', { name: W.undo }).click(); await expect(toast(p)).toContainText(/undone/i); };
/** Home or one style in the row on Today and on the wall. "Smart" is not "Smart casual", and the one that is on adds "on now". */
export const card = (p: Page | Locator, style: keyof typeof W.style | 'home') => p.getByRole('group', { name: W.styles, exact: true }).getByRole('button', { name: new RegExp(`^${style === 'home' ? W.home : W.style[style]}(,|$)`) });
/** That row on Today, with the clothes below it. */
export const stage = (p: Page) => p.getByRole('region', { name: W.styles, exact: true });
/** Go out: tap a style, then wear what it shows. */
export const dress = async (p: Page, style: keyof typeof W.style = 'casual') => { await card(p, style).click(); await p.getByRole('button', { name: W.wearThis, exact: true }).click(); };
/** Keep a finger on the clock of a paired tablet until it asks what to do. */
export const hold = async (p: Page) => { const b = (await p.getByRole('button', { name: W.people.clock }).boundingBox())!, d = p.getByRole('dialog'); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await expect(d).toBeVisible(); await p.mouse.up(); return d; };
/** The outfits of today that somebody went out in. The clothes for at home are in the same list. */
export const outs = (s: State) => s.day.filter(o => !o.home);
/** Choose from a list that opens on a button, such as Currency or Sort. */
export const choose = async (p: Page, list: string, option: string | RegExp) => { await p.getByRole('combobox', { name: list }).first().click(); await p.getByRole('option', { name: option, exact: true }).click(); };
/** Choose from the menu behind a button. `kind` is menuitemcheckbox for filters. */
export const menu = async (p: Page, open: string, entry: string, kind: 'menuitem' | 'menuitemcheckbox' = 'menuitem') => { await p.getByRole('button', { name: open, exact: true }).first().click(); await p.getByRole(kind, { name: entry, exact: true }).click(); };

/** Agree if the app asks whether you are sure, and carry on if it does not. */
export const sure = async (p: Page, name: RegExp) => { await p.waitForTimeout(500); const b = p.getByRole('dialog').getByRole('button', { name }).last(); if (await b.isVisible()) await b.click(); };
/* ---------- checks for any screen ---------- */
/** Things wider than the screen, unless they sit in a strip that scrolls on purpose. */
export const wide = (page: Page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth, out: string[] = [];
  if (document.documentElement.scrollWidth > w + 1) out.push(`page is ${document.documentElement.scrollWidth} wide on a ${w} screen`);
  const strip = (e: Element | null): boolean => { for (; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
  // the wall view bleeds over the edge on purpose, so that it can drift a few pixels and not burn in
  for (const e of document.body.querySelectorAll('*')) { const r = e.getBoundingClientRect(), d = e.closest('.wallv') ? 13 : 1.5; if (r.width && r.height && (r.right > w + d || r.left < -d) && getComputedStyle(e).position !== 'fixed' && !strip(e.parentElement)) out.push(`${e.tagName.toLowerCase()}.${String((e as HTMLElement).className).slice(0, 40)} spans ${Math.round(r.left)} to ${Math.round(r.right)}`); }
  return out.slice(0, 6);
});
/** Controls a finger would miss: under 44 px in either direction (36 for a mouse, see docs/UI.md), counting an enlarged hit area or the label around it. Links inside a sentence are exempt, as in WCAG 2.5.8. */
export const small = (page: Page) => page.evaluate(() => {
  const min = matchMedia('(pointer: coarse)').matches ? 44 : 36, out: string[] = [], seen = new Set<Element>(), top = document.querySelector('[role=dialog],dialog[open]') ?? document.body;
  for (const e of top.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,summary,[role=button],[role=switch],[role=tab]')) {
    const t = (e.matches('input,[role=switch],[role=checkbox]') && e.closest('label')) as HTMLElement || e, c = getComputedStyle(e), b = t.getBoundingClientRect();
    if (seen.has(t) || !b.width || !b.height || c.visibility === 'hidden' || (e as HTMLButtonElement).disabled || e.closest('[inert],[hidden]') || !e.checkVisibility?.()) continue; seen.add(t);
    if (b.width >= min - .5 && b.height >= min - .5) continue; // the name under a picture leads to the same place as the picture, which is large enough (WCAG 2.5.8, equivalent)
    if (e.tagName === 'A' && [...top.querySelectorAll<HTMLAnchorElement>('a[href]')].some(a => a !== e && a.href === (e as HTMLAnchorElement).href && a.offsetWidth >= min && a.offsetHeight >= min)) continue;
    if (e.tagName === 'A' && c.display === 'inline' && e.parentElement!.textContent!.trim().length > e.textContent!.trim().length + 3) continue;
    t.scrollIntoView({ block: 'center', inline: 'center' }); const r = t.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = min / 2 - 1;
    const hit = ([a, d]: number[]) => { const g = document.elementFromPoint(a, d); return !!g && (t.contains(g) || e.contains(g)); };
    if (![[x - Math.max(h, 0), y], [x + h, y], [x, y - h], [x, y + h]].filter(([a, d]) => a > 0 && d > 0 && a < innerWidth && d < innerHeight).every(hit)) out.push(`${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}" is ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  scrollTo(0, 0); return out.slice(0, 12);
});
/** Serious accessibility faults only, each with where it is. The one rule left out is still experimental in axe and off by default. */
export async function faults(page: Page) { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).disableRules(['label-content-name-mismatch']).analyze(); return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes.slice(0, 4).map(n => n.target.join(' ') + (v.id === 'color-contrast' ? ' ' + (n.any[0]?.data as any)?.contrastRatio : '')).join(' | ')}`); }
/** Everything above at once, one line per fault. */
export const sound = async (page: Page, name: string) => [...(await wide(page)).map(x => `${name}: too wide: ${x}`), ...(await small(page)).map(x => `${name}: too small: ${x}`), ...(await faults(page)).map(x => `${name}: ${x}`)];
