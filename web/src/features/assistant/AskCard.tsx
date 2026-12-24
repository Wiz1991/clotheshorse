import type { ChatAsk, Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { capitalise, NamedTile } from './CardParts.tsx';
import { pickGarment } from './conversation.ts';
import { useBusyAction } from './use-busy-action.ts';

const describeItem = (item: Item) => [item.colour, item.brand].filter(Boolean).join(', ');

/** Nothing has happened yet: the person says with a tap which one it is. */
export function AskCard({ ask }: { ask: ChatAsk }) {
  const { byId } = useApp();
  const { isBusy, run } = useBusyAction();
  if (ask.state !== 'open') {
    return null;
  }
  const pick = (group: number, id?: string) => run(() => pickGarment(ask.id, group, id));
  return (
    <div className="grid gap-4">
      {ask.groups.map(({ words, ids, chosen }, group) =>
        chosen ? null : (
          <div key={group} role="group" aria-label={words}>
            {ask.groups.length > 1 && (
              <p className="mb-2 text-[13px] text-muted-foreground">{capitalise(words)}</p>
            )}
            <div className="grid grid-cols-3 gap-x-2 gap-y-3 @xl:grid-cols-5">
              {ids
                .flatMap(id => byId(id) ?? [])
                .map(item => (
                  <button
                    type="button"
                    key={item.id}
                    disabled={isBusy}
                    onClick={() => void pick(group, item.id)}
                    className="text-left outline-offset-2 hover:opacity-70 disabled:opacity-40"
                  >
                    <NamedTile item={item} note={describeItem(item)} />
                  </button>
                ))}
            </div>
          </div>
        ),
      )}
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => void pick(0)}
        >
          None of these
        </Button>
      </div>
    </div>
  );
}
