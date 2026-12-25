import { pieces } from '../../../../shared/logic.ts';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { EDGE_MENU_BUTTON } from '../planning/control-classes.ts';
import { SaveOutfitButton } from '../wardrobe/SaveOutfitButton.tsx';
import type { Today } from './use-today.ts';

/** With an outfit to put on, or once somebody is outside. */
export const hasOutfitButtons = ({ view, outfit, outside }: Today) =>
  view === 'suggestion' ? !!outfit : !!outside;

/** The main buttons: put on what is shown, or come home. */
export const OutfitButtons = ({ today }: { today: Today }) =>
  today.view === 'suggestion' ? (
    <>
      <Button key="other" variant="outline" className="flex-1" onClick={today.takeAnother}>
        <Icon name="refresh" />
        Different outfit
      </Button>
      <Button className="flex-1" onClick={today.wear}>
        <Icon name="ok" />
        Wear this
      </Button>
    </>
  ) : (
    <>
      <Button key="back" className="flex-1" onClick={() => today.openBackHome(today.outside!)}>
        <Icon name="house" />
        Back home
      </Button>
      {today.view === 'worn' && <WornMenu onCancel={today.cancelWearing} />}
    </>
  );

const WornMenu = ({ onCancel }: { onCancel: () => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="ghost"
        size="icon"
        className={EDGE_MENU_BUTTON}
        aria-label="More"
        title="More"
      >
        <Icon name="more" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={onCancel}>Not wearing this</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

const listPieces = ({ worn, outfit }: Today) => (outfit ? pieces(outfit) : worn);

export const hasPieces = (today: Today) => listPieces(today).length > 0;

/** What else can be done with the outfit that is shown. */
export function OutfitTools({ today }: { today: Today }) {
  const { s: state } = useApp();
  const items = listPieces(today);
  return (
    <div className="flex gap-2 *:flex-1">
      {able(state, 'tryon') && (
        <Button asChild variant="outline">
          <a href={tryOn(items)}>
            <Icon name="person" size={18} />
            Try on
          </a>
        </Button>
      )}
      <SaveOutfitButton key={items.map(item => item.id).join()} items={items} />
    </div>
  );
}
