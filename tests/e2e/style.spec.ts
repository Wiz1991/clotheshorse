// The Style tab: colouring from a photo or by hand, build and age, comparing colours, likes and dislikes, advice.
import { FACE, face, file, form, garment, person } from './pictures.ts';
import { button, choose, expect, open, test, W } from './test.ts';
const Y = W.colours, far = (a: string, b: string) => Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));

test('colouring by hand, build, age and a dislike, without a photo or a key', async ({ page, dresser }) => {
  await open(page, 'you'); await page.getByRole('link', { name: Y.tab }).click(); await expect(page.getByRole('heading', { name: Y.look })).toBeVisible(); await expect(page.getByRole('button', { name: Y.get })).toHaveCount(0); await expect(button(page, Y.compare), 'needs a photo').toHaveCount(0);
  const change = page.getByRole('button', { name: Y.change, exact: true }); await change.click(); const sheet = page.getByRole('dialog');
  for (const [part, n] of [[Y.skin, 3], [Y.hair, 2], [Y.eyes, 1]] as const) { const b = page.getByRole('group', { name: part, exact: true }).getByRole('button').nth(n); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true'); }
  await dresser.until(s => s.settings.look.skin && s.settings.look.hair && s.settings.look.eyes); let l = (await dresser.state()).settings.look; expect(l.src).toEqual({ skin: 'you', hair: 'you', eyes: 'you' }); 
  await page.getByRole('group', { name: Y.hair, exact: true }).getByRole('button', { name: Y.none }).click(); await dresser.until(s => s.settings.look.bald); await choose(page, Y.build, 'Athletic'); await dresser.until(s => s.settings.look.build === 'athletic'); await sheet.getByRole('button', { name: Y.done }).click(); await expect(sheet).toHaveCount(0); await expect(page.getByText(Y.suit, { exact: true }).first(), 'advice on colours follows by itself').toBeVisible();
  const born = page.getByLabel(Y.born); await born.fill('1890'); await born.press('Tab'); await expect(born).toHaveAttribute('aria-invalid', 'true'); expect((await dresser.state()).settings.look.born, 'an impossible year is not saved').toBeUndefined();
  await born.fill('2001'); await born.press('Tab'); await dresser.until(s => s.settings.look.born === 2001); await button(page, Y.seems).click(); await dresser.until(s => s.settings.look.seems === 'younger');
  await page.getByRole('button', { name: W.add, exact: true }).click(); const d = page.getByRole('dialog'); await expect(d.getByRole('button', { name: W.add, exact: true }), 'nothing chosen yet').toBeDisabled(); await choose(page, Y.type, 'Jeans'); await choose(page, Y.cut, 'Slim'); await d.getByRole('button', { name: W.add, exact: true }).click(); await expect(d).toHaveCount(0);
  l = (await dresser.state()).settings.look; expect(l.rules).toMatchObject([{ say: 'never', type: 'jeans', cut: 'slim' }]); await page.reload(); await open(page, 'you-style'); const out = page.getByRole('button', { name: /^Remove .*jeans/i }); await out.click(); await dresser.until(s => !s.settings.look.rules?.length); await expect(out).toHaveCount(0); await expect(page.getByLabel(Y.born)).toHaveValue('2001');
});

test.describe('with a photo and a key', () => {
  test.use({ keys: true });
  test('one press reads my photos, then compare colours, get advice, delete a photo', async ({ page, dresser }) => {
    test.slow();
    await dresser.setUp();
    await dresser.call('PATCH', '/api/settings', { adultConfirmed: true });
    await open(page, 'you-style');
    await expect(page.getByRole('group', { name: Y.skin }), 'nobody is asked for a skin colour').toHaveCount(0);
    await expect(page.getByRole('button', { name: Y.change, exact: true })).toHaveCount(0);
    for (const [kind, picture] of [['face', face()], ['front', person()]] as const) await dresser.call('POST', '/api/body/photos', await form(picture, { kind, anyway: '1' }));
    await page.reload();
    await expect(page.getByText(/^Finds your skin, hair, eyes and build\. Your selfie and full-length photo go to /), 'who gets them is said before').toBeVisible();

    await button(page, Y.read).click();

    const known = page.getByLabel('What is known'); await expect(known.getByText('Green')).toBeVisible(); await expect(known.getByText('Average'), 'the tape measure knows the build better than a picture').toBeVisible(); expect((await dresser.state()).settings.look.build).toBe('athletic');
    const l = (await dresser.state()).settings.look; expect(l.src).toEqual({ skin: 'photo', hair: 'photo', eyes: 'photo', build: 'photo' }); for (const k of ['skin', 'hair', 'eyes'] as const) expect(far(l[k]!, FACE[k]), `${k}: ${l[k]} for ${FACE[k]}`).toBeLessThan(45);
    const d = page.getByRole('dialog');
    await button(page, Y.compare).click(); for (let n = 0; n < 14; n++) await d.locator('button:has(img)').first().click(); await d.getByRole('button', { name: W.save, exact: true }).click(); await expect(d).toHaveCount(0); expect(Object.keys((await dresser.state()).settings.look.tones ?? {}).length).toBeGreaterThan(8);
    await expect(page.getByText(/^Your selfie and full-length photo go to/), 'the service is named before the photo is sent').toBeVisible();
    await button(page, Y.get).click(); const a = await dresser.until(s => s.advice, 40_000); expect(a.sum).toMatch(/mid blue/); await expect(page.getByText(a.sum!)).toBeVisible(); expect(a.ideas.length).toBeGreaterThan(0); await expect(button(page, Y.update)).toBeEnabled();
    await page.getByRole('button', { name: 'Delete face photo' }).click(); await dresser.until(s => s.bodyPhotos.length === 1);
  });
  test('pictures of looks I like become words and likes, and can be deleted', async ({ page, dresser }) => {
    await open(page, 'you-style');
    const looks = page.getByRole('region', { name: 'Looks you like' });
    await expect(looks.getByText(/reads them once/), 'who reads them is said before').toBeVisible();

    await looks.locator('input[type=file]').setInputFiles([await file('one', garment('#585b3b')), await file('two', garment('#54382a'))]);

    await expect(looks.getByText(/Loose shapes in heavy cotton/)).toBeVisible();
    await expect(looks.getByText('From 2 pictures')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove overshirts' })).toBeVisible();
    await looks.getByRole('button', { name: W.colours.del }).click();
    await expect(page.getByRole('button', { name: 'Remove overshirts' })).toHaveCount(0);
    expect((await dresser.state()).settings.look.liked).toBeUndefined();
  });
});
