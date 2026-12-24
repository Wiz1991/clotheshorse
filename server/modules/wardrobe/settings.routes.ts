// Changing the settings of a person.
import { convert } from '../../../shared/logic.ts';
import type { Rates, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import type { Store } from '../../core/store.ts';
import { refreshRates } from '../planning/rates.ts';
import { withoutEmpty } from './input.ts';
import { type SettingsPatch, settingsPatch } from './settings-fields.ts';

export function addSettingsRoutes(dresser: Dresser) {
  const { app, store } = dresser;

  app.patch('/api/settings', async request => {
    const patch = settingsPatch.parse(request.body);
    const { currency: oldCurrency, budget: oldBudget } = store.settings();
    const { currency } = patch;
    const isNewCurrency = currency !== undefined && currency !== oldCurrency;
    if (isNewCurrency && oldBudget !== undefined && patch.budget === undefined) {
      patch.budget = await budgetIn(dresser, currency, oldBudget, oldCurrency);
    }
    return store.change(() => {
      if (isNewCurrency) {
        nameCurrencyOfPrices(store, oldCurrency);
      }
      store.setSettings(settingsFrom(patch, store.settings()));
      app.server.emit('dresser:settings', patch);
    }, 'Saved');
  });
}

/** The limit for finds means the same money in the new currency; without a rate there is none rather than a wrong one. */
async function budgetIn(dresser: Dresser, currency: string, amount: number, from: string) {
  await refreshRates(dresser).catch(() => {});
  const converted = convert(amount, from, currency, dresser.store.kv<Rates>('rates'));
  return converted === null ? null : Math.max(1, Math.round(converted));
}

/** A price without a name for its money was in the old currency. */
function nameCurrencyOfPrices(store: Store, currency: string) {
  for (const item of store.all('item')) {
    if (item.price !== undefined && !item.currency) {
      store.put('item', { ...item, currency });
    }
  }
}

/** Null takes a setting away. What is said about the looks is added to what is known. */
function settingsFrom(patch: SettingsPatch, { look }: Settings): Partial<Settings> {
  const next = {
    ...patch,
    ...(patch.look && { look: withoutEmpty({ ...look, ...patch.look }) }),
  };
  return Object.fromEntries(
    Object.entries(next).map(([name, value]) => [name, value === null ? undefined : value]),
  );
}
