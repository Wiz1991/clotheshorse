import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { openAssistant } from '../assistant/assistant-store.ts';
import type { Week } from './use-week.ts';
import { formatWeek } from './week.ts';

/** A trip is made by talking: this opens the conversation with the first words written. */
const startTrip = () => openAssistant({ text: 'Trip to ' });

const WeekArrows = ({ week }: { week: Week }) => (
  <>
    <Button
      variant="ghost"
      size="icon"
      className="-ml-3 shrink-0"
      aria-label="Week before"
      title="Week before"
      disabled={!week.canGoBack}
      onClick={() => week.moveBy(-1)}
    >
      <Icon name="back" />
    </Button>
    {/* as wide as the longest one, so that the arrow stays under the finger */}
    <h1
      className="min-w-32 shrink-0 text-center text-base font-medium tabular-nums"
      aria-live="polite"
    >
      {formatWeek(week.days.map(({ day }) => day))}
    </h1>
    <Button
      variant="ghost"
      size="icon"
      className="mr-auto shrink-0"
      aria-label="Next week"
      title="Next week"
      disabled={!week.canGoOn}
      onClick={() => week.moveBy(1)}
    >
      <Icon name="next" />
    </Button>
  </>
);

/** Which week it is, and what can be added to it. */
export function WeekHeader({ week, isWide }: { week: Week; isWide: boolean }) {
  if (isWide) {
    return (
      <div className="mb-3 flex min-h-11 items-center gap-2">
        <WeekArrows week={week} />
        <Button variant="outline" onClick={startTrip}>
          <Icon name="luggage" size={18} />
          Trip
        </Button>
        <Button variant="outline" onClick={week.addPlan}>
          <Icon name="plus" size={18} />
          Plan
        </Button>
      </div>
    );
  }
  return (
    <TopBar>
      <WeekArrows week={week} />
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 max-[359px]:hidden"
        aria-label="Trip"
        title="Trip"
        onClick={startTrip}
      >
        <Icon name="luggage" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label="Plan"
        title="Plan"
        onClick={week.addPlan}
      >
        <Icon name="plus" />
      </Button>
    </TopBar>
  );
}
