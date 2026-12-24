// What this deployment can do with AI. Screens show only what is there, and never hear which service does it.

import type { FlatLay, State, TryOn } from '../../shared/types.ts';
import { hasAI, hasSearch } from './language.ts';
import { atHome, chosen, own, PROVIDERS, type ProviderId, voice, wanted } from './models.ts';
import { choose, hasPictures, hasTryOn } from './picture-models.ts';

export const abilities = (): State['can'] => ({
  read: hasAI(),
  search: hasSearch(),
  pictures: hasPictures(),
  tryon: hasTryOn(),
  hear: !!voice().model,
});
/** The one place that names a service: the question before a photo of a person is sent there. */
export function where(): { read?: string; tryon?: string } {
  const name = (p: ProviderId, kind: 'AI' | 'IMAGE') => {
    if (p !== 'other') {
      return PROVIDERS[p].name;
    }
    const u = own(kind)!.url;
    return atHome(u) ? 'a server of its own' : new URL(u).host;
  };
  const text = chosen();
  const pics = [
    ...new Set([choose('one'), choose('outfit')].flatMap(m => (m ? [name(m.from, 'IMAGE')] : []))),
  ];
  return {
    ...(text && { read: name(text.from, 'AI') }),
    ...(pics.length && { tryon: pics.join(' or ') }),
  };
}
/** Said once at the start: what is used, and why something stays off. */
export function report(log: { info: Function; warn: Function }) {
  for (const w of [wanted('AI'), wanted('IMAGE')]) {
    if (w.bad || w.hint) {
      log.warn(w.bad ? `${w.bad} That part stays off.` : w.hint);
    }
  }
  const ear = voice();
  if (ear.bad) {
    log.warn(`${ear.bad} That part stays off.`);
  }
  const text = chosen();
  const of = (u: 'flat' | 'one' | 'outfit') => choose(u)?.id ?? 'off';
  log.info(
    {
      voice: ear.model ? `${ear.from}:${ear.model}` : 'off',
      text: text ? `${text.from}:${text.model}` : 'off',
      flatlay: of('flat'),
      tryon: of('one'),
      outfit: of('outfit'),
    },
    'AI services',
  );
}
/** Pictures as screens get them: without the service that made them, what it was asked and what it cost. */
export const plainFlat = ({ calls: _c, cost: _u, ...f }: FlatLay): FlatLay => ({
    ...f,
    candidates: f.candidates.map(({ model: _m, ...c }) => c),
  }),
  plainTry = ({ calls: _c, cost: _u, model: _m, ...t }: TryOn): TryOn => t;
