// A shim: all of this moved to features/wardrobe, with words for names. New code imports it from there.
import type { Ctx, Outfit } from '../../../shared/logic.ts';
import type { Item, Slot } from '../../../shared/types.ts';
import { HomePieceSheet } from '../features/wardrobe/HomePieceSheet.tsx';
import { SwapSheet as NewSwapSheet, type SwapSheetProps } from '../features/wardrobe/SwapSheet.tsx';
import { useHomeChoices as useNewHomeChoices } from '../features/wardrobe/use-home-choices.ts';
import { useSlotChoices } from '../features/wardrobe/use-slot-choices.ts';

export { HomeClothesSheet as HomeSheet } from '../features/wardrobe/HomeClothesSheet.tsx';
export { OPTIONAL_SLOTS as OPTIONAL } from '../features/wardrobe/use-slot-choices.ts';

// These have the old, short names of the properties too.
export function useChoices(k: Slot | undefined, o: Outfit, ctx: Ctx, items: Item[]) {
  const { ready, unavailable: not, used } = useSlotChoices(k, o, ctx, items);
  return { ready, not, used };
}
export function useHomeChoices(now: Item | undefined, close: () => void) {
  const { ready: clean, unavailable: not, pick, takeOff: off } = useNewHomeChoices(now, close);
  return { clean, not, pick, off };
}
export const HomePick = ({ now, close }: { now?: Item; close: () => void }) => (
  <HomePieceSheet current={now} close={close} />
);
export const SwapSheet = ({
  k,
  o,
  ctx,
  kept,
  set,
  ...rest
}: Pick<SwapSheetProps, 'items' | 'close'> & {
  k: Slot;
  o: Outfit;
  ctx: Ctx;
  kept?: SwapSheetProps['planned'];
  set: SwapSheetProps['onPick'];
}) => <NewSwapSheet place={k} outfit={o} context={ctx} planned={kept} onPick={set} {...rest} />;
