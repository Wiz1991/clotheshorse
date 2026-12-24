// A shim: all of this moved to features/today, features/laundry and features/planning, with words for names. New code imports it from there.
import type { Planned } from '../../../shared/logic.ts';
import type { Slot, State } from '../../../shared/types.ts';
import { explainNothing } from '../features/today/nothing-to-wear.ts';
import {
  type Suggestion as NewSuggestion,
  suggest as suggestNew,
} from '../features/today/suggestion.ts';
import type { Session } from '../features/today/suggestion-session.ts';
import {
  type CurrentSuggestion,
  showAnotherOutfit,
  swapPiece,
  useSuggestion as useNewSuggestion,
} from '../features/today/use-suggestion.ts';

export { look, wday } from '../../../shared/logic.ts';
export {
  type Due,
  findDeadlines as dues,
  findLoadMates as mates,
  type Load,
  listRuns as runsOf,
  listWashJobs as washJobs,
  listWornPile as pileOf,
  type Run,
  sortIntoLoads as loadsOf,
  startLoad,
  type WashJob,
} from '../features/laundry/loads.ts';
export { findCurrentTrip as awayNow } from '../features/planning/current-trip.ts';
export { findHomeOutfit as atHome } from '../features/today/home-outfit.ts';
export {
  findKeptForPlans as keptBack,
  findUsualOccasion as usualOcc,
} from '../features/today/suggestion.ts';
export {
  askAgain as restart,
  type Session,
  showWhatIsOn as done,
  startSession as fresh,
} from '../features/today/suggestion-session.ts';
export { passOver } from '../features/today/use-suggestion.ts';

// These have the old, short names of the properties too.
const withOldNames = (suggestion: NewSuggestion) => ({
  o: suggestion.outfit,
  ctx: suggestion.context,
  known: suggestion.isWeatherKnown,
  items: suggestion.items,
  ready: suggestion.ready,
  a: suggestion.answer,
  kept: suggestion.kept,
  planned: suggestion.planned,
  today: suggestion.plansToday,
  trip: suggestion.trip,
  locks: suggestion.locked,
  needs: suggestion.needs,
});
export type Suggestion = ReturnType<typeof withOldNames>;
type Current = Suggestion & { c: Session };

export const suggest = (s: State, up: Planned[], c: Session) => withOldNames(suggestNew(s, up, c));
/** `Stage.tsx` still asks for the old names. */
export const toOldSuggestion = (suggestion: CurrentSuggestion) => ({
  ...withOldNames(suggestion),
  c: suggestion.session,
  up: suggestion.coming,
});
export const useSuggestion = (s: State) => toOldSuggestion(useNewSuggestion(s));
export const another = (g: Current) =>
  showAnotherOutfit({ outfit: g.o, ready: g.ready, session: g.c });
export const swap = (g: Current, k: Slot, id: string | null) =>
  swapPiece({ outfit: g.o, context: g.ctx, session: g.c }, k, id);
export function whyNothing(
  s: State,
  g: Pick<Suggestion, 'items' | 'ctx' | 'a' | 'locks' | 'trip'>,
  say: (t: number) => string,
) {
  const { items, ctx: context, a: answer, locks: locked, trip } = g;
  const { toWash: start, ...rest } = explainNothing(
    s,
    { items, context, answer, locked, trip },
    say,
  );
  return { ...rest, start };
}
