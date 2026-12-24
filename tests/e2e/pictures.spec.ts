import { file, form, garment, person } from './pictures.ts';
import { button, expect, open, test, W } from './test.ts';

test.describe('with a picture service', () => {
  test.use({ keys: true, heavy: true });
  test('a flat lay is offered beside the real photo and only replaces it when chosen', async ({ page, dresser }) => {
    test.setTimeout(150_000); const m = await dresser.call('POST', '/api/media', await form(garment(), { kind: 'front' })); await dresser.call('PATCH', '/api/items/s4', { photos: { front: m.data.id }, hex: '#2f5a86' });
    await open(page, 'item-s4'); await button(page, W.flat.make).click(); const f = await dresser.until(s => s.flatlays.find(f => f.itemId === 's4' && f.state !== 'working'), 120_000); expect(f.error, 'it worked').toBeFalsy(); expect(f.candidates.length).toBeGreaterThan(0);
    expect((await dresser.state()).items.find(i => i.id === 's4')!.photos.flat, 'not before it is chosen').toBeFalsy(); const box = page.getByRole('region', { name: W.flat.choose }), ready = page.getByRole('button', { name: W.flat.open, exact: true }); await expect(box.or(ready)).toBeVisible(); if (await ready.isVisible()) await ready.click(); /* on a phone it opens from a line under the picture */ await expect(box).toContainText(W.flat.made); await expect(box.getByAltText(W.flat.photo, { exact: true })).toBeVisible();
    await box.getByRole('button', { name: W.flat.use, exact: true }).first().click(); await dresser.until(s => s.items.find(i => i.id === 's4')!.photos.flat); await expect(page.locator('main#view')).toContainText(W.flat.made); const i = (await dresser.state()).items.find(i => i.id === 's4')!; expect(i.photos.front, 'the original stays').toBe(m.data.id);
  });
  test('see an outfit on me, with the calculated fit beside it', async ({ page, dresser }) => {
    test.setTimeout(150_000); const T = W.tryOn, m = await dresser.call('POST', '/api/media', await form(garment(), { kind: 'front' })); for (const i of (await dresser.state()).items) await dresser.call('PATCH', '/api/items/' + i.id, { photos: { front: m.data.id } }); // a drawing is not enough to try on
    await open(page, 'you-photos'); await page.getByRole('link', { name: T.go, exact: true }).click(); const go = page.getByRole('button', { name: T.go, exact: true }); await expect(go).toBeDisabled();
    await page.getByLabel(T.front).setInputFiles(await file('me', person())); const ask = page.getByRole('dialog'); await expect(ask).toContainText('I am an adult'); expect((await dresser.state()).settings.adultConfirmed, 'nobody says it for them').toBeFalsy(); await ask.getByRole('button', { name: W.confirm, exact: true }).click(); await dresser.until(s => s.settings.adultConfirmed && s.bodyPhotos.length); /* the photo was kept and went on by itself */ await expect(go).toBeEnabled(); await go.click();
    const t = await dresser.until(s => s.tryons.find(t => t.state !== 'working'), 120_000); expect(t.error, 'it worked').toBeFalsy(); const pic = page.getByAltText(T.on); await expect(pic).toBeVisible(); expect(await pic.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth))).toBeGreaterThan(200);
    await expect(page.locator('main#view')).toContainText(T.made); await expect(page.getByRole('list', { name: T.fit }).getByRole('listitem').first()).toBeVisible(); await expect(page.getByAltText('Your photo'), 'only the new picture is shown').toHaveCount(0); await page.getByRole('button', { name: T.keep, exact: true }).click(); await dresser.until(s => s.tryons[0].keep); await expect(page.getByRole('button', { name: T.kept, exact: true })).toBeVisible();
    // it is kept under Photos and opens from there
    await open(page, 'you-photos'); await page.locator('main#view a[href^="#tryon-/"]').first().click(); await expect(pic).toBeVisible(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); await dresser.until(s => !s.tryons.length);
  });
});

test('without a service for pictures the tools are not offered anywhere', async ({ page }) => { const go = page.getByRole('button', { name: W.tryOn.go, exact: true }).or(page.getByRole('link', { name: W.tryOn.go, exact: true })); for (const s of ['you-photos', 'tryon', 'item-s4', 'today']) { await open(page, s); await expect(go).toHaveCount(0); } });
