import type { Item } from '../../../shared/types.ts';
import { Button } from './ui/button.tsx';
import { Icon } from './ui/Icon.tsx';

/** Lies on the picture, on a white ground of its own, or the arrows vanish on a dark coat. The picture is light in both themes, so the colours do not follow the theme. */
export const SwapButton = ({ item, onOpen }: { item: Item; onOpen: () => void }) => (
  <Button
    variant="ghost"
    size="icon"
    className="group/swap absolute right-0 bottom-0 rounded-none hover:bg-transparent dark:hover:bg-transparent"
    aria-label={`Swap ${item.name}`}
    title="Swap"
    onClick={onOpen}
  >
    <span className="grid size-7 place-items-center bg-white text-neutral-900 transition-colors group-hover/swap:bg-neutral-900 group-hover/swap:text-white">
      <Icon name="swap" size={18} />
    </span>
  </Button>
);
