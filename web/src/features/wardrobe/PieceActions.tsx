import type { ReactNode } from 'react';
import { after, dryClean, outfitOf, pieces, slot, where } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { washes } from '../../../../shared/washing.ts';
import { LaundryButton } from '../../components/LaundryButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { startLoad } from '../../ui/suggest.ts';
import { useWornToday } from './use-worn-today.ts';

/** Nobody puts these on at home, so on their own they are the start of an outfit. */
const FOR_OUTSIDE: Slot[] = ['outer', 'shoes', 'extra'];

/** Puts it on top of what is on now, in the place of whatever filled that part of the body. */
function useWear(item: Item) {
  const { s: state, act, byId } = useApp();
  const now = state.wearing;
  return () => {
    if (!now && !FOR_OUTSIDE.includes(slot(item))) {
      return act('POST', '/api/home', { add: item.id }, 'Wearing');
    }
    const wornItems = now?.ids.flatMap(id => byId(id) ?? []) ?? [];
    const outfit = { ...outfitOf(wornItems), [slot(item)]: item };
    const wearing = {
      ids: pieces(outfit).map(piece => piece.id),
      occ: now?.occ ?? 'casual',
      change: !!now,
      ...(now?.planId && { planId: now.planId }),
    };
    return act('POST', '/api/wear', wearing, 'Wearing');
  };
}

interface PieceAction {
  label: string;
  icon?: ReactNode;
  run: () => void;
}

function useBasketActions(item: Item): PieceAction[] {
  const { s: state, act } = useApp();
  const isForCleaner = dryClean(item);
  const start = () => startLoad(act, washes([item], state.machine, state.settings)[0]);
  const takeOut = () =>
    act('POST', '/api/laundry/basket', { ids: [item.id], on: false }, 'Removed');
  return [
    {
      label: isForCleaner ? 'Dropped off' : 'Start wash',
      icon: <Icon name={isForCleaner ? 'ok' : 'washing'} />,
      run: start,
    },
    { label: 'Remove', run: takeOut },
  ];
}

function useCleanActions(item: Item): PieceAction[] {
  const { act } = useApp();
  const wear = useWear(item);
  const sendToLaundry = () =>
    act('POST', '/api/piece', { id: item.id, to: 'basket' }, 'In laundry');
  const wearToday = { label: 'Wear today', icon: <Icon name="ok" />, run: wear };
  const laundry = {
    label: 'Laundry',
    icon: <Icon name="basket" size={18} />,
    run: sendToLaundry,
  };
  return after(item) === 'wardrobe' ? [wearToday] : [wearToday, laundry];
}

/** What fits the place it is in, the most likely first. */
function useActionsNow(item: Item): PieceAction[] {
  const { s: state, act } = useApp();
  const basketActions = useBasketActions(item);
  const cleanActions = useCleanActions(item);
  const markClean = () => act('POST', '/api/laundry/dry', { ids: [item.id] }, 'Clean');
  const bringBack = () => act('PATCH', `/api/items/${item.id}`, { status: 'ready' }, 'Back');
  switch (where(item, state.now, state.settings).k) {
    case 'basket':
      return basketActions;
    case 'washing':
    case 'drying':
      return [{ label: 'Clean', icon: <Icon name="clean" />, run: markClean }];
    case 'away':
      return [{ label: 'Back', run: bringBack }];
    default:
      return cleanActions;
  }
}

function ActionButtons({ item }: { item: Item }) {
  const outing = useWornToday(item);
  const actions = useActionsNow(item);
  if (outing) {
    return outing.home ? <LaundryButton item={item} outing={outing.id} size="default" /> : null;
  }
  return actions.map(({ label, icon, run }, index) => (
    // by place: after a tap the next action stands in the same button, which keeps the focus
    <Button key={index} variant={index ? 'outline' : 'default'} onClick={run}>
      {icon}
      {label}
    </Button>
  ));
}

/** The one or two things to do with it as it is now. */
export function PieceActions({ item }: { item: Item }) {
  const { s: state } = useApp();
  return (
    <div role="group" aria-label="Actions" className="grid gap-2">
      <div className="flex gap-2 *:flex-1 empty:hidden">
        <ActionButtons item={item} />
      </div>
      {able(state, 'tryon') && slot(item) !== 'base' && (
        <Button asChild variant="outline">
          <a href={tryOn([item])}>
            <Icon name="person" size={18} />
            Try on
          </a>
        </Button>
      )}
    </div>
  );
}
