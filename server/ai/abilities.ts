// What this deployment can do with AI. Screens show only what is there, and never hear which service does it.
import { isIP } from 'node:net';
import type { FlatLay, State, TryOn } from '../../shared/types.ts';
import { isPublic } from '../core/network-address.ts';
import { hasReadingVoice } from '../modules/assistant/reading-voice/model.ts';
import { hasAI, hasSearch } from './language.ts';
import { type Chosen, choices } from './models.ts';
import { hasPictures, productModel, tryOnModel } from './picture-models.ts';
import { env, own, SERVICES, type Service, voice, wanted } from './services.ts';

export const abilities = (): State['can'] => ({
  read: hasAI(),
  search: hasSearch(),
  pictures: hasPictures(),
  tryon: hasPictures(),
  hear: !!voice().model,
  speak: hasReadingVoice(),
});

/** The one place that names a service: the question before a photo of a person is sent there. */
export function where(): { read?: string; tryon?: string } {
  const readers = new Set(choices().map(({ from }) => serviceName(from)));
  return {
    // each of them may get the photo: the second one when the first turns this server down
    ...(readers.size && { read: [...readers].join(' or ') }),
    ...(hasPictures() && { tryon: SERVICES.openrouter.name }),
  };
}
function serviceName(service: Service) {
  if (service !== 'other') {
    return SERVICES[service].name;
  }
  const { url } = own()!;
  return atHome(url) ? 'a server of its own' : new URL(url).host;
}

/** On this machine or in the home network. */
const atHome = (url: string) => {
  const host = new URL(url).hostname.replace(/^\[|\]$/g, '');
  return isIP(host)
    ? !isPublic(host)
    : !host.includes('.') || /\.(localhost|local|internal|lan|home|arpa)$/i.test(host);
};

/** Said once at the start: what is used, and why something stays off. */
export function report(log: { info: Function; warn: Function }) {
  const { bad, hint } = wanted();
  if (bad || hint) {
    log.warn(bad ? `${bad} That part stays off.` : hint);
  }
  const pictures = env('IMAGE_PROVIDER')?.toLowerCase();
  if (pictures && pictures !== 'openrouter') {
    log.warn(
      `IMAGE_PROVIDER is ${pictures}. Pictures come from openrouter only, so they stay off.`,
    );
  }
  const speech = voice();
  if (speech.bad) {
    log.warn(`${speech.bad} That part stays off.`);
  }
  log.info(
    {
      voice: speech.model ? `${speech.from}:${speech.model}` : 'off',
      text: inOrder(choices()),
      search: inOrder(choices({ web: true }, 'search').filter(({ can }) => can.web)),
      flatlay: hasPictures() ? productModel().id : 'off',
      tryon: hasPictures() ? tryOnModel().id : 'off',
    },
    'AI services',
  );
}

const inOrder = (models: Chosen[]) =>
  models.map(({ from, model }) => `${from}:${model}`).join(', then ') || 'off';

/* Pictures as screens get them: without the service that made them and what it was asked. */
export const plainFlat = ({ calls: _calls, ...flatLay }: FlatLay): FlatLay => ({
  ...flatLay,
  candidates: flatLay.candidates.map(({ model: _model, ...candidate }) => candidate),
});
export const plainTry = ({ calls: _calls, model: _model, ...tryOn }: TryOn): TryOn => tryOn;
