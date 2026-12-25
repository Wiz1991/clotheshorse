import type { Plan } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { useApp } from '../../lib/store.tsx';
import { time } from '../../lib/words.ts';

/** Events from the calendar that somebody hid on this day, to bring back. */
export function HiddenPlans({ plans }: { plans: Plan[] }) {
  const { act } = useApp();
  const show = (plan: Plan) =>
    act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { hidden: false }, 'Shown');
  return (
    <section aria-label="Hidden" className="border-t pt-3">
      <h3 className="text-sm text-muted-foreground">Hidden</h3>
      <MovingList>
        {plans.map(plan => (
          <li key={plan.id} className="flex min-h-11 items-center justify-between gap-3 text-sm">
            <span className="truncate">
              {plan.title} {time(plan.at)}
            </span>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Show ${plan.title}`}
              onClick={() => show(plan)}
            >
              Show
            </Button>
          </li>
        ))}
      </MovingList>
    </section>
  );
}
