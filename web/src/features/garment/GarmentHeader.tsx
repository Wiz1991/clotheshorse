import type { Item } from '../../../../shared/types.ts';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { GarmentMenu } from './GarmentMenu.tsx';

export interface GarmentHeaderProps {
  item: Item;
  isWide: boolean;
  isEditing: boolean;
  onMeasure: () => void;
}

/** The way back, Edit and the menu: a row above the page on a laptop, the top bar with the name on a phone. */
export const GarmentHeader = ({ isWide, ...rest }: GarmentHeaderProps) =>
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
