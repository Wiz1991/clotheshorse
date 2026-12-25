// Everything about one piece: pictures, what it is made of, how to wash it, what it cost. On a laptop it takes the place of the list, and the panel beside it stays.
import { type ComponentProps, type FormEvent, useEffect, useRef, useState } from 'react';
import { after, OCC, where } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { LookPanel } from '../wardrobe/LookPanel.tsx';
import type { Look } from '../wardrobe/looks.ts';
import { PiecePanel } from '../wardrobe/PiecePanel.tsx';
import { clearEmptyFields } from './form/clear-empty-fields.ts';
import { GarmentForm } from './form/GarmentForm.tsx';
import { PhoneDetails, WideDetails } from './GarmentDetails.tsx';
import { MeasureSheet } from './MeasureSheet.tsx';
import { canMeasure, listMeasurements } from './measurements.ts';
import { REPLACE_TAG } from './replace-tag.ts';
import { useGarmentViews } from './use-garment-views.ts';

const MenuRow = (props: ComponentProps<typeof DropdownMenuItem>) => (
  <DropdownMenuItem className="min-h-11 pointer-fine:min-h-9" {...props} />
);

function useGarmentActions(item: Item) {
  const { act } = useApp();
  const address = `/api/items/${item.id}`;
  const isToReplace = item.tags.includes(REPLACE_TAG);
  return {
    isToReplace,
    duplicate: async () => {
      const copy = await act<Item>('POST', `${address}/copy`, {}, 'Duplicated');
      if (copy?.data) {
        location.hash = `item-${encodeURIComponent(copy.data.id)}`;
      }
    },
    toggleReplace: () => {
      const tags = isToReplace
        ? item.tags.filter(tag => tag !== REPLACE_TAG)
        : [...item.tags, REPLACE_TAG];
      act('PATCH', address, { tags }, isToReplace ? 'Removed' : 'In Wanted');
    },
    sendToLaundry: () => act('POST', '/api/piece', { id: item.id, to: 'basket' }, 'In laundry'),
    putAway: () => act('PATCH', address, { status: 'away' }, 'Away'),
    sendToRepair: () => act('PATCH', address, { status: 'repair' }, 'Repair'),
    remove: () => {
      location.replace('#wardrobe');
      act('DELETE', address, undefined, 'Deleted');
    },
  };
}

function GarmentMenu({ item, onMeasure }: { item: Item; onMeasure: () => void }) {
  const { s: state } = useApp();
  const actions = useGarmentActions(item);
  const place = where(item, state.now, state.settings).k;
  const isMeasured = listMeasurements(item).length > 0;
  // what goes back in the wardrobe after wearing has no other way to the laundry
  const canGoToLaundry = place === 'ready' && after(item) === 'wardrobe';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="More" title="More">
          <Icon name="more" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canMeasure(item) && (
          <MenuRow onSelect={onMeasure}>
            {isMeasured ? 'Edit measurements' : 'Add measurements'}
          </MenuRow>
        )}
        <MenuRow onSelect={actions.duplicate}>Duplicate</MenuRow>
        <MenuRow onSelect={actions.toggleReplace}>
          {actions.isToReplace ? 'Do not replace' : 'Replace'}
        </MenuRow>
        {canGoToLaundry && <MenuRow onSelect={actions.sendToLaundry}>Needs cleaning</MenuRow>}
        {place !== 'away' && (
          <>
            <MenuRow onSelect={actions.putAway}>Lent or stored</MenuRow>
            <MenuRow onSelect={actions.sendToRepair}>In repair</MenuRow>
          </>
        )}
        <DropdownMenuSeparator />
        <MenuRow variant="destructive" onSelect={actions.remove}>
          Delete
        </MenuRow>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface GarmentHeaderProps {
  item: Item;
  isWide: boolean;
  isEditing: boolean;
  onMeasure: () => void;
}

/** The way back, Edit and the menu: a row above the page on a laptop, the top bar with the name on a phone. */
const GarmentHeader = ({ isWide, ...rest }: GarmentHeaderProps) =>
  isWide ? <WideHeader {...rest} /> : <PhoneHeader {...rest} />;

type HeaderProps = Omit<GarmentHeaderProps, 'isWide'>;

const WideHeader = ({ item, isEditing, onMeasure }: HeaderProps) => (
  <div className="flex min-h-11 items-center gap-2">
    <Button asChild variant="ghost" className="mr-auto -ml-3 font-normal">
      <a href="#wardrobe">
        <Icon name="back" size={18} />
        Clothes
      </a>
    </Button>
    {!isEditing && (
      <Button asChild variant="outline">
        <a href={`${linkToGarment(item)}/edit`}>
          <Icon name="edit" size={18} />
          Edit
        </a>
      </Button>
    )}
    <GarmentMenu item={item} onMeasure={onMeasure} />
  </div>
);

