import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { describeFit } from '../fit/fit-note.ts';
import { hasPhoto } from './try-ons.ts';

interface ClothesProps {
  items: Item[];
  onSwap: (item: Item) => void;
  onAdd: () => void;
}

/** Large pictures on a laptop, a list on a phone. A tap changes the piece. */
export const ClothesToTry = ({ isWide, ...clothes }: ClothesProps & { isWide: boolean }) =>
  isWide ? <ClothesGrid {...clothes} /> : <ClothesList {...clothes} />;

interface PictureProps {
  item: Item;
  width: number;
}

/** Faded when it cannot be tried on. */
const ClothesPicture = ({ item, width }: PictureProps) => (
  <GarmentPicture
    item={item}
    width={width}
    alt=""
    className={cn('size-full object-contain', !hasPhoto(item) && 'opacity-40')}
  />
);

function FitLine({ item }: { item: Item }) {
  const { s: state } = useApp();
  return (
    <span className="block text-[13px] text-muted-foreground">
      {hasPhoto(item) ? describeFit(item, state).text : 'No photo, left out'}
    </span>
  );
}

const ClothesList = ({ items, onSwap, onAdd }: ClothesProps) => (
  <ul className="divide-y border-b">
    {items.map(item => (
      <li key={item.id}>
        <button
          type="button"
          aria-label={`Swap ${item.name}`}
          onClick={() => onSwap(item)}
          className="flex min-h-[67px] w-full items-center gap-3 py-1.5 text-left"
        >
          <span className="block h-[54px] w-11 shrink-0 bg-tile p-0.5 has-[.photo]:p-0">
            <ClothesPicture item={item} width={160} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px]">{item.name}</span>
            <FitLine item={item} />
          </span>
          <span className="text-sm text-muted-foreground">Swap</span>
        </button>
      </li>
    ))}
    <li>
      <button
        type="button"
        onClick={onAdd}
        className="flex min-h-12 w-full items-center gap-2 text-left text-[15px]"
      >
        <Icon name="plus" size={18} />
        Add piece
      </button>
    </li>
  </ul>
);

const ClothesGrid = ({ items, onSwap, onAdd }: ClothesProps) => (
  <ul className="grid grid-cols-3 gap-x-2 gap-y-5">
    {items.map(item => (
      <li key={item.id}>
        <button
          type="button"
          aria-label={`Swap ${item.name}`}
          onClick={() => onSwap(item)}
          className="group block w-full text-left"
        >
          <span className="mb-2 block aspect-square bg-tile p-[6%] [&_.photo]:object-contain!">
            <ClothesPicture item={item} width={640} />
          </span>
          <span className="block truncate text-sm underline-offset-4 group-hover:underline">
            {item.name}
          </span>
          <FitLine item={item} />
        </button>
      </li>
    ))}
    <li>
      <button
        type="button"
        onClick={onAdd}
        className="grid aspect-square w-full place-content-center justify-items-center gap-2 border border-dashed text-sm text-muted-foreground hover:text-foreground"
      >
        <Icon name="plus" />
        Add piece
      </button>
    </li>
  </ul>
);
