// The bar at the top, and on a phone the tabs at the bottom.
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
import { TabLink } from './TabLink.tsx';
import { TABS } from './tabs.ts';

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
          aria-label="Dresser, today"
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
