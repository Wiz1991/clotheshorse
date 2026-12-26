// The wardrobe: everything owned, the saved outfits and what is wanted, each on a tab.
import { useState } from 'react';
import { Page } from '../../components/Page.tsx';
import { TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Tabs } from '../../components/ui/tabs.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { AddToWanted, countWanted, WantedScreen } from '../wanted/WantedScreen.tsx';
import { ClothesTab } from './ClothesTab.tsx';
import { WardrobeSearch } from './ClothesToolbar.tsx';
import { type ClothesView, FRESH_VIEW } from './clothes-view.ts';
import { OutfitsTab } from './OutfitsTab.tsx';
import { getKeptPlace } from './use-kept-place.ts';

const TABS = [
  ['clothes', 'Clothes'],
  ['outfits', 'Outfits'],
  ['wanted', 'Wanted'],
] as const;
type TabName = (typeof TABS)[number][0];

const TAB =
  'inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-[15px] whitespace-nowrap text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-selected:text-background max-[359px]:px-2';

const chooseTab = (id: string): TabName => (id === 'wanted' || id === 'outfits' ? id : 'clothes');
const openTab = (name: string) => go(name === 'clothes' ? 'wardrobe' : `wardrobe-${name}`);

function WardrobeTabs({ hasCounts }: { hasCounts: boolean }) {
  const { s: state } = useApp();
  const counts: Record<TabName, number> = {
    clothes: state.items.length,
    outfits: state.outfits.length,
    wanted: countWanted(state),
  };
  return (
    <Tabs.List className="slides flex shrink-0 gap-1 max-[359px]:gap-0">
      {TABS.map(([name, label]) => (
        <Tabs.Tab key={name} value={name} className={TAB}>
          {label}
          {hasCounts && counts[name] > 0 && <span className="text-[13px]">{counts[name]}</span>}
        </Tabs.Tab>
      ))}
    </Tabs.List>
  );
}

/** With a red dot when something that was added waits for a look. */
function AddButton({ isWide }: { isWide: boolean }) {
  const { drafts } = useApp().s;
  const toReview = drafts.filter(draft => draft.state !== 'working').length;
  return (
    <Button
      href="#add"
      variant={isWide ? 'outline' : 'ghost'}
      size={isWide ? 'default' : 'icon'}
      className="relative ml-auto h-11!"
      aria-label={toReview ? `Add, ${toReview} to review` : 'Add'}
      title="Add"
    >
      <Icon name="plus" />
      {isWide && 'Add'}
      {toReview > 0 && (
        <span className="absolute top-2 right-2 size-1.5 rounded-full bg-destructive" />
      )}
    </Button>
  );
}

const WantedAdd = ({ isWide }: { isWide: boolean }) => (
  <span className="ml-auto">
    <AddToWanted isWide={isWide} />
  </span>
);

/** `id`: the tab, or `search` for the clothes with the search field ready. */
export function WardrobeScreen({ id }: { id: string }) {
  const { items } = useApp().s;
  const [view, setView] = useState<ClothesView>(() => getKeptPlace()?.view ?? FRESH_VIEW);
  const isWide = useWide();
  const tab = chooseTab(id);
  const isSearching = id === 'search';
  const change = (changes: Partial<ClothesView>) => setView(before => ({ ...before, ...changes }));
  return (
    <Page>
      <h1 className="sr-only">Wardrobe</h1>
      <Tabs.Root value={tab} onValueChange={openTab} className={isWide ? TWO_COLUMNS : 'block'}>
        {isWide ? (
          <div className="flex min-h-11 items-center gap-3">
            <WardrobeTabs hasCounts />
            {tab === 'clothes' && items.length > 0 && (
              <WardrobeSearch view={view} change={change} hasFocus={isSearching} />
            )}
            {tab === 'wanted' ? <WantedAdd isWide /> : <AddButton isWide />}
          </div>
        ) : (
          <TopBar>
            <WardrobeTabs hasCounts={false} />
            {tab === 'wanted' ? <WantedAdd isWide={false} /> : <AddButton isWide={false} />}
          </TopBar>
        )}
        <Tabs.Panel value="clothes" className="contents">
          <ClothesTab view={view} change={change} isSearching={isSearching} />
        </Tabs.Panel>
        <Tabs.Panel value="outfits" className="contents">
          <OutfitsTab />
        </Tabs.Panel>
        <Tabs.Panel value="wanted" className="contents">
          <WantedScreen />
        </Tabs.Panel>
      </Tabs.Root>
    </Page>
  );
}
