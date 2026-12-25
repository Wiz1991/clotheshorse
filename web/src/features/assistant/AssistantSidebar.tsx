// The conversation itself, in a sidebar: beside the page on a laptop, over the whole screen on a phone.
import { useRef } from 'react';
import { cn } from '../../lib/cn.ts';
import { isMovedByBrowser } from '../../lib/motion/browser-swipe.ts';
import { fadeAway } from '../../lib/motion/leave.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';
import { type Leaving, useLeaving } from '../../lib/motion/use-leaving.ts';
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

/** Back to the right. With `translate`, because the keyboard of a phone moves it with `transform`. */
function leaveToSide(element: HTMLElement, { transform, opacity }: Leaving) {
  // the browser has moved the whole screen aside already
  if (isMovedByBrowser()) {
    return null;
  }
  if (isCalm()) {
    return fadeAway(element, { opacity });
  }
  element.style.transform = transform;
  return play(element, [{ translate: '0 0' }, { translate: '100% 0' }], SPRINGS.sheet, {
    stays: true,
  });
}

export function AssistantSidebar() {
  const { name: page } = useRoute();
  const box = useRef<HTMLElement>(null);
  const isOverPage = useIsOverPage();
  useLeaving(box, leaveToSide);
  useRoomBeside();
  useVisibleHeight(isOverPage, box);
  // before the focus goes back: nothing in a page that is locked can take it
  usePageLock(isOverPage);
  useFocusReturn(cancelListening);
  return (
    <section
      ref={box}
      id="assistant"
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
          ? 'inset-x-0 top-0 z-50 h-dvh animate-side pt-[env(safe-area-inset-top,0px)]'
          : 'top-16 right-0 bottom-0 z-30 w-[28rem] animate-side border-l',
      )}
    >
      <AssistantPanel close={closeAssistant} isPlanning={page === 'plan' || page === 'trip'} />
    </section>
  );
}
