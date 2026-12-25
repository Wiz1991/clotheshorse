import { cva } from 'class-variance-authority';
import type { CSSProperties } from 'react';
import { SlidingMark } from '../ui/SlidingMark.tsx';
import { findTabIcon } from './style-icons.tsx';
import type { StyleTab } from './style-tabs.ts';

const tabClass = cva(
  'flex flex-auto flex-col items-center gap-1 rounded-md px-0.5 text-center text-muted-foreground transition-[color,scale] duration-200 [-webkit-tap-highlight-color:transparent] hover:text-foreground active:scale-95 aria-pressed:text-background',
  {
    variants: {
      size: {
        default:
          'min-h-15 pt-1.5 pb-1 text-[11px] leading-[1.15] min-[390px]:text-xs @min-[800px]:min-h-11 @min-[800px]:flex-row @min-[800px]:justify-center @min-[800px]:gap-2 @min-[800px]:px-2.5 @min-[800px]:py-0 @min-[800px]:text-[15px]',
        big: 'min-h-19 justify-center text-[11px] leading-tight min-[390px]:text-[13px] sm:text-lg sm:leading-[22px]',
      },
    },
  },
);
const ICON_SIZES = { default: 20, big: 28 };

export interface StyleTabsProps {
  tabs: StyleTab[];
  chosenKey: string;
  /** What is worn now. */
  currentKey: string;
  onChoose: (tab: StyleTab) => void;
  /** Big is for the wall. */
  size?: 'default' | 'big';
}

/** Everything fits side by side, on a small phone too: the word under the icon, and beside it where there is room. */
export const StyleTabs = ({ tabs, chosenKey, currentKey, onChoose, size }: StyleTabsProps) => (
  <div className="@container">
    <div
      role="group"
      aria-label="What to wear"
      className="relative isolate grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-0.5 sm:gap-1 @min-[800px]:flex"
      style={{ '--n': tabs.length } as CSSProperties}
    >
      {tabs.map(tab => (
        <StyleTabButton
          key={tab.key}
          tab={tab}
          isChosen={tab.key === chosenKey}
          isCurrent={tab.key === currentKey}
          onChoose={() => onChoose(tab)}
          size={size}
        />
      ))}
      <SlidingMark chosen="[aria-pressed=true]" className="rounded-md bg-foreground" />
    </div>
  </div>
);

interface StyleTabButtonProps extends Pick<StyleTabsProps, 'size'> {
  tab: StyleTab;
  isChosen: boolean;
  isCurrent: boolean;
  onChoose: () => void;
}

function StyleTabButton(props: StyleTabButtonProps) {
  const { tab, isChosen, isCurrent, onChoose, size = 'default' } = props;
  const TabIcon = findTabIcon(tab);
  const label = [tab.label, tab.note, isCurrent && 'on now'].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      aria-label={label}
      onClick={onChoose}
      className={tabClass({ size })}
    >
      <span className="relative shrink-0">
        <TabIcon size={ICON_SIZES[size]} />
        {/* what is on, when something else is being looked at */}
        {isCurrent && !isChosen && (
          <span className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-foreground" />
        )}
      </span>
      <span className={`line-clamp-2 ${tab.planId ? '[overflow-wrap:anywhere]' : ''}`}>
        {tab.label}
      </span>
    </button>
  );
}
