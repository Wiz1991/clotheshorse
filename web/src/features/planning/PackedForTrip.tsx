import { OCC, type Planned } from '../../../../shared/logic.ts';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';

/** For a plan on a day away. Changing the style of that day changes what is packed for it. */
export function PackedForTrip({ planned }: { planned: Planned }) {
  const { act } = useApp();
  const { plan, away } = planned;
  if (!away) {
    return null;
  }
  const { trip, day } = away;
  const tripId = encodeURIComponent(trip.id);
  const getOccasion = (index: number) => trip.acts[index] ?? 'casual';
  const packForPlan = () => {
    const acts = Array.from({ length: trip.days }, (_, index) => getOccasion(index));
    acts[day] = plan.occ;
    // what was chosen by hand for the day was for the old style
    const { [day]: _, ...otherSwaps } = trip.swaps ?? {};
    const swaps = Object.keys(otherSwaps).length ? otherSwaps : null;
    return act('PATCH', `/api/trips/${tripId}`, { acts, swaps }, 'Saved');
  };
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
      <a href={`#trip-${tripId}`} className="hit underline underline-offset-4">
        Packed for {trip.place}
      </a>
      {getOccasion(day) !== plan.occ && (
        <Button variant="outline" size="sm" onClick={packForPlan}>
          Pack for {OCC[plan.occ].label.toLowerCase()}
        </Button>
      )}
    </div>
  );
}
