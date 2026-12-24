// What this deployment can do with AI. Screens show only what is there, and never hear which service does it.
import type { FlatLay, State, TryOn } from '../../shared/types.ts';
import { hasAI, hasSearch } from './language.ts';
import { atHome, chosen, own, PROVIDERS, type ProviderId, voice, wanted } from './models.ts';
import { choose, hasPictures, hasTryOn, type Use } from './picture-models.ts';

export const abilities = (): State['can'] => ({
  read: hasAI(),
  search: hasSearch(),
  pictures: hasPictures(),
  tryon: hasTryOn(),
  hear: !!voice().model,
});

/** The one place that names a service: the question before a photo of a person is sent there. */
export function where(): { read?: string; tryon?: string } {
  const text = chosen();
  const tryOnModels = [choose('one'), choose('outfit')].filter(model => !!model);
  const tryOnServices = new Set(tryOnModels.map(model => serviceName(model.from, 'IMAGE')));
  return {
    ...(text && { read: serviceName(text.from, 'AI') }),
    ...(tryOnServices.size && { tryon: [...tryOnServices].join(' or ') }),
  };
}
function serviceName(provider: ProviderId, kind: 'AI' | 'IMAGE') {
  if (provider !== 'other') {
    return PROVIDERS[provider].name;
  }
  const { url } = own(kind)!;
  return atHome(url) ? 'a server of its own' : new URL(url).host;
}

/** Said once at the start: what is used, and why something stays off. */
export function report(log: { info: Function; warn: Function }) {
  for (const { bad, hint } of [wanted('AI'), wanted('IMAGE')]) {
    if (bad || hint) {
      log.warn(bad ? `${bad} That part stays off.` : hint);
    }
  }
  const speech = voice();
  if (speech.bad) {
    log.warn(`${speech.bad} That part stays off.`);
  }
  const text = chosen();
  const pictureModel = (use: Use) => choose(use)?.id ?? 'off';
  log.info(
    {
      voice: speech.model ? `${speech.from}:${speech.model}` : 'off',
      text: text ? `${text.from}:${text.model}` : 'off',
      flatlay: pictureModel('flat'),
      tryon: pictureModel('one'),
      outfit: pictureModel('outfit'),
    },
    'AI services',
  );
}

/* Pictures as screens get them: without the service that made them, what it was asked and what it cost. */
export const plainFlat = ({ calls: _calls, cost: _cost, ...flatLay }: FlatLay): FlatLay => ({
  ...flatLay,
  candidates: flatLay.candidates.map(({ model: _model, ...candidate }) => candidate),
});
export const plainTry = ({ calls: _calls, cost: _cost, model: _model, ...tryOn }: TryOn): TryOn =>
  tryOn;
