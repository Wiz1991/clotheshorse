// One whole outfit in the second column: wear it, try it on, save it. Opened from Outfits, from what a piece goes with, and from a past day in Plan.
import { useState } from 'react';
import type { Item, SavedOutfit } from '../../../../shared/types.ts';
import { SidePanel, type SidePanelProps } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able, statusText, wornNote } from '../../lib/words.ts';
import { LookPieces } from './LookPieces.tsx';
import { describeLook, findNotReady, type Look } from './looks.ts';
import { NameOutfitSheet } from './NameOutfitSheet.tsx';
import { PickSheet } from './PickSheet.tsx';
import { SaveOutfitButton } from './SaveOutfitButton.tsx';

/** Wear it, or go to the laundry when that is where a piece of it is. */
function WearButton({
  look,
  missing,
  onWorn,
}: {
  look: Look;
  missing: Item[];
  onWorn: () => void;
}) {
  const { act } = useApp();
  const wear = async () => {
    const ids = look.items.map(item => item.id);
    if (await act('POST', '/api/wear', { ids, occ: look.occ }, 'Wearing')) {
      onWorn();
    }
  };
  if (!missing.length) {
    return (
      <Button onClick={wear}>
        <Icon name="ok" />
        Wear today
      </Button>
    );
  }
  const isInWash = missing.some(item => item.status === 'basket' || item.status === 'washing');
  return isInWash ? (
    <Button href="#laundry">
      <Icon name="washing" size={18} />
      See laundry
    </Button>
  ) : null;
}

interface SavedOutfitButtonsProps {
  saved: SavedOutfit;
  onChange: () => void;
  onRename: () => void;
  onDeleted?: () => void;
}
function SavedOutfitButtons({ saved, onChange, onRename, onDeleted }: SavedOutfitButtonsProps) {
  const { act } = useApp();
  const remove = async () => {
    const url = `/api/outfits/${encodeURIComponent(saved.id)}`;
    if (await act('DELETE', url, undefined, 'Deleted')) {
      onDeleted?.();
    }
  };
  return (
    <>
      <Button variant="outline" onClick={onChange}>
        <Icon name="swap" size={18} />
        Change
      </Button>
      <Button variant="outline" onClick={onRename}>
        <Icon name="edit" size={18} />
        Rename
      </Button>
      <Button variant="outline" onClick={remove}>
        <Icon name="trash" size={18} />
        Delete
      </Button>
    </>
  );
}

/** Other pieces in a saved outfit, more or fewer of them. */
function ChangeOutfitSheet({ saved, close }: { saved: SavedOutfit; close: () => void }) {
  const { s: state, act, byId } = useApp();
  const url = `/api/outfits/${encodeURIComponent(saved.id)}`;
  return (
    // there is more room for it than beside the list
    <SheetInPlace value={false}>
      <PickSheet
        title={`Change ${saved.name}`}
        items={state.items.filter(item => item.status !== 'away' || saved.ids.includes(item.id))}
        // a piece that was deleted since is still in the list of the outfit
        chosen={saved.ids.filter(byId)}
        action="Save"
        atLeast={2}
        onSave={ids => act('PATCH', url, { ids }, 'Saved')}
        close={close}
      />
    </SheetInPlace>
  );
}

interface LookBodyProps {
  look: Look;
  close: () => void;
  onDeleted?: () => void;
}

/** `missing`: the pieces that cannot be put on now. */
export function LookActions({
  look,
  missing,
  close,
  onDeleted,
}: LookBodyProps & { missing: Item[] }) {
  const { s: state } = useApp();
  const [isNaming, setIsNaming] = useState(false);
  const [isChanging, setIsChanging] = useState(false);
  const { items, saved } = look;
  return (
    <>
      <div className="grid gap-2">
        <WearButton look={look} missing={missing} onWorn={close} />
        {/* three in a row, four in two rows */}
        <div className="flex flex-wrap gap-2 *:grow has-[>:nth-child(4)]:*:basis-[40%]">
          {able(state, 'tryon') && (
            <Button variant="outline" href={tryOn(items)}>
              <Icon name="person" size={18} />
              Try on
            </Button>
          )}
          {saved ? (
            <SavedOutfitButtons
              saved={saved}
              onChange={() => setIsChanging(true)}
              onRename={() => setIsNaming(true)}
              onDeleted={onDeleted}
            />
          ) : (
            <SaveOutfitButton items={items} />
          )}
        </div>
      </div>
      {isChanging && saved && (
        <ChangeOutfitSheet saved={saved} close={() => setIsChanging(false)} />
      )}
      {isNaming && <NameOutfitSheet items={items} saved={saved} close={() => setIsNaming(false)} />}
    </>
  );
}

/** What to do with a whole outfit, and its pieces. */
export function LookBody({ look, close, onDeleted }: LookBodyProps) {
  const { s: state } = useApp();
  const { items } = look;
  const missing = findNotReady(items, state);
  const isMissing = (item: Item) => missing.includes(item);
  return (
    <>
      <p className="-mt-3 text-sm text-muted-foreground">{describeLook(items, state)}</p>
      <LookActions look={look} missing={missing} close={close} onDeleted={onDeleted} />
      <LookPieces
        items={items}
        isFaded={isMissing}
        describe={item =>
          isMissing(item) ? statusText(item, state.settings) : wornNote(item, state)
        }
      />
    </>
  );
}

interface LookPanelProps extends LookBodyProps, Pick<SidePanelProps, 'title' | 'back'> {}

export const LookPanel = ({ look, title, back, close, onDeleted }: LookPanelProps) => (
  <SidePanel title={title} back={back} close={close}>
    <LookBody look={look} close={close} onDeleted={onDeleted} />
  </SidePanel>
);
