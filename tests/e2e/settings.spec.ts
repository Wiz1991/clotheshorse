import { fakes, inside, RATES } from './dresser.ts';
import { button, choose, choosePlace, expect, open, openPlan, sure, test, W } from './test.ts';

const at = W.setup;
test('say who and where you are, and the weather follows', async ({ page, dresser }) => {
  await open(page, 'you-general'); const name = page.getByRole('textbox', { name: at.name, exact: true }); await name.fill('Sam'); await name.press('Tab'); await dresser.until(s => s.settings.name === 'Sam');
  await open(page, 'you-connections'); await button(page, at.town).click(); const d = page.getByRole('dialog'); await choosePlace(d, 'Lisbon', /portugal/i); await expect(d).toBeHidden();
  await dresser.until(s => /lisbon/i.test(s.settings.place?.name ?? '')); const f = await dresser.until(s => s.forecast, 20_000); expect(f.hours.length).toBeGreaterThan(24);
  await open(page, 'today'); await expect(page.getByRole('button', { name: /^Weather in/ })).toContainText(/\d+°/);
});

test('prices are shown in the currency that is chosen, with what was paid beside it', async ({ page, dresser }) => {
  const it = (await dresser.state()).items.find(i => i.id === 's7')!, price = page.locator('main#view dt').filter({ hasText: /^Price$/ }).locator('xpath=following-sibling::dd[1]'), details = () => open(page, 'item-s7'), pick = async (name: string, code: string) => { await open(page, 'you-general'); await choose(page, W.currency, name); await dresser.until(s => s.settings.currency === code); await details(); }; expect([it.price, it.currency]).toEqual([39.9, 'GBP']);
  await details(); await expect(price).toContainText('£39.90'); await expect(price).not.toContainText('paid');
  await pick('Euro', 'EUR'); await expect(price).toContainText(`€${(39.9 / RATES.GBP).toFixed(2)}`); await expect(price).toContainText('£39.90 paid'); await expect(page.locator('main#view dt').filter({ hasText: /^Per wear$/ }).locator('xpath=following-sibling::dd[1]')).toContainText(/€\d+\.\d\d/);
  await pick('US Dollar', 'USD'); await expect(price).toContainText(`US$${(39.9 / RATES.GBP * RATES.USD).toFixed(2)}`);
  // what was paid is not touched, and going back shows it as before
  expect((await dresser.state()).items.find(i => i.id === 's7')).toMatchObject({ price: 39.9, currency: 'GBP' }); await pick('British Pound', 'GBP'); await expect(price).toContainText('£39.90'); await expect(price).not.toContainText('paid');
});

test('connect a calendar and its plans get outfits', async ({ page, dresser }) => {
  // from a link that was saved before; Google's own calendar is tested in tests/integration/session/google.test.ts
  await dresser.call('PATCH', '/api/settings', { calendars: [inside(fakes().urls.calendar) + '/private.ics'] });
  const plan = await dresser.until(s => s.plans.find(p => /kiln/i.test(p.title)), 25_000); expect(plan).toMatchObject({ source: 'calendar', occ: 'smartcasual' }); await open(page, 'you-connections'); await expect(page.locator('main#view'), 'the private address is not shown').not.toContainText('private.ics');
  const s = await dresser.state(); expect(s.plans.some(p => /cancelled/i.test(p.title))).toBe(false); expect(s.plans.some(p => p.title === 'Client meeting' && p.occ === 'smartcasual')).toBe(true);
  await openPlan(page, plan.id); await expect(page.getByText('Dinner at Kiln').first()).toBeVisible();
  // hiding one keeps it hidden after the next sync
  await dresser.call('DELETE', '/api/plans/' + plan.id); await dresser.call('POST', '/api/calendar/sync'); await expect(page.getByRole('button', { name: /^Dinner at Kiln/ })).toHaveCount(0);
});

test('remove the sample and keep my own things', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/items', { type: 'knit', name: 'My own jumper', hex: '#445566' }); await open(page, 'you-data'); await button(page, at.sampleOut).click(); await sure(page, /remove/i);
  const s = await dresser.until(s => s.items.length === 1 ? s : null); expect(s.items[0].name).toBe('My own jumper'); await open(page, 'wardrobe'); await expect(page.getByText('My own jumper').first()).toBeVisible();
});

test.describe('with keys', () => {
  test.use({ keys: true });
  test('nothing about AI is in Settings, although the server has it', async ({ page, dresser }) => {
    const v = page.locator('main#view'); for (const section of ['general', 'connections', 'alerts', 'data', 'account']) { await open(page, 'you-' + section); await expect(v.locator('h3').or(page.locator('main#view section')).first()).toBeVisible(); await expect(v).not.toContainText(/Claude|OpenAI|Gemini|\bkey\b|\$|cents/i); } expect((await dresser.state()).can).toMatchObject({ read: true, pictures: true }); expect(JSON.stringify([await dresser.call('GET', '/api/secrets'), await dresser.state()])).not.toMatch(/anthropic|openai|gemini/i);
  });
});

test('only what belongs to the person is here, and nothing leads to another page', async ({ page }) => {
  const v = page.locator('main#view'); for (const name of ['General', 'Alerts', 'Tablet', 'Data', 'Account', 'Connections']) { await open(page, 'you-' + name.toLowerCase()); await expect(page.getByRole('heading', { name, exact: true })).toBeVisible(); await expect(v).not.toContainText(/washing|measure|first steps|people|storage/i); }
  // without Google on the server both say so instead of leading nowhere
  for (const n of [W.mail.gmail, W.mail.calendar]) await expect(button(page, n)).toBeDisabled(); await expect(v.getByText('Not set up on this server')).toHaveCount(2);
});
