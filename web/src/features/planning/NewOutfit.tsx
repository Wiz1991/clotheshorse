import { OCC, OCCASIONS } from '../../../../shared/logic.ts';
import type { Occasion, Plan } from '../../../../shared/types.ts';
import { STYLE_ICONS } from '../../components/stage/style-icons.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { chooseTimeFor } from './week.ts';

export interface NewOutfitProps {
  day: number;
  /** The day has one already. */
  hasOutfit: boolean;
  onAdded: (planId: string) => void;
}

/** A new outfit starts with a style. The clothes for it are picked at once and can be changed after that. */
export function NewOutfit({ day, hasOutfit, onAdded }: NewOutfitProps) {
  const { s: state, act } = useApp();
  const addPlan = async (occasion: Occasion) => {
    const at = chooseTimeFor(day, Date.now(), hasOutfit);
    const plan = { title: OCC[occasion].label, occ: occasion, at };
    const answer = await act<Plan>('POST', '/api/plans', plan, 'Planned');
    if (answer?.data) {
      onAdded(answer.data.id);
    }
  };
  const styles = OCCASIONS.map(occasion => {
    const StyleIcon = STYLE_ICONS[occasion];
    return (
      <Button
        key={occasion}
        variant="outline"
        className="justify-start font-normal"
        onClick={() => addPlan(occasion)}
      >
        <StyleIcon size={20} />
        {OCC[occasion].label}
      </Button>
    );
  });
  return (
    <div className="grid gap-2">
      <h3 className="text-sm text-muted-foreground">What do you want to wear?</h3>
      {state.items.length ? (
        styles
      ) : (
        <Button asChild>
          <a href="#add">
            <Icon name="plus" />
            Add clothes
          </a>
        </Button>
      )}
    </div>
  );
}
