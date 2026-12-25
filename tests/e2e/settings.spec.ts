import type { Page } from '@playwright/test';
import { agreeIfAsked, button, chooseFromList, choosePlace, mainView } from './support/controls.ts';
import { fakeUrl, RATES } from './support/fakes.ts';
import { CLOTHES } from './support/sample.ts';
import { openItem, openPlan, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const SETTINGS = WORDS.settings;

test('say who and where you are, and the weather follows', async ({ page, dresser }) => {
  await test.step('who', async () => {
    await openScreen(page, 'you-general');
    const name = page.getByRole('textbox', { name: SETTINGS.name, exact: true });
    await name.fill('Sam');
    await name.press('Tab');
    await dresser.until(state => state.settings.name === 'Sam');
  });

  await test.step('where', async () => {
    await openScreen(page, 'you-connections');
    await button(page, SETTINGS.chooseTown).click();
    const sheet = page.getByRole('dialog');
    await choosePlace(sheet, 'Lisbon', /portugal/i);
    await expect(sheet).toBeHidden();
    await dresser.until(({ settings }) => /lisbon/i.test(settings.place?.name ?? ''));
  });

  await test.step('the weather follows', async () => {
    const forecast = await dresser.until(state => state.forecast, 20_000);
    expect(forecast.hours.length).toBeGreaterThan(24);
    await openScreen(page, 'today');
    await expect(button(page, /^Weather in/)).toContainText(/\d+°/);
  });
});

test('prices are shown in the currency that is chosen, with what was paid beside it', async ({
  page,
  dresser,
}) => {
  /** What stands beside a word in the details of the item. */
  const detail = (page: Page, name: RegExp) =>
    mainView(page)
      .locator('dt')
      .filter({ hasText: name })
      .locator('xpath=following-sibling::dd[1]');
  const price = detail(page, /^Price$/);
  const chooseCurrency = async (name: string, code: string) => {
    await openScreen(page, 'you-general');
    await chooseFromList(page, SETTINGS.currency, name);
    await dresser.until(state => state.settings.currency === code);
    await openItem(page, CLOTHES.navyJumper);
  };
  const PAID = 39.9;
  const inEuros = PAID / RATES.GBP;
  const item = await dresser.item(CLOTHES.navyJumper);
  expect([item.price, item.currency]).toEqual([PAID, 'GBP']);

  await test.step('in pounds, as it was paid', async () => {
    await openItem(page, CLOTHES.navyJumper);
    await expect(price).toContainText('£39.90');
    await expect(price).not.toContainText('paid');
  });

  await test.step('in euros', async () => {
    await chooseCurrency('Euro', 'EUR');
    await expect(price).toContainText(`€${inEuros.toFixed(2)}`);
    await expect(price).toContainText('£39.90 paid');
    await expect(detail(page, /^Per wear$/)).toContainText(/€\d+\.\d\d/);
  });

  await test.step('in dollars', async () => {
    await chooseCurrency('US Dollar', 'USD');
    await expect(price).toContainText(`US$${(inEuros * RATES.USD).toFixed(2)}`);
  });

  await test.step('what was paid is not touched, and going back shows it as before', async () => {
    const unchanged = { price: PAID, currency: 'GBP' };
    expect(await dresser.item(CLOTHES.navyJumper)).toMatchObject(unchanged);
    await chooseCurrency('British Pound', 'GBP');
    await expect(price).toContainText('£39.90');
    await expect(price).not.toContainText('paid');
  });
});

test('connect a calendar and its plans get outfits', async ({ page, dresser }) => {
  // from a link that was saved before; Google's own calendar is tested in tests/integration/session/google.test.ts
  await dresser.call('PATCH', '/api/settings', {
    calendars: [`${fakeUrl('calendar')}/private.ics`],
  });
  const dinner = await dresser.until(
    ({ plans }) => plans.find(({ title }) => /kiln/i.test(title)),
    25_000,
  );

  await test.step('its events become plans', async () => {
    expect(dinner).toMatchObject({ source: 'calendar', occ: 'smartcasual' });
    const { plans } = await dresser.state();
    expect(plans.some(({ title }) => /cancelled/i.test(title))).toBe(false);
    const meeting = plans.some(
      ({ title, occ }) => title === 'Client meeting' && occ === 'smartcasual',
    );
    expect(meeting).toBe(true);
  });

  await test.step('the private address is not shown', async () => {
    await openScreen(page, 'you-connections');
    const view = mainView(page);
    await expect(view, 'the private address is not shown').not.toContainText('private.ics');
  });

  await test.step('they are in the week', async () => {
    await openPlan(page, dinner.id);
    await expect(page.getByText('Dinner at Kiln').first()).toBeVisible();
  });

  await test.step('hiding one keeps it hidden after the next sync', async () => {
    await dresser.call('DELETE', `/api/plans/${dinner.id}`);
    await dresser.call('POST', '/api/calendar/sync');
    await expect(button(page, /^Dinner at Kiln/)).toHaveCount(0);
  });
});

test('remove the sample and keep my own things', async ({ page, dresser }) => {
  const OWN_JUMPER = { type: 'knit', name: 'My own jumper', hex: '#445566' };
  await dresser.call('POST', '/api/items', OWN_JUMPER);
  await openScreen(page, 'you-data');

  await button(page, SETTINGS.removeSample).click();
  await agreeIfAsked(page, /remove/i);

  const { items } = await dresser.untilState(state => state.items.length === 1);
  expect(items[0].name).toBe(OWN_JUMPER.name);
  await openScreen(page, 'wardrobe');
  await expect(page.getByText(OWN_JUMPER.name).first()).toBeVisible();
});

test.describe('with keys', () => {
  test.use({ keys: true });

  test('nothing about AI is in Settings, although the server has it', async ({ page, dresser }) => {
    const view = mainView(page);
    for (const section of ['general', 'connections', 'alerts', 'data', 'account']) {
      await openScreen(page, `you-${section}`);
      await expect(view.locator('h3').or(view.locator('section')).first()).toBeVisible();
      await expect(view).not.toContainText(/Claude|OpenAI|Gemini|\bkey\b|\$|cents/i);
    }

    const state = await dresser.state();
    expect(state.can).toMatchObject({ read: true, pictures: true });
    const secrets = await dresser.call('GET', '/api/secrets');
    expect(JSON.stringify([secrets, state])).not.toMatch(/anthropic|openai|gemini/i);
  });
});

test('only what belongs to the person is here, and nothing leads to another page', async ({
  page,
}) => {
  const view = mainView(page);
  // Connections is the last one, for what follows
  for (const name of ['General', 'Alerts', 'Tablet', 'Data', 'Account', 'Connections']) {
    await openScreen(page, `you-${name.toLowerCase()}`);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(view).not.toContainText(/washing|measure|first steps|people|storage/i);
  }

  // without Google on the server both say so instead of leading nowhere
  await expect(button(page, SETTINGS.connectGmail)).toBeDisabled();
  await expect(button(page, SETTINGS.connectCalendar)).toBeDisabled();
  await expect(view.getByText('Not set up on this server')).toHaveCount(2);
});