const PhoneHeader = ({ item, isEditing, onMeasure }: HeaderProps) => (
  <TopBar isAlone>
    <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0">
      <a href={isEditing ? linkToGarment(item) : '#wardrobe'} aria-label="Back" title="Back">
        <Icon name="back" />
      </a>
    </Button>
    <h1 className="mr-auto truncate text-base font-medium">{item.name}</h1>
    {!isEditing && (
      <Button asChild variant="ghost" size="icon" className="shrink-0">
        <a href={`${linkToGarment(item)}/edit`} aria-label="Edit" title="Edit">
          <Icon name="edit" />
        </a>
      </Button>
    )}
    <GarmentMenu item={item} onMeasure={onMeasure} />
  </TopBar>
);

const listGuesses = (item: Item) =>
  Object.entries(item.src)
    .filter(([, source]) => source === 'guess')
    .map(([field]) => field);

/** The whole form as a page of its own, where the details were. */
function EditGarment({ item, onDone }: { item: Item; onDone: () => void }) {
  const { act } = useApp();
  const [changes, setChanges] = useState<Partial<Item>>({});
  const edited = { ...item, ...changes };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const hasChanges = Object.keys(changes).length > 0;
    if (
      !hasChanges ||
      (await act('PATCH', `/api/items/${item.id}`, clearEmptyFields(changes), 'Saved'))
    ) {
      onDone();
    }
  };
  return (
    <form aria-label="Edit" className="mt-3 grid max-w-3xl gap-5" onSubmit={save}>
      <GarmentForm
        hasOwnPage
        value={edited}
        unsure={listGuesses(item)}
        onChange={change => setChanges(earlier => ({ ...earlier, ...change }))}
      />
      <div className="flex gap-2">
        <Button disabled={!edited.name.trim()}>
          <Icon name="ok" />
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export interface GarmentScreenProps {
  id: string;
  /** What comes after the id in the address: `edit`, or the section to scroll to. */
  part: string;
}

export function GarmentScreen({ id, part }: GarmentScreenProps) {
  const { byId } = useApp();
  const item = byId(id);
  useLeaveWhenUndone(id, item);
  if (item) {
    return <GarmentPage item={item} part={part} />;
  }
  return (
    <Page>
      <EmptyState title="Item not found" drawing="missing">
        <Button asChild variant="outline">
          <a href="#wardrobe">Wardrobe</a>
        </Button>
      </EmptyState>
    </Page>
  );
}

/** Taken back with Undo while it was open: what it was made from is waiting again, so go there. */
function useLeaveWhenUndone(id: string, item: Item | undefined) {
  const { s: state } = useApp();
  const lastSeen = useRef({ id: '', drafts: [] as string[] });
  useEffect(() => {
    if (item) {
      lastSeen.current = { id, drafts: state.drafts.map(draft => draft.id) };
      return;
    }
    if (lastSeen.current.id === id) {
      const draft = state.drafts.find(({ id }) => !lastSeen.current.drafts.includes(id));
      location.replace(draft ? `#add-review-${encodeURIComponent(draft.id)}` : '#wardrobe');
    }
  }, [item, id, state.drafts]);
}

function useScrollToPart(part: string) {
  useEffect(() => {
    if (!part || part === 'edit') {
      return;
    }
    const timer = setTimeout(
      () => document.getElementById(`part-${part}`)?.scrollIntoView({ block: 'start' }),
      50,
    );
    return () => clearTimeout(timer);
  }, []);
}

function GarmentPage({ item, part }: { item: Item; part: string }) {
  const isWide = useWide();
  const pictures = useGarmentViews(item);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => {
    document.title = `${item.name} · Komoda`;
  }, [item.name]);
  useScrollToPart(part);

  const isEditing = part === 'edit';
  const measure = () => setIsMeasuring(true);
  const details = { item, pictures, isFitAsked: part === 'fit', onMeasure: measure };
  return (
    <Page>
      <div className={cn(isWide && TWO_COLUMNS)}>
        <GarmentHeader item={item} isWide={isWide} isEditing={isEditing} onMeasure={measure} />
        {isEditing && (
          <EditGarment item={item} onDone={() => location.replace(linkToGarment(item))} />
        )}
        {!isEditing && isWide && <WideDetails {...details} />}
        {!isEditing && !isWide && <PhoneDetails {...details} onOpenLook={setLook} />}
        {isWide && (
          <div className={SIDE_COLUMN}>
            <PiecePanel item={item} isBesidePage close={() => {}} />
          </div>
        )}
      </div>
      {look && !isWide && (
        <LookPanel look={look} title={OCC[look.occ].label} close={() => setLook(null)} />
      )}
      {isMeasuring && <MeasureSheet item={item} close={() => setIsMeasuring(false)} />}
    </Page>
  );
}
