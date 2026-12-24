import type { Draft, Item } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { GarmentTile } from './CardParts.tsx';

/** What is not known yet is drawn as a plain grey T-shirt. */
const toItem = ({ id, item }: Draft) =>
  ({
    type: 'tee',
    hex: '#8a8d94',
    pattern: 'plain',
    texture: 'jersey',
    photos: {},
    colour: '',
    ...item,
    id,
    name: item.name || 'New',
  }) as Item;

function describeDraft({ state, step, error }: Draft) {
  if (state === 'working') {
    return step ?? 'Looking it up';
  }
  return state === 'failed' ? (error ?? 'Not found') : 'To review';
}

/** Something new. It is looked up in the background and waits for a look at it. */
export function DraftCard({ id }: { id: string }) {
  const { s: state } = useApp();
  const draft = state.drafts.find(other => other.id === id);
  if (!draft) {
    return null;
  }
  const item = toItem(draft);
  return (
    <a
      href="#add"
      className="flex min-h-16 items-center gap-3 rounded-lg border p-2 pr-3 text-sm no-underline hover:bg-muted/50"
    >
      <span className="w-11 shrink-0">
        <GarmentTile item={item} width={160} />
      </span>
      <span className="min-w-0 flex-1 truncate">
        {item.name}
        <span
          className={cn(
            'block text-[13px]',
            draft.state === 'failed' ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {describeDraft(draft)}
        </span>
      </span>
      {draft.state === 'working' ? <Spinner /> : <Icon name="next" size={16} />}
    </a>
  );
}
