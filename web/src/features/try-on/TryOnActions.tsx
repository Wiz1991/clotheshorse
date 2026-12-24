import type { Item, TryOn } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';

export interface TryOnActionsProps {
  tried: TryOn;
  items: Item[];
  onRetry: () => void;
  onDeleted: () => void;
  isSending: boolean;
}

export function TryOnActions({ tried, items, onRetry, onDeleted, isSending }: TryOnActionsProps) {
  const { s: state, act } = useApp();
  if (tried.state === 'working') {
    return null;
  }
  const isReady = tried.state === 'ready';
  const wear = async () => {
    const outfit = { ids: items.map(item => item.id), occ: state.wearing?.occ ?? 'casual' };
    if (await act('POST', '/api/wear', outfit, 'Wearing')) {
      go('today');
    }
  };
  const remove = async () => {
    if (await act('DELETE', `/api/tryon/${tried.id}`, undefined, 'Deleted')) {
      onDeleted();
    }
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      {isReady && <KeepButton tried={tried} />}
      {isReady && (
        <Button variant="outline" disabled={items.length < 2 && !state.wearing} onClick={wear}>
          <Icon name="ok" size={18} />
          Wear this
        </Button>
      )}
      {canDo(state, 'tryon') && (
        <Button variant={isReady ? 'outline' : 'default'} disabled={isSending} onClick={onRetry}>
          <Icon name="refresh" size={18} />
          Try again
        </Button>
      )}
      <Button variant="outline" onClick={remove}>
        <Icon name="trash" size={18} />
        Delete
      </Button>
    </div>
  );
}

function KeepButton({ tried }: { tried: TryOn }) {
  const { act } = useApp();
  const isKept = !!tried.keep;
  const toggle = () =>
    act('PATCH', `/api/tryon/${tried.id}`, { keep: !isKept }, isKept ? 'Removed' : 'Kept');
  return (
    <Button variant={isKept ? 'default' : 'outline'} aria-pressed={isKept} onClick={toggle}>
      <Icon name={isKept ? 'ok' : 'heart'} size={18} />
      {isKept ? 'Kept' : 'Keep'}
    </Button>
  );
}
