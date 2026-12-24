import { pack, upcoming, washTasks } from '../../shared/logic.ts';
import { leave, openTalk, said, say, talk } from './assistant.ts';
import { button, expect, menu, open, openPlan, shut, test, undo, W } from './test.ts';

const long = (days: number) => new Date(Date.now() + days * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: process.env.E2E_TZ ?? 'Europe/London' });

test('an event in words, with an outfit and when to wash for it', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/laundry/basket', { ids: ['s4', 's5', 's6', 's17'], on: true }); await open(page, 'plan'); await say(page, 'Dinner with Anna on Saturday at 8pm');
  const plan = await dresser.until(s => s.plans.find(p => /anna/i.test(p.title))); expect(plan.occ).toBe('smartcasual'); const at = new Date(plan.at); expect(at.getDay()).toBe(6); expect(at.toLocaleString('en-GB', { timeZone: process.env.E2E_TZ ?? 'Europe/London', hour: '2-digit' })).toBe('20');
  await expect(talk(page).getByRole('region', { name: plan.title }).locator('img').first(), 'the outfit is shown under the answer').toBeVisible(); await leave(page); await openPlan(page, plan.id); await shut(page);
  const row = page.locator('main#view').getByRole('button', { name: /anna/i }).first(); await expect(row).toBeVisible(); await expect(row.locator('img').first()).toBeVisible();
  const s = await dresser.state(), up = upcoming(s).find(p => p.plan.id === plan.id)!; expect(up.pick, 'an outfit is ready for it').toBeTruthy(); expect(washTasks(s).length).toBeGreaterThan(0);
  await expect(page.locator('main#view')).toContainText(/wash by/i); await open(page, 'laundry'); await expect(page.locator('main#view'), 'the load that is open says what it is for').toContainText(/by .* for /i);
});

test('change a plan: another outfit, another time, by talking, and remove it with undo', async ({ page, dresser }) => {
  await openPlan(page, 'sample-p1'); const plan = async () => (await dresser.state()).plans.find(p => p.id === 'sample-p1')!;
  const swaps = () => page.getByRole('button', { name: new RegExp(`^${W.swap} `) }).evaluateAll(l => l.map(b => b.getAttribute('aria-label')).join()); await expect.poll(swaps).not.toBe(''); const first = await swaps(); await button(page, W.another).click(); await expect.poll(swaps).not.toBe(first);
  const hour = async () => new Date((await plan()).at).toLocaleTimeString('en-GB', { timeZone: process.env.E2E_TZ ?? 'Europe/London', hour: '2-digit', minute: '2-digit' });
  const time = page.getByLabel(W.plan.time, { exact: true }); await time.fill('11:15'); await time.press('Enter'); await expect.poll(hour).toBe('11:15');
  await button(page, W.plan.change).click(); await expect(button(page, 'Not about Office day')).toBeVisible(); await say(page, 'at 10:30'); await expect.poll(hour).toBe('10:30'); await leave(page);
  await openPlan(page, 'sample-p1'); await button(page, W.remove).click(); await dresser.until(s => !s.plans.some(p => p.title === 'Office day')); await shut(page); await undo(page); await dresser.until(s => s.plans.some(p => p.title === 'Office day'));
});

test('a second outfit on the same day, each with its own time', async ({ page, dresser }) => {
  await openPlan(page, 'sample-p1'); await button(page, W.plan.add).click(); await page.getByRole('button', { name: W.style.casual, exact: true }).click();
  const added = await dresser.until(s => s.plans.find(p => p.title === W.style.casual)), office = (await dresser.state()).plans.find(p => p.id === 'sample-p1')!; expect(new Date(added.at).toDateString()).toBe(new Date(office.at).toDateString()); expect(added.at).toBeGreaterThan(office.at);
  const tabs = page.getByRole('group', { name: W.outfits, exact: true }); await expect(tabs.getByRole('button', { name: new RegExp('^' + W.style.casual) })).toHaveAttribute('aria-pressed', 'true'); await tabs.getByRole('button', { name: /^Office day/ }).click(); await expect(page.getByLabel(W.plan.time, { exact: true })).toHaveValue('09:00');
});

test('today shows what was worn before, and a plan can be put on', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/wear', { ids: ['s9', 's16', 's20'], occ: 'casual' }); await dresser.call('POST', '/api/return', { to: {} }); await open(page, 'plan'); const today = page.getByRole('list', { name: 'Week' }).locator('[aria-current=date]');
  await expect(today).toContainText(W.home); await today.getByRole('button', { name: /^Casual/ }).click(); await expect(button(page, W.saveOutfit)).toBeVisible();
});

test('without a date it asks for one instead of guessing, and says what it did not understand', async ({ page, dresser }) => {
  const n = (await dresser.state()).plans.length; await open(page, 'plan'); await say(page, 'Something nice'); await expect(talk(page).getByText(W.plan.when, { exact: true })).toBeVisible(); expect((await dresser.state()).plans).toHaveLength(n);
  await say(page, 'tomorrow'); await dresser.until(s => s.plans.some(p => p.title === 'Something nice')); await say(page, `Oslo from ${long(6)} to ${long(8)} with my parents`); await expect(talk(page)).toContainText(/Not understood: .*with my parents/); await dresser.until(s => s.trips.some(t => t.place === 'Oslo'));
});

