import { cva } from 'class-variance-authority';
import { Icon } from '../components/ui/Icon.tsx';
import { useApp } from '../lib/store.tsx';
import { describeTabNews, isTabOf, type Tab } from './tabs.ts';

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

export interface TabLinkProps {
  tab: Tab;
  /** The name of the screen that is open. */
  screen: string;
  /** The bar it stands in: at the top on a laptop, at the bottom on a phone. */
  place: 'top' | 'bottom';
}

export function TabLink({ tab, screen, place }: TabLinkProps) {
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
