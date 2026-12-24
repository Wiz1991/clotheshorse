import { Chip } from '../../components/ui/Chip.tsx';
import { useList } from '../../lib/list.ts';
import { useApp } from '../../lib/store.tsx';

/** Monday first. The numbers are those of `Date.getDay`. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** 4 January 2026 was a Sunday, day 0. */
const nameDay = (day: number, weekday: 'short' | 'long') =>
  new Date(2026, 0, 4 + day).toLocaleDateString('en-GB', { weekday });

export function WashDays() {
  const { s: state, act } = useApp();
  const [days, setDays] = useList(state.settings.washDays, washDays =>
    act('PATCH', '/api/settings', { washDays }, 'Saved'),
  );
  const toggle = (day: number) =>
    setDays(list => (list.includes(day) ? list.filter(other => other !== day) : [...list, day]));
  return (
    <section className="grid gap-3" aria-label="Wash days">
      <h2 className="flex justify-between font-medium">
        Wash days
        {!days.length && <span className="text-sm font-normal text-muted-foreground">Any day</span>}
      </h2>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wash days">
        {WEEK.map(day => (
          <Chip
            key={day}
            isOn={days.includes(day)}
            label={nameDay(day, 'long')}
            onClick={() => toggle(day)}
          >
            {nameDay(day, 'short')}
          </Chip>
        ))}
      </div>
    </section>
  );
}
