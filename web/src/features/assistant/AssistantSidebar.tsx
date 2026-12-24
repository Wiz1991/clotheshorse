// The conversation itself, in a sidebar: beside the page on a laptop, over the whole screen on a phone.
import { useRef } from 'react';
import { cn } from '../../lib/cn.ts';
import { useRoute } from '../../lib/route.ts';
import { AssistantPanel } from './AssistantPanel.tsx';
import { closeAssistant } from './assistant-store.ts';
import {
  useFocusReturn,
  useIsOverPage,
  usePageLock,
  useRoomBeside,
  useVisibleHeight,
} from './use-sidebar.ts';
import { cancelListening } from './voice.ts';

export function AssistantSidebar() {
  const { name: page } = useRoute();
  const box = useRef<HTMLElement>(null);
  const isOverPage = useIsOverPage();
  useRoomBeside();
  useVisibleHeight(isOverPage, box);
  // before the focus goes back: nothing in a page that is locked can take it
  usePageLock(isOverPage);
  useFocusReturn(cancelListening);
  return (
    <section
      ref={box}
      aria-label="Assistant"
      {...(isOverPage && { role: 'dialog', 'aria-modal': true })}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          closeAssistant();
        }
      }}
      className={cn(
        'fixed flex flex-col bg-background',
        isOverPage
          ? 'inset-x-0 top-0 z-50 h-dvh pt-[env(safe-area-inset-top,0px)]'
          : 'top-16 right-0 bottom-0 z-30 w-[28rem] border-l',
      )}
    >
      <AssistantPanel close={closeAssistant} isPlanning={page === 'plan' || page === 'trip'} />
    </section>
  );
}
