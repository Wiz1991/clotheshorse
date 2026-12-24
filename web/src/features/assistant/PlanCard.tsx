import { useMemo } from 'react';
import { DAY, pieces, shortName, upcoming, weatherAt } from '../../../../shared/logic.ts';
import { useApp } from '../../lib/store.tsx';
import { date, time } from '../../lib/words.ts';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { describeWashBy, formatWeather } from '../planning/plan-words.ts';
import { CardLink, LabelledNote, NoOutfit } from './CardParts.tsx';

/** How far ahead outfits are looked for at least. */
const LEAST_DAYS = 14;

/** An event with its outfit. */
export function PlanCard({ id }: { id: string }) {
  const { s: state } = useApp();
  const plan = state.plans.find(other => other.id === id && !other.hidden);
  const planned = useMemo(() => {
    if (!plan) {
      return undefined;
    }
    const daysAhead = Math.ceil((plan.at - state.now) / DAY) + 1;
    const coming = upcoming(state, Math.max(LEAST_DAYS, daysAhead));
    return coming.find(other => other.plan.id === id);
  }, [state, plan]);
  if (!plan) {
    return null;
  }
  const weather = weatherAt(state, Math.max(plan.at, state.now), plan);
  const items = planned?.pick ? pieces(planned.pick.o) : [];
  const facts = [
    `${date(plan.at)}, ${time(plan.at)}`,
    weather.known && formatWeather(weather),
    plan.place,
  ];
  const needsWash = !planned?.answer.ready.length || !!plan.ids?.length;
  const wash = needsWash ? planned?.answer.wash : null;
  return (
    <section aria-label={plan.title} className="rounded-lg border">
      <CardLink
        href={`#plan-${encodeURIComponent(plan.id)}`}
        title={plan.title}
        lines={[facts.filter(Boolean).join(' · ')]}
      />
      <div className="border-t px-4 py-3">
        {items.length ? <GarmentStrip items={items} isRow /> : <NoOutfit />}
      </div>
      {wash && (
        <p className="border-t px-4 py-3 text-[13px]">
          <LabelledNote label={describeWashBy(wash.need[0], wash.by)}>
            {wash.need.map(shortName).join(', ')}
          </LabelledNote>
        </p>
      )}
    </section>
  );
}
