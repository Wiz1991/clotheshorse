// Models and tools: which ones turned them down.
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { NOT_HERE, refusal } from './failures.ts';
import { type Chosen, idOf } from './models.ts';

/** Models that turned down tools. */
const refusesTools = new Set<string>();

/** Refuses a model that is known to lack tools. */
export function needTools(r: Dresser, model: Chosen) {
  // OpenRouter's list says with the same word whether a model can search and whether it takes tools
  const isKnownToLackTools = model.from === 'openrouter' && !model.can.web;
  if (refusesTools.has(idOf(model)) || isKnownToLackTools) {
    throw noTools(r, model);
  }
}
/** When the service refused because of the tools: remembers it, and gives what to throw. */
export function toolsRefused(r: Dresser, error: unknown, model: Chosen): Fail | null {
  if (!isToolsRefused(error, model)) {
    return null;
  }
  refusesTools.add(idOf(model));
  return noTools(r, model);
}
/** Said for the inside of the app: this model has no tools, so the rules have to do. */
const noTools = (r: Dresser, model: Chosen) => {
  r.log.warn({ from: model.from, model: model.model }, 'this model cannot use tools');
  return new Fail(409, 'ai_cannot', NOT_HERE);
};
function isToolsRefused(error: unknown, { from }: Chosen) {
  const refused = refusal(error);
  return (
    !!refused &&
    [400, 404, 422, 501].includes(refused.status) &&
    /\btools?\b|function.?call/i.test(refused.text) &&
    (from === 'other' || from === 'openrouter')
  );
}
