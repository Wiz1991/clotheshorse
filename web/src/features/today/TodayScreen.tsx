// Today: what is on, which is the clothes for at home unless somebody went out, and in the same place what to put on for going out. One load and one plan beside it: the rest is on Laundry and Plan.
// On a laptop the clothes stand on the left, and on the right what can be done with them. On a phone the buttons stay above the tabs.
import { type ReactNode, useEffect } from 'react';
import { cap, isTripOver, OCC, type Planned, pieces } from '../../../../shared/logic.ts';
import { type Item, type Outing, type Trip } from '../../../../shared/types.ts';
import { Drawing } from '../../components/Drawing.tsx';
import { Page } from '../../components/Page.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { MovingList } from '../../lib/motion/moving.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { n as count, date, time } from '../../lib/words.ts';
import { describeTripEnd, finishTrip } from '../planning/current-trip.ts';
import { HomeClothesSheet } from '../wardrobe/HomeClothesSheet.tsx';
import { HomePieceSheet } from '../wardrobe/HomePieceSheet.tsx';
import { SwapSheet } from '../wardrobe/SwapSheet.tsx';
import { ChooseTown, WeatherNow } from '../weather/WeatherNow.tsx';
import { BackHomeSheet } from './BackHomeSheet.tsx';
import { NEXT_NAME, NextLinkName, NextRow } from './NextRow.tsx';
import { NextWash } from './NextWash.tsx';
import { hasOutfitButtons, hasPieces, OutfitButtons, OutfitTools } from './OutfitButtons.tsx';
import { showWhatIsOn } from './suggestion-session.ts';
import { TodayClothes } from './TodayClothes.tsx';
import { listToPutAway } from './use-sorting.ts';
import { type OpenPanel, type Today, useToday } from './use-today.ts';

interface NextPlanProps {
  coming: Planned[];
  /** The plan whose outfit is on the screen already. */
  shownId?: string;
}

/** The next plan or trip, whichever comes first. Not the one that is shown above, nor one that somebody is dressed for. */
function NextPlan({ coming, shownId }: NextPlanProps) {
  const { s: state } = useApp();
  const isSeen = (id: string) => id === shownId || state.day.some(({ planId }) => planId === id);
  const [plan, planAfter] = coming
    .filter(({ plan: { id, at } }) => at > state.now && !isSeen(id))
    .sort((one, other) => one.plan.at - other.plan.at);
  const [trip] = state.trips
    .filter(({ state: stage, from }) => (stage ?? 'planned') === 'planned' && from > state.now)
    .sort((one, other) => one.from - other.from);
  if (plan && (!trip || plan.plan.at <= trip.from)) {
    return (
      <NextEvent
        href={`#plan-${encodeURIComponent(plan.plan.id)}`}
        name={cap(plan.plan.title)}
        when={describePlanTime(plan, planAfter)}
        items={plan.pick ? pieces(plan.pick.o) : []}
      />
    );
  }
  return trip ? (
    <NextEvent
      href={`#trip-${trip.id}`}
      name={trip.place}
      when={describeTripTime(trip)}
      items={[]}
    />
  ) : null;
}

/** The trip somebody left for, until they say that they are back. */
function LeftTrip() {
  const { s: state, act } = useApp();
  const trip = state.trips.find(({ state: stage }) => stage === 'away');
  if (!trip) {
    return null;
  }
  const words = (
    <a href={`#trip-${encodeURIComponent(trip.id)}`} className="group block no-underline">
      <NextLinkName className="[overflow-wrap:anywhere]">{trip.place}</NextLinkName>
      <span className="text-muted-foreground">{describeTripEnd(trip, state.now)}</span>
    </a>
  );
  const packed = state.items.filter(
    ({ id, status }) => status === 'packed' && trip.packed.includes(id),
  );
  return (
    <li className="py-4">
      <NextRow words={words} items={packed}>
        {isTripOver(trip, state.now) && (
          <Button variant="outline" onClick={() => finishTrip(act, trip, packed)}>
            <Icon name="house" />
            Finish trip
          </Button>
        )}
      </NextRow>
    </li>
  );
}

