// The wardrobe: everything owned, the saved outfits and what is wanted, each on a tab.
import { useState } from 'react';
import { Page } from '../../components/Page.tsx';
import { TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SlidingMark } from '../../components/ui/SlidingMark.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { WantedScreen } from '../wanted/WantedScreen.tsx';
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
  'h-11 flex-none px-3 max-[359px]:px-2 text-[15px] font-normal bg-transparent! duration-200 data-[state=active]:text-background! after:hidden';

const chooseTab = (id: string): TabName => (id === 'wanted' || id === 'outfits' ? id : 'clothes');
const openTab = (name: string) => go(name === 'clothes' ? 'wardrobe' : `wardrobe-${name}`);

function WardrobeTabs({ hasCounts }: { hasCounts: boolean }) {
  const { s: state } = useApp();
  const counts: Record<TabName, number> = {
    clothes: state.items.length,
    outfits: state.outfits.length,
    wanted: state.deals.filter(deal => deal.state === 'saved').length,
  };
  return (
    <TabsList className="relative isolate h-auto! shrink-0 gap-1 max-[359px]:gap-0 rounded-none bg-transparent p-0">
      {TABS.map(([name, label]) => (
        <TabsTrigger key={name} value={name} className={TAB}>
          {label}
          {hasCounts && counts[name] > 0 && <span className="text-[13px]">{counts[name]}</span>}
        </TabsTrigger>
      ))}
      <SlidingMark chosen="[data-state=active]" className="rounded-md bg-foreground" />
    </TabsList>
  );
}

/** With a red dot when something that was added waits for a look. */
function AddButton({ isWide }: { isWide: boolean }) {
  const { drafts } = useApp().s;
  const toReview = drafts.filter(draft => draft.state !== 'working').length;
  const link = (
    <a href="#add" aria-label={toReview ? `Add, ${toReview} to review` : 'Add'}>
      <Icon name="plus" />
      {isWide && 'Add'}
      {toReview > 0 && (
        <span className="absolute top-2 right-2 size-1.5 rounded-full bg-destructive" />
      )}
    </a>
  );
  return isWide ? (
    <Button asChild variant="outline" className="relative ml-auto h-11">
      {link}
    </Button>
  ) : (
    <Button asChild variant="ghost" size="icon" title="Add" className="relative ml-auto shrink-0">
      {link}
    </Button>
  );
}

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
      <Tabs
        value={tab}
        onValueChange={openTab}
        className={isWide && tab !== 'wanted' ? TWO_COLUMNS : 'block'}
      >
        {isWide ? (
          <div className="flex min-h-11 items-center gap-3">
            <WardrobeTabs hasCounts />
            {tab === 'clothes' && items.length > 0 && (
              <WardrobeSearch view={view} change={change} hasFocus={isSearching} />
            )}
            <AddButton isWide />
          </div>
        ) : (
          <TopBar>
            <WardrobeTabs hasCounts={false} />
            <AddButton isWide={false} />
          </TopBar>
        )}
        <TabsContent value="clothes" className="contents">
          <ClothesTab view={view} change={change} isSearching={isSearching} />
        </TabsContent>
        <TabsContent value="outfits" className="contents">
          <OutfitsTab />
        </TabsContent>
        <TabsContent value="wanted" className={isWide ? 'mt-6' : ''}>
          <WantedScreen />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
