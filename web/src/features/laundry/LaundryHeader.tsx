import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import type { Laundry } from './use-laundry.ts';

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function describeLoads(loads: Laundry['loads']) {
  if (!loads.length) {
    return 'Laundry';
  }
  const pieces = loads.reduce((count, load) => count + load.w.items.length, 0);
  return `${countOf(pieces, 'piece', 'pieces')}, ${countOf(loads.length, 'wash', 'washes')}`;
}

interface HeaderProps {
  heading: string;
  isWashDay: boolean;
  hasClothes: boolean;
  onAdd: () => void;
}

const WideHeader = ({ heading, isWashDay, hasClothes, onAdd }: HeaderProps) => (
  <div className="mb-3 flex min-h-11 items-center gap-2">
    <h1 className="text-base font-medium">{heading}</h1>
    {isWashDay && <p className="text-sm text-muted-foreground">Wash day</p>}
    <Button asChild variant="outline" className="ml-auto">
      <a href="#laundry-settings">
        <Icon name="sliders" size={18} />
        Machine
      </a>
    </Button>
    <Button variant="outline" aria-label="Add clothes" disabled={!hasClothes} onClick={onAdd}>
      <Icon name="plus" size={18} />
      Add
    </Button>
  </div>
);

const PhoneHeader = ({ heading, hasClothes, onAdd }: HeaderProps) => (
  <TopBar>
    <h1 className="mr-auto truncate text-base font-medium">{heading}</h1>
    <Button asChild variant="ghost" size="icon" className="shrink-0">
      <a href="#laundry-settings" aria-label="Machine" title="Machine">
        <Icon name="sliders" />
      </a>
    </Button>
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0"
      aria-label="Add clothes"
      title="Add clothes"
      disabled={!hasClothes}
      onClick={onAdd}
    >
      <Icon name="plus" />
    </Button>
  </TopBar>
);

export function LaundryHeader({
  laundry: { state, loads },
  isWide,
  onAdd,
}: {
  laundry: Laundry;
  isWide: boolean;
  onAdd: () => void;
}) {
  const Header = isWide ? WideHeader : PhoneHeader;
  return (
    <Header
      heading={describeLoads(loads)}
      isWashDay={state.settings.washDays.includes(new Date(state.now).getDay())}
      hasClothes={state.items.length > 0}
      onAdd={onAdd}
    />
  );
}
