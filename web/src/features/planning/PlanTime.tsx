import type { Plan } from '../../../../shared/types.ts';
import { Input } from '../../components/ui/input.tsx';
import { useApp } from '../../lib/store.tsx';
import { time } from '../../lib/words.ts';
import { toTimeValue } from './plan-words.ts';

/** When a plan starts. The time of an event from the calendar is changed in the calendar. */
export function PlanTime({ plan }: { plan: Plan }) {
  const { act } = useApp();
  const save = (value: string) => {
    const [hour, minute] = value.split(':').map(Number);
    const at = new Date(plan.at).setHours(hour, minute, 0, 0);
    if (value && at !== plan.at) {
      act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { at }, 'Saved');
    }
  };
  return (
    <label className="flex min-h-11 items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">Time</span>
      {plan.source === 'calendar' ? (
        <span>{time(plan.at)}</span>
      ) : (
        <Input
          // a time that was saved elsewhere replaces the one in the field
          key={plan.at}
          type="time"
          required
          defaultValue={toTimeValue(plan.at)}
          className="h-11 w-34 pointer-fine:h-9"
          onBlur={event => save(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
      )}
    </label>
  );
}
