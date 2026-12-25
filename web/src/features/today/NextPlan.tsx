import { cap, type Planned, pieces } from '../../../../shared/logic.ts';
import type { Item, Trip } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { n as count, date, time } from '../../lib/words.ts';
import { NextLinkName, NextRow } from './NextRow.tsx';

interface NextPlanProps {
  coming: Planned[];
  /** The plan whose outfit is on the screen already. */
  shownId?: string;
}

/** The next plan or trip, whichever comes first. Not the one that is shown above, nor one that somebody is dressed for. */
export function NextPlan({ coming, shownId }: NextPlanProps) {
  const { s: state } = useApp();
  const isSeen = (id: string) => id === shownId || state.day.some(({ planId }) => planId === id);
  const [plan, planAfter] = coming
    .filter(({ plan: { id, at } }) => at > state.now && !isSeen(id))
    .sort((one, other) => one.plan.at - other.plan.at);
  const [trip] = state.trips
    .filter(({ state: stage, from }) => (stage ?? 'planned') === 'planned' && from > state.now)
    .sort((one, other) => one.from - other.from);
  if (plan && (!trip || plan.plan.at <= trip.from)) {
    return (
      <NextEvent
        href={`#plan-${encodeURIComponent(plan.plan.id)}`}
        name={cap(plan.plan.title)}
        when={describePlanTime(plan, planAfter)}
        items={plan.pick ? pieces(plan.pick.o) : []}
      />
    );
  }
  return trip ? (
    <NextEvent
      href={`#trip-${trip.id}`}
      name={trip.place}
      when={describeTripTime(trip)}
      items={[]}
    />
  ) : null;
}

/** "Today 19:00, then Drinks 21:00". */
function describePlanTime({ plan }: Planned, planAfter?: Planned) {
  const when = `${date(plan.at)} ${time(plan.at)}`;
  const isSameDay = planAfter && date(planAfter.plan.at) === date(plan.at);
  return isSameDay ? `${when}, then ${cap(planAfter.plan.title)} ${time(planAfter.plan.at)}` : when;
}

const describeTripTime = (trip: Trip) => `${date(trip.from)}, ${count(trip.days, 'day')}`;

interface NextEventProps {
  href: string;
  name: string;
  when: string;
  items: Item[];
}

function NextEvent({ href, name, when, items }: NextEventProps) {
  const words = (
    <>
      <NextLinkName className="[overflow-wrap:anywhere]">{name}</NextLinkName>
      <span className="text-muted-foreground">{when}</span>
    </>
  );
  return (
    <li>
      <a href={href} className="group block py-4 no-underline">
        <NextRow words={words} items={items} />
      </a>
    </li>
  );
}