/** "Today 19:00, then Drinks 21:00". */
function describePlanTime({ plan }: Planned, planAfter?: Planned) {
  const when = `${date(plan.at)} ${time(plan.at)}`;
  const isSameDay = planAfter && date(planAfter.plan.at) === date(plan.at);
  return isSameDay ? `${when}, then ${cap(planAfter.plan.title)} ${time(planAfter.plan.at)}` : when;
}

const describeTripTime = (trip: Trip) => `${date(trip.from)}, ${count(trip.days, 'day')}`;

interface NextEventProps {
  href: string;
  name: string;
  when: string;
  items: Item[];
}

function NextEvent({ href, name, when, items }: NextEventProps) {
  const words = (
    <>
      <NextLinkName className="[overflow-wrap:anywhere]">{name}</NextLinkName>
      <span className="text-muted-foreground">{when}</span>
    </>
  );
  return (
    <li>
      <a href={href} className="group block py-4 no-underline">
        <NextRow words={words} items={items} />
      </a>
    </li>
  );
}

/** What comes next: clothes to put away, one load and one plan. */
const NextList = ({ today, isWide }: { today: Today; isWide?: boolean }) => (
  <MovingList
    className={cn('divide-y border-b empty:hidden', !isWide && 'border-t')}
    aria-label="Next"
  >
    {today.left.map(outing => (
      <OutfitToPutAway key={outing.id} outing={outing} onOpen={() => today.openBackHome(outing)} />
    ))}
    <NextWash coming={today.suggestion.coming} />
    <LeftTrip />
    <NextPlan coming={today.suggestion.coming} shownId={today.shownPlanId} />
  </MovingList>
);

/** An outfit that was changed for another one outside: it waits for one tap, or for the night. */
function OutfitToPutAway({ outing, onOpen }: { outing: Outing; onOpen: () => void }) {
  const { s: state, byId } = useApp();
  const items = listToPutAway(outing, state.day)
    .map(byId)
    .filter(item => !!item);
  const words = (
    <>
      <span className={NEXT_NAME}>{OCC[outing.occ].label}</span>
      <span className="text-muted-foreground">
        {time(outing.at)} – {time(outing.end!)}
      </span>
    </>
  );
  return (
    <li className="py-4">
      <NextRow words={words} items={items}>
        <Button variant="outline" onClick={onOpen}>
          <Icon name="ok" />
          Put away
        </Button>
      </NextRow>
    </li>
  );
}

function NoClothes() {
  const { s: state, act } = useApp();
  const isWide = useWide();
  const addSample = () => act('POST', '/api/sample', undefined, 'Sample added');
  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid justify-items-center gap-4 pt-[6vh]">
          <Drawing name="empty" className="w-64" />
          <h1 className="text-base font-medium">No clothes yet</h1>
          <div className="flex flex-wrap justify-center gap-2">
            <Button href="#add">
              <Icon name="plus" />
              Add clothes
            </Button>
            <Button variant="outline" onClick={addSample}>
              <Icon name="wardrobe" size={18} />
              Sample wardrobe
            </Button>
          </div>
        </div>
        {isWide && state.forecast && (
          <div>
            <WeatherNow forecast={state.forecast} now={state.now} />
          </div>
        )}
      </div>
    </Page>
  );
}

/** What was opened on Today: another piece, or the sorting when somebody comes home. */
function TodayPanel({ panel, today }: { panel: OpenPanel; today: Today }) {
  const { suggestion, close } = today;
  if (panel.kind === 'back-home') {
    return (
      <BackHomeSheet
        key={panel.outing.id}
        outing={panel.outing}
        close={close}
        onSaved={() => showWhatIsOn(suggestion.session)}
      />
    );
  }
  if (panel.kind === 'home-piece') {
    return <HomePieceSheet key={panel.item?.id} current={panel.item} close={close} />;
  }
  return (
    <SwapSheet
      key={panel.place}
      place={panel.place}
      outfit={panel.outfit}
      context={panel.context}
      items={suggestion.items}
      planned={panel.planned}
      onPick={panel.onPick}
      close={close}
    />
  );
}

/** On a phone the weather is in the bar at the top. */
function TodayWeather({ isWide }: { isWide?: boolean }) {
  const { s: state } = useApp();
  if (state.forecast) {
    return isWide ? <WeatherNow forecast={state.forecast} now={state.now} /> : null;
  }
  return state.settings.place ? null : <ChooseTown />;
}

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
