import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { time } from '../../lib/words.ts';
import type { DayOutfit } from './week.ts';

export interface OutfitTabsProps {
  outfits: DayOutfit[];
  open?: DayOutfit;
  isAdding: boolean;
  /** Left out where nothing can be added. */
  onAdd?: () => void;
  onShow: (key: string) => void;
}

/** Which outfit of the day, and a plus for one more. */
export function OutfitTabs({ outfits, open, isAdding, onAdd, onShow }: OutfitTabsProps) {
  if (!outfits.length) {
    return null;
  }
  return (
    <div role="group" aria-label="Outfits" className="flex flex-wrap gap-1.5">
      {outfits.map(outfit => {
        const isShown = outfit === open && !isAdding;
        return (
          <Button
            key={outfit.key}
            variant={isShown ? 'default' : 'outline'}
            className="max-w-full font-normal"
            aria-pressed={isShown}
            onClick={() => onShow(outfit.key)}
          >
            <span className="truncate">{outfit.title}</span>
            {outfit.at !== undefined && <span className="opacity-75">{time(outfit.at)}</span>}
          </Button>
        );
      })}
      {onAdd && (
        <Button
          variant={isAdding ? 'default' : 'outline'}
          size="icon"
          aria-label="Add outfit"
          title="Add outfit"
          aria-pressed={isAdding}
          onClick={onAdd}
        >
          <Icon name="plus" size={18} />
        </Button>
      )}
    </div>
  );
}