test('pack for a trip, leave, and come back', async ({ page, dresser }) => {
  await open(page, 'trip-sample-t1'); await expect(page.getByRole('heading', { level: 1 })).toContainText('Lisbon'); const list = page.getByRole('region', { name: W.trip.list });
  const pieces = (checked: boolean) => list.getByRole('listitem').filter({ has: page.locator('img') }).getByRole('checkbox', { checked }); await expect(pieces(false).first()).toBeVisible(); const n = Math.min(3, await pieces(false).count());
  for (let i = 0; i < n; i++) { await pieces(false).first().click(); await expect(pieces(true)).toHaveCount(i + 1); } await list.getByRole('checkbox').last().click(); await dresser.until(s => s.trips[0].packed.length === n + 1); await page.reload(); await expect(pieces(true)).toHaveCount(n);
  // what is not in the suitcase is named, and can be packed or left
  await button(page, W.trip.done).click(); const ask = page.getByRole('dialog'); await expect(ask).toContainText(/not packed/i); await expect(ask.getByRole('button', { name: W.trip.leaveOut })).toBeVisible(); await ask.getByRole('button', { name: W.trip.packAll }).click();
  const away = await dresser.until(s => s.trips[0].state === 'away' ? s : null); expect(away.items.filter(i => i.status === 'packed').length).toBeGreaterThan(n);
  await button(page, W.trip.finish).click(); const home = await dresser.until(s => s.trips[0]?.state === 'done' ? s : null); expect(home.items.filter(i => i.status === 'packed')).toHaveLength(0); await expect(button(page, W.trip.finish)).toHaveCount(0);
});

test('a day of the trip gets something else to do by talking, and another piece with a tap', async ({ page, dresser }) => {
  await open(page, 'trip-sample-t1'); await button(page, W.plan.change).click(); await expect(button(page, 'Not about Lisbon')).toBeVisible(); await say(page, 'hiking on day 2, can wash on day 3, no boots'); const t = await dresser.until(s => s.trips.find(t => t.id === 'sample-t1' && t.acts[1] === 'sporty')); expect(t.how).toMatchObject({ what: { 1: 'Hiking' }, wash: [2], not: ['boot'] }); expect(pack(await dresser.state(), t).list.some(i => i.type === 'boot')).toBe(false);
  await leave(page); const day = page.locator('main#view').getByRole('listitem').filter({ hasText: 'Hiking' }).first(), swap = day.getByRole('button', { name: new RegExp(`^${W.swap} `) }).last(), was = await swap.getAttribute('aria-label'); await swap.click();
  const d = page.getByRole('dialog'); await expect(d).toBeVisible(); await d.locator('button:has(img):not([aria-pressed=true]):not([disabled])').first().click(); const save = d.getByRole('button', { name: W.save, exact: true }); if (await save.isVisible().catch(() => false)) await save.click(); await expect(d).toBeHidden(); await dresser.until(s => s.trips.find(x => x.id === 'sample-t1')!.swaps); await expect(day.getByRole('button', { name: was!, exact: true })).toHaveCount(0);
});

test('a whole trip from one sentence', async ({ page, dresser }) => {
  await open(page, 'plan'); await say(page, `Oslo from ${long(5)} to ${long(8)}, a day of hiking, one nice dinner, hand luggage only`); const t = await dresser.until(s => s.trips.find(t => t.place === 'Oslo')); expect(t).toMatchObject({ days: 4, how: { bag: 'hand' } }); expect(t.lat).toBeCloseTo(59.9, 0); expect(t.acts).toContain('sporty'); expect(t.acts).toContain('smartcasual');
  const card = talk(page).getByRole('region', { name: 'Oslo' }); await expect(card).toContainText(/-?\d+°/); await expect(card.getByRole('listitem')).toHaveCount(4); await expect(card.locator('img').first()).toBeVisible(); await card.getByRole('link').first().click(); await expect(page).toHaveURL(new RegExp('#trip-' + t.id)); await expect(page.getByRole('region', { name: W.trip.list })).toBeVisible();
});

test.describe('with a model', () => {
  test.use({ keys: true });
  test('looks, packs, answers; the talk is kept until it is cleared', async ({ page, dresser }) => {
    await dresser.call('DELETE', '/api/trips/sample-t1'); await open(page, 'plan'); await say(page, 'Lisbon in two weeks, two days of hiking'); const t = await dresser.until(s => s.trips.find(t => t.place === 'Lisbon')); expect(t.acts[1]).toBe('sporty'); const card = talk(page).getByRole('region', { name: 'Lisbon' }); await expect(card).toContainText(W.plan.worn); expect(pack(await dresser.state(), t).days.every(d => d.outfit)).toBe(true);
    await say(page, 'no boots'); await dresser.until(s => s.trips.find(x => x.id === t.id)?.how?.not?.includes('boot')); await expect(card, 'one card, under the last answer about it').toHaveCount(1); await page.reload(); await openTalk(page); await expect(said(page, 'no boots')).toBeAttached();
    await say(page, 'delete it'); await dresser.until(s => !s.trips.some(x => x.id === t.id)); await talk(page).getByRole('button', { name: W.undo }).last().click(); await dresser.until(s => s.trips.some(x => x.id === t.id)); expect(await dresser.paid('chat')).toBeGreaterThan(5);
    await button(talk(page), W.more).click(); await page.getByRole('menuitem', { name: W.plan.clear }).click(); await expect(talk(page).locator('[data-mine]')).toHaveCount(0); await expect(page.getByRole('list', { name: W.plan.examples })).toBeVisible();
  });
});
