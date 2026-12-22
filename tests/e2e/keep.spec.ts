// What the person sees of a restart, an update, a backup and a lost connection. The data itself is checked in server.spec.ts.
import { form, garment } from './pictures.ts';
import { another, button, expect, open, pick, Clotheshorse, sure, test, W } from './test.ts';

test('the browser stays signed in and catches up after a restart and an update', async ({ page, horse, problems }) => {
  test.slow(); problems.allow(/failed|console|50\d/); await horse.call('PATCH', '/api/items/s1', { name: 'Kept' }); await open(page, 'wardrobe'); await horse.restart(); await horse.replace(); await horse.call('PATCH', '/api/items/s1', { name: 'Changed since' });
  await expect(page.getByText('Changed since').first(), 'by itself').toBeVisible({ timeout: 30_000 }); await page.reload(); await expect(page.getByText('Changed since').first()).toBeVisible();
});

test('a first visit does not offer an update', async ({ horse, browser }, info) => {
  for (let n = 0; n < 5; n++) { const p = await another(browser, horse, { ...info.project.use as object, baseURL: horse.url }); await open(p, 'today'); await p.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated'); await p.waitForTimeout(300); await expect(p.getByText(W.update)).toHaveCount(0); await p.context().close(); }
});

test('download a backup, then restore it on a new server', async ({ page, horse, problems }) => {
  test.slow(); problems.allow(/failed|console|401|50\d/); const m = (await horse.call('POST', '/api/media', await form(garment(), { kind: 'front' }))).data; await horse.call('PATCH', '/api/items/s1', { name: 'From the backup', photos: { front: m.id } });
  await open(page, 'setup'); const down = page.waitForEvent('download', { timeout: 30_000 }); await (await pick(page.getByRole('link', { name: /back ?up|download|export/i }), button(page, /back ?up|download|export/i))).click(); await sure(page, /download|back ?up/i); const d = await down; expect(d.suggestedFilename()).toMatch(/\.zip$/); const path = await d.path();
  const { readFile } = await import('node:fs/promises'), zip = await readFile(path), fresh = await new Clotheshorse().start();
  try { await fresh.setUp(); const f = new FormData(); f.set('file', new Blob([zip], { type: 'application/zip' }), 'clotheshorse.zip'); await fresh.call('POST', '/api/restore', f); await fresh.ready();
    const s = await fresh.state();
    expect(s.items.find((i: any) => i.id === 's1')?.name).toBe('From the backup'); expect(s.items).toHaveLength((await horse.state()).items.length); const pic = await fetch(`${fresh.url}/media/${m.id}`, { headers: { cookie: fresh.cookie } }); expect(pic.status).toBe(200);
  } finally { await fresh.remove(); }
});

test('opens without a connection and says so', async ({ page, horse, problems }, info) => {
  problems.allow(/.*/); test.skip(info.project.name !== 'laptop' && !process.env.E2E_OFFLINE_ALL, 'Playwright can only cut the connection of a service worker in Chromium');
  await open(page, 'wardrobe'); await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated'); await page.reload(); await open(page, 'today'); await page.waitForTimeout(500);
  await horse.stop(); await page.reload(); await expect(page.locator('main#view')).toBeVisible({ timeout: 15_000 }); await expect(page.locator('.offline').or(page.getByText(/no connection|offline/i)).first()).toBeVisible({ timeout: 15_000 });
  await page.goto('/#wardrobe'); await expect(page.getByText('Cable jumper').first()).toBeVisible();
});
