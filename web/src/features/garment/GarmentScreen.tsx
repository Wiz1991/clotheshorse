// Everything about one piece: pictures, what it is made of, how to wash it, what it cost. On a laptop it takes the place of the list, and the panel beside it stays.
import { useEffect, useRef, useState } from 'react';
import { OCC } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { cn } from '../../lib/cn.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { LookPanel } from '../wardrobe/LookPanel.tsx';
import type { Look } from '../wardrobe/looks.ts';
import { PiecePanel } from '../wardrobe/PiecePanel.tsx';
import { EditGarment } from './EditGarment.tsx';
import { PhoneDetails, WideDetails } from './GarmentDetails.tsx';
import { GarmentHeader } from './GarmentHeader.tsx';
import { MeasureSheet } from './MeasureSheet.tsx';
import { useGarmentViews } from './use-garment-views.ts';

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
