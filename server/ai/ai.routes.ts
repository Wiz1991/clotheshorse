// AI comes with the deployment. This says at the start what is set up, and forgets what earlier versions kept about it for each person.
import type { Module } from '../core/context.ts';
import { me } from '../core/user.ts';
import { report, where } from './abilities.ts';
import { learnChosen } from './picture-models.ts';

const KEYS = ['anthropic', 'openai', 'gemini', 'openrouter', 'fal', 'fashn', 'other']
  .map(k => 'secret:' + k)
  .concat('ai:health');
const MARKS = ['claude', 'ai', 'images'];
export const ai: Module = r => {
  const { app, store } = r;
  report(r.log);
  learnChosen().catch(() => {});
  r.people.forAll(() => {
    const s = store.kv<Record<string, unknown>>('settings') ?? {};
    const old = KEYS.filter(k => store.kv(k));
    const marks = MARKS.filter(i => store.get('integration', i));
    if (!old.length && !marks.length && !('models' in s) && !('prices' in s)) {
      return;
    }
    store.change(() => {
      for (const k of old) {
        store.setKv(k, null);
      }
      for (const i of marks) {
        store.del('integration', i);
      }
      const { models: _m, prices: _p, ...rest } = s;
      store.setKv('settings', rest);
    });
  });
  // somebody agreed to their photos going to one service. When this server uses another one now, they are asked again
  const to = JSON.stringify(where());
  r.people.forAll(() => {
    const was = store.kv<string>('ai:where');
    if (was === to) {
      return;
    }
    store.change(() => {
      if (was && store.settings().adultConfirmed) {
        store.setSettings({ adultConfirmed: false });
        r.log.info({ user: me() }, 'asked again before photos go to another service');
      }
      store.setKv('ai:where', to);
    });
  });
  app.get('/api/ai/where', async () => ({ data: where() }));
};
