// The conversation itself, in a sidebar: beside the page on a laptop, over the whole screen on a phone.
import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn.ts';
import { keepForExit } from '../../lib/motion/keep-for-exit.ts';
import { useRoute } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { AssistantPanel } from './AssistantPanel.tsx';
import { BESIDE_PAGE, closeAssistant, isBesidePage } from './assistant-store.ts';
import { cancelListening } from './voice.ts';

// How the sidebar gets along with the page behind it, and with the keyboard of a phone.

/** Whether the sidebar covers the whole screen. */
function useIsOverPage() {
  const [isOverPage, setIsOverPage] = useState(() => !isBesidePage());
  useEffect(() => {
    const query = matchMedia(BESIDE_PAGE);
    const update = () => setIsOverPage(!query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isOverPage;
}

/** A keyboard takes more than this. A smaller difference is a bar of the browser. */
const KEYBOARD_HEIGHT = 120;

/** Keeps it in the part of the screen that is left over when the keyboard of a phone is open. */
function useVisibleHeight(isOn: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = document.getElementById('assistant');
    if (!isOn || !viewport || !element) {
      return;
    }
    const update = () => {
      element.style.height = `${viewport.height}px`;
      element.style.transform = viewport.offsetTop ? `translateY(${viewport.offsetTop}px)` : '';
      // the keyboard has no home bar under it
      element.classList.toggle('typing', innerHeight - viewport.height > KEYBOARD_HEIGHT);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      element.style.height = '';
      element.style.transform = '';
      element.classList.remove('typing');
    };
  }, [isOn]);
}

/** What lies under it can neither be scrolled nor reached with the keyboard. */
function usePageLock(isOn: boolean) {
  const { dismiss } = useApp();
  useEffect(() => {
    if (!isOn) {
      return;
    }
    // a message about the page would cover the way back
    dismiss();
    const page = document.querySelectorAll<HTMLElement>('#bar, #view, #view ~ nav');
    const setInert = (isInert: boolean) => {
      page.forEach(element => {
        element.inert = isInert;
      });
    };
    setInert(true);
    document.documentElement.classList.add('locked');
    return () => {
      setInert(false);
      document.documentElement.classList.remove('locked');
    };
  }, [isOn]);
}

/** Gives the focus back to what it was on before. */
function useFocusReturn(onLeave: () => void) {
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(
    () => () => {
      onLeave();
      if (opener.current?.isConnected) {
        opener.current.focus({ preventScroll: true });
      }
    },
    [],
  );
}

export function AssistantSidebar() {
  const { name: page } = useRoute();
  const isOverPage = useIsOverPage();
  useVisibleHeight(isOverPage);
  // before the focus goes back: nothing in a page that is locked can take it
  usePageLock(isOverPage);
  useFocusReturn(cancelListening);
  return (
    <section
      ref={keepForExit}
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
