import { useEffect, useState } from 'react';
import { go } from '../../lib/route.ts';
import { findLink, takeShared } from '../../lib/shared.ts';
import { useApp } from '../../lib/store.tsx';

/** Takes in what the share menu sent. Photos go where dropped ones go; a link is given back, for the person to say what it is. */
export function useShared(isOpen: boolean, receive: (files: File[]) => void) {
  const { say } = useApp();
  const [link, setLink] = useState<string>();
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    takeShared().then(shared => {
      const found = shared && findLink(shared.text);
      if (shared?.photos.length) {
        receive(shared.photos);
      } else if (found) {
        setLink(found);
      } else {
        if (shared) {
          say('No link or photo in that', { bad: true });
        }
        // it was read before: the page was only loaded again
        go('add');
      }
    });
  }, [isOpen]);
  const close = (next = 'add') => {
    setLink(undefined);
    go(next);
  };
  return [link, close] as const;
}
