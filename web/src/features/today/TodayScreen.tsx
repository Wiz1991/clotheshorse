// Today: what is on, which is the clothes for at home unless somebody went out, and in the same place what to put on for going out. One load and one plan beside it: the rest is on Laundry and Plan.
// On a laptop the clothes stand on the left, and on the right what can be done with them. On a phone the buttons stay above the tabs.
import { type ReactNode, useEffect } from 'react';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { HomeClothesSheet } from '../wardrobe/HomeClothesSheet.tsx';
import { NextList } from './NextList.tsx';
import { NoClothes } from './NoClothes.tsx';
import { hasOutfitButtons, hasPieces, OutfitButtons, OutfitTools } from './OutfitButtons.tsx';
import { TodayClothes } from './TodayClothes.tsx';
import { TodayPanel } from './TodayPanel.tsx';
import { TodayWeather } from './TodayWeather.tsx';
import { type Today, useToday } from './use-today.ts';

/** #today-home is the "I'm home" shortcut on the app's icon. */
const HOME_SHORTCUT = 'home';

export function TodayScreen({ id }: { id: string }) {
  const { s: state, act } = useApp();
  useEffect(() => {
    if (id === HOME_SHORTCUT) {
      act('POST', state.wearing ? '/api/return' : '/api/home', {}, 'At home');
      location.replace('#today');
    }
  }, [id]);
  return state.items.length ? <TodayPage /> : <NoClothes />;
}

function TodayPage() {
  const today = useToday();
  const isWide = useWide();
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-3 pb-3 lg:px-8 lg:pt-5 lg:pb-16">
      <h1 className="sr-only">Today</h1>
      {isWide ? <TwoColumns today={today} /> : <OneColumn today={today} />}
      {today.isChoosingHomeClothes && <HomeClothesSheet close={today.close} />}
    </div>
  );
}

const TwoColumns = ({ today }: { today: Today }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-10">
    <TodayClothes today={today} />
    <div className="grid gap-4">
      {today.panel ? (
        <SheetInPlace value={true}>
          <TodayPanel panel={today.panel} today={today} />
        </SheetInPlace>
      ) : (
        <>
          {hasOutfitButtons(today) && (
            <div className="flex gap-2">
              <OutfitButtons today={today} />
            </div>
          )}
          {hasPieces(today) && <OutfitTools today={today} />}
          <div>
            <TodayWeather isWide />
            <NextList today={today} isWide />
          </div>
        </>
      )}
    </div>
  </div>
);

const OneColumn = ({ today }: { today: Today }) => (
  <>
    <div className="mb-4 empty:hidden">
      <TodayWeather />
    </div>
    <TodayClothes today={today} />
    {hasPieces(today) && (
      <div className="mt-4 grid">
        <OutfitTools today={today} />
      </div>
    )}
    <div className="mt-6">
      <NextList today={today} />
    </div>
    {hasOutfitButtons(today) && (
      <Dock>
        <OutfitButtons today={today} />
      </Dock>
    )}
    {today.panel && <TodayPanel panel={today.panel} today={today} />}
  </>
);

/** Buttons that stay in sight, above the tabs of the app. */
const Dock = ({ children }: { children: ReactNode }) => (
  <div
    id="dock"
    className="sticky bottom-[calc(54px+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 -mb-[calc(4.5rem-54px+.75rem)] flex gap-2 border-t bg-background px-4 py-2.5 lg:bottom-0"
  >
    {children}
  </div>
);
