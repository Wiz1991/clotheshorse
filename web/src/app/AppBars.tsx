// The bar at the top, and on a phone the tabs at the bottom.

import { cva } from 'class-variance-authority';
import { Logo } from '../components/Logo.tsx';
import { TOP_BAR, TopBarSpot } from '../components/TopBar.tsx';
import { Button } from '../components/ui/button.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import { SlidingMark } from '../components/ui/SlidingMark.tsx';
import { AssistantButton, AssistantTab } from '../features/assistant/AssistantButtons.tsx';
import { WeatherNow } from '../features/weather/WeatherNow.tsx';
import { cn } from '../lib/cn.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { describeTabNews, isTabOf, TABS, type Tab } from './tabs.ts';

// not joined with `cn`: it would drop the general text size, and the classes stay as they were
const link = cva(
  'hit-x flex items-center text-sm no-underline text-muted-foreground transition-colors duration-200 [-webkit-tap-highlight-color:transparent] hover:text-foreground aria-[current]:text-foreground',
  {
    variants: {
      place: {
        top: 'h-16',
        bottom:
          'flex-1 flex-col justify-center gap-0.5 pt-2 pb-1.5 text-[11px] [&_svg]:transition-[scale] [&_svg]:duration-(--snap-time) [&_svg]:ease-(--snap) active:[&_svg]:scale-85 active:[&_svg]:duration-75',
      },
    },
  },
);

const dot = cva('absolute size-1.5 animate-tick rounded-full bg-destructive', {
  variants: {
    place: {
      // outside the word, or the line below it would be wider than the word
      top: 'top-1/2 left-full ml-1 -translate-y-1/2',
      bottom: 'top-2 left-[calc(50%+12px)]',
    },
  },
});

interface TabLinkProps {
  tab: Tab;
  /** The name of the screen that is open. */
  screen: string;
  /** The bar it stands in: at the top on a laptop, at the bottom on a phone. */
  place: 'top' | 'bottom';
}

function TabLink({ tab, screen, place }: TabLinkProps) {
  const { s: state } = useApp();
  const news = describeTabNews(tab, state);
  return (
    <a
      href={`#${tab.name}`}
      aria-current={isTabOf(tab, screen) ? 'page' : undefined}
      className={link({ place })}
    >
      {place === 'bottom' && <Icon name={tab.icon} size={22} />}
      {tab.title}
      {news && (
        <span className={dot({ place })}>
          <span className="sr-only">{news}</span>
        </span>
      )}
    </a>
  );
}

interface BarProps {
  /** The name of the screen that is open. */
  screen: string;
}

export function AppHeader({ screen }: BarProps) {
  const { s: state } = useApp();
  const isWide = useWide();
  return (
    <header
      id="bar"
      className={cn(
        TOP_BAR,
        'sticky top-0 z-20 mr-[calc(-1*env(safe-area-inset-right,0px))] ml-[calc(-1*env(safe-area-inset-left,0px))] border-b bg-background pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]',
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 lg:h-16 lg:gap-8 lg:px-8">
        <a
          data-logo=""
          className="hit-x -ml-1 flex py-2 no-underline"
          href="#today"
          aria-label="Komoda, today"
        >
          <Logo size={30} />
        </a>
        <TopBarSpot />
        <nav className="relative isolate hidden gap-7 lg:flex" aria-label="Main">
          {TABS.map(tab => (
            <TabLink key={tab.name} tab={tab} screen={screen} place="top" />
          ))}
          <SlidingMark chosen="[aria-current]" className="border-b border-foreground" />
        </nav>
        <div className="-mr-2.5 ml-auto flex min-w-0 items-center">
          {!isWide && screen === 'today' && state.forecast && (
            <WeatherNow isInBar forecast={state.forecast} now={state.now} />
          )}
          <AssistantButton />
          <Button asChild variant="ghost" size="icon" title="You" data-you="">
            <a href="#you" aria-label="You" aria-current={screen === 'you' ? 'page' : undefined}>
              <Icon name="person" />
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** The assistant is in the middle of the four tabs. */
export const BottomTabs = ({ screen }: BarProps) => (
  <nav
    data-tabs=""
    className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] lg:hidden"
    aria-label="Main"
  >
    {TABS.slice(0, 2).map(tab => (
      <TabLink key={tab.name} tab={tab} screen={screen} place="bottom" />
    ))}
    <AssistantTab />
    {TABS.slice(2).map(tab => (
      <TabLink key={tab.name} tab={tab} screen={screen} place="bottom" />
    ))}
  </nav>
);
