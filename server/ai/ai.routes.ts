// AI comes with the deployment. This says at the start what is set up, and forgets what earlier versions kept about it for each person.
import type { Dresser, Module } from '../core/context.ts';
import { me } from '../core/user.ts';
import { report, where } from './abilities.ts';
import { learnChosen } from './picture-models.ts';

/** What earlier versions kept, when each person had keys of their own. */
const OLD_VALUES = [
  'secret:anthropic',
  'secret:openai',
  'secret:gemini',
  'secret:openrouter',
  'secret:fal',
  'secret:fashn',
  'secret:other',
  'ai:health',
];
const OLD_INTEGRATIONS = ['claude', 'ai', 'images'];

export const ai: Module = r => {
  report(r.log);
  learnChosen().catch(() => {});
  r.people.forAll(() => forgetOldSettings(r));
  const services = JSON.stringify(where());
  r.people.forAll(() => askAgainWhenMoved(r, services));
  r.app.get('/api/ai/where', async () => ({ data: where() }));
};

function forgetOldSettings({ store }: Dresser) {
  const settings = store.kv<Record<string, unknown>>('settings') ?? {};
  const values = OLD_VALUES.filter(key => store.kv(key));
  const integrations = OLD_INTEGRATIONS.filter(id => store.get('integration', id));
  const hasOldFields = 'models' in settings || 'prices' in settings;
  if (!values.length && !integrations.length && !hasOldFields) {
    return;
  }
  store.change(() => {
    for (const key of values) {
      store.setKv(key, null);
    }
    for (const id of integrations) {
      store.del('integration', id);
    }
    const { models: _models, prices: _prices, ...rest } = settings;
    store.setKv('settings', rest);
  });
}

/** Somebody agreed to their photos going to one service. When this server uses another one now, they are asked again. */
function askAgainWhenMoved({ store, log }: Dresser, services: string) {
  const before = store.kv<string>('ai:where');
  if (before === services) {
    return;
  }
  store.change(() => {
    if (before && store.settings().adultConfirmed) {
      store.setSettings({ adultConfirmed: false });
      log.info({ user: me() }, 'asked again before photos go to another service');
    }
    store.setKv('ai:where', services);
  });
}
