// How the sidebar gets along with the page behind it, and with the keyboard of a phone.
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useApp } from '../../lib/store.tsx';
import { BESIDE_PAGE, isBesidePage } from './assistant-store.ts';

/** On a large screen the page makes room, so that what changes can be seen. */
export function useRoomBeside() {
  useEffect(() => {
    document.documentElement.classList.add('beside');
    return () => document.documentElement.classList.remove('beside');
  }, []);
}

/** Whether the sidebar covers the whole screen. */
export function useIsOverPage() {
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

/** Keeps `box` in the part of the screen that is left over when the keyboard of a phone is open. */
export function useVisibleHeight(isOn: boolean, box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = box.current;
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
export function usePageLock(isOn: boolean) {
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
export function useFocusReturn(onLeave: () => void) {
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
