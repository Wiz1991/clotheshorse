import type { ChatDone } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { undoAction } from './conversation.ts';
import { useBusyAction } from './use-busy-action.ts';

/** As long as the server remembers how to take it back. */
const UNDO_TIME = 10 * 60_000;
const PICTURES_SHOWN = 4;

/** What was done, to what, and the way back. */
export function DoneCard({ done }: { done: ChatDone }) {
  const { s: state, byId } = useApp();
  const { isBusy, run } = useBusyAction();
  const items = done.was ?? (done.ids ?? []).flatMap(id => byId(id) ?? []);
  const canUndo = !!done.undo && !done.undone && state.now - done.at < UNDO_TIME;
  // several pictures say more than their names in a row
  const hasName = items.length < 2 || !!done.title;
  const isGone = !!(done.was || done.title) && !done.undone;
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-lg border p-2 pl-3 text-sm">
      {items.length > 0 && (
        <GarmentStrip items={items} isRow max={PICTURES_SHOWN} className="shrink-0" />
      )}
      <span className="min-w-0 flex-1">
        {hasName && (
          <span className={cn('line-clamp-2', isGone && 'text-muted-foreground line-through')}>
            {done.title ?? items.map(item => item.name).join(', ')}
          </span>
        )}
        <span className={hasName ? 'block text-[13px] text-muted-foreground' : ''}>
          {done.undone ? 'Undone' : done.text}
        </span>
      </span>
      {canUndo && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isBusy}
          onClick={() => run(() => undoAction(done.id))}
        >
          Undo
        </Button>
      )}
    </div>
  );
}
