// Prices in the chosen currency, with the rates of the bank.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { forgetRates, readRates } from '../../../server/modules/planning/rates.ts';
import { convert } from '../../../shared/logic.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { startHttpServer } from '../../fixtures/http-server.ts';
import { pause, until } from '../../fixtures/wait.ts';

const RATES_XML = `<Cube time='2026-12-22'><Cube currency='USD' rate='1.0690'/><Cube currency='JPY' rate='172.84'/><Cube currency='GBP' rate='0.83609'/><Cube currency='SEK' rate='11.2555'/><Cube currency='CHF' rate='0.9247'/><Cube currency='XXX' rate='0'/></Cube>`;

describe('the rates of the bank', () => {
  const rates = { at: 1, of: readRates(RATES_XML) };

  it('are read without a currency that has none', () => {
    expect(rates.of).toEqual({ USD: 1.069, JPY: 172.84, GBP: 0.83609, SEK: 11.2555, CHF: 0.9247 });
  });

  it('convert from the euro, to the euro and between two others', () => {
    expect(convert(39.9, 'EUR', 'GBP', rates)).toBe(33.36);
    expect(convert(33.36, 'GBP', 'EUR', rates)).toBe(39.9);
    expect(convert(10, 'USD', 'JPY', rates)).toBe(1617);
  });

  it('are not needed for the same currency', () => {
    expect(convert(5, 'GBP', 'GBP')).toBe(5);
  });

  it('give no price for an unknown currency, or when there are none', () => {
    expect(convert(5, 'GBP', 'AED', rates)).toBeNull();
    expect(convert(5, 'EUR', 'GBP')).toBeNull();
  });
});

describe('prices in the wardrobe', () => {
  let dresser: TestDresser;
  let bank: { url: string; close: () => Promise<void>; requests: number; isDown: boolean };
  /** Longer than Dresser waits after a change before it looks whether rates are needed. */
  const AFTER_A_CHANGE = 900;

  beforeEach(async () => {
    forgetRates();
    const server = await startHttpServer((_request, response) => {
      bank.requests++;
      response.writeHead(bank.isDown ? 503 : 200);
      response.end(RATES_XML);
    });
    bank = { ...server, requests: 0, isDown: false };
    withEnv({ RATES_URL: bank.url });
    dresser = await startDresser({ modules: ['planner'] });
  });
  afterEach(async () => {
    await dresser.close();
    await bank.close();
  });
  const addTee = async (name: string, price: number, currency?: string) =>
    (await dresser.post('/api/items', { type: 'tee', name, price, currency })).body.data;
  const ratesArrive = () => until(async () => (await dresser.state()).rates);

  it('do not ask the bank while all are in the own currency', async () => {
    await addTee('Here', 10, 'GBP');
    await pause(AFTER_A_CHANGE);

    expect(bank.requests).toBe(0);
    expect((await dresser.state()).rates).toBeUndefined();
  });

  it('bring the rates when one is in another currency, and stay as they were paid', async () => {
    await addTee('There', 39.9, 'EUR');
    await ratesArrive();

    const { rates, items } = await dresser.state();
    expect(rates!.of.GBP).toBe(0.83609);
    expect(items.find(item => item.name === 'There')).toMatchObject({
      price: 39.9,
      currency: 'EUR',
    });
  });

  it('ask the bank once, also after the own currency was changed', async () => {
    await addTee('There', 39.9, 'EUR');
    await ratesArrive();

    await dresser.patch('/api/settings', { currency: 'USD' });
    await pause(AFTER_A_CHANGE);

    expect(bank.requests).toBe(1);
  });

  it('stay without rates when the bank does not answer, and everything goes on', async () => {
    bank.isDown = true;

    await addTee('There', 39.9, 'EUR');
    await until(() => bank.requests > 0);

    const { rates, items } = await dresser.state();
    expect(rates).toBeUndefined();
    expect(items).toHaveLength(1);
  });

  it('are given the old currency when somebody changes theirs, and the budget is converted', async () => {
    await dresser.patch('/api/settings', { budget: 100 });
    const tee = await addTee('Old', 39.9);

    await dresser.patch('/api/settings', { currency: 'JPY' });

    expect((await dresser.state()).settings).toMatchObject({ currency: 'JPY', budget: 20672 });
    expect((await dresser.item(tee.id)).currency).toBe('GBP');
  });

  it('lose the budget rather than keep a wrong one when there is no rate', async () => {
    await dresser.patch('/api/settings', { budget: 100 });
    await dresser.patch('/api/settings', { currency: 'JPY' });
    bank.isDown = true;
    forgetRates();

    await dresser.patch('/api/settings', { currency: 'AED' });

    const { settings } = await dresser.state();
    expect(settings.currency).toBe('AED');
    expect(settings.budget).toBeUndefined();
  });
});
