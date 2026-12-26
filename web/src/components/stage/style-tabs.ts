// The row of what can be worn today: home, the plans of today, the styles.
import { HOUR, OCC, OCCASIONS, wday } from '../../../../shared/logic.ts';
import type { Occasion, Outing, Plan, State } from '../../../../shared/types.ts';
import { findTripDay } from '../../features/planning/current-trip.ts';
import { askAgain } from '../../features/today/suggestion-session.ts';
import type { CurrentSuggestion } from '../../features/today/use-suggestion.ts';
import { time as formatTime } from '../../lib/words.ts';

/** What the row needs to know of the suggestion. */
type Suggestion = Pick<CurrentSuggestion, 'session' | 'coming' | 'planned' | 'tripDay'>;

export interface StyleTab {
  key: string;
  label: string;
  note?: string;
  occ?: Occasion;
  planId?: string;
}

const HOME: StyleTab = { key: 'home', label: 'Home' };
const MOST_PLANS = 2;
/** A plan stays in the row for a while after its time. */
const PLAN_STAYS = 2 * HOUR;

const toPlanKey = (planId: string) => `plan:${planId}`;

/** What is on now, as a tab: at home unless somebody went out. Empty on a trip, before something was put on there. */
export function findCurrentKey(state: State, outing?: Outing) {
  if (!outing) {
    return findTripDay(state) ? '' : HOME.key;
  }
  const { planId } = outing;
  const hasPlan = planId && state.plans.some(plan => plan.id === planId);
  return hasPlan ? toPlanKey(planId) : outing.occ;
}

/** The plan somebody is out for, then those of today that have not been worn yet. */
function listPlans(state: State, suggestion: Suggestion, outing?: Outing): Plan[] {
  const worn = new Set(state.day.map(({ planId }) => planId));
  const isDue = (plan: Plan) =>
    wday(plan.at) === wday(state.now) && plan.at > state.now - PLAN_STAYS && !worn.has(plan.id);
  const due = suggestion.coming.map(({ plan }) => plan).filter(isDue);
  const current = outing?.planId ? state.plans.filter(({ id }) => id === outing.planId) : [];
  return [...current, ...due].slice(0, MOST_PLANS);
}

export function listStyleTabs(state: State, suggestion: Suggestion, outing?: Outing): StyleTab[] {
  const plans = listPlans(state, suggestion, outing).map(plan => ({
    key: toPlanKey(plan.id),
    label: plan.title,
    note: formatTime(plan.at),
    planId: plan.id,
  }));
  const styles = OCCASIONS.map(occ => ({ key: occ, label: OCC[occ].label, occ }));
  return [HOME, ...plans, ...styles];
}

function findChosenKey(state: State, suggestion: Suggestion, outing?: Outing) {
  const { session, planned, tripDay } = suggestion;
  if (session.home) {
    return HOME.key;
  }
  if (session.occ) {
    return session.occ;
  }
  if (session.planId) {
    return toPlanKey(session.planId);
  }
  if (!outing && tripDay) {
    return planned ? toPlanKey(planned.plan.id) : tripDay.occ;
  }
  return findCurrentKey(state, outing);
}

export function findChosenTab(
  state: State,
  suggestion: Suggestion,
  tabs: StyleTab[],
  outing?: Outing,
): StyleTab {
  const key = findChosenKey(state, suggestion, outing);
  return tabs.find(tab => tab.key === key) ?? tabs[0];
}

function describeTab({ occ, planId }: StyleTab) {
  if (occ) {
    return { occ };
  }
  return planId ? { planId } : { home: true };
}

/** Looks at what belongs to a tab. The one that is on now needs no choice. */
export function showTab(state: State, tab: StyleTab, outing?: Outing) {
  const choice = tab.key === findCurrentKey(state, outing) ? {} : describeTab(tab);
  askAgain({ occ: null, planId: null, home: false, ...choice });
}
