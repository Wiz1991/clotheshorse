// Files that are dropped or pasted anywhere on the page.
import { useEffect, useRef, useState } from 'react';

const filesIn = (data: DataTransfer | null) => [...(data?.files ?? [])];
const holdsFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes('Files');

/** Says whether files are being dragged over the page right now. */
export function useDroppedFiles(receive: (files: File[]) => void) {
  const [isOver, setIsOver] = useState(false);
  const latest = useRef(receive);
  latest.current = receive;

  useEffect(() => {
    // every element on the way fires enter and leave, so they are counted
    let depth = 0;
    const endDrag = () => {
      depth = 0;
      setIsOver(false);
    };
    const enter = (event: DragEvent) => {
      if (holdsFiles(event)) {
        depth++;
        setIsOver(true);
      }
    };
    const leave = (event: DragEvent) => {
      if (holdsFiles(event) && --depth <= 0) {
        endDrag();
      }
    };
    const allowDrop = (event: DragEvent) => {
      if (holdsFiles(event)) {
        event.preventDefault();
      }
    };
    const takeFiles = (event: Event, data: DataTransfer | null) => {
      const files = filesIn(data);
      if (files.length && !event.defaultPrevented) {
        event.preventDefault();
        latest.current(files);
      }
    };
    const stop = new AbortController();
    const { signal } = stop;
    addEventListener('dragenter', enter, { signal });
    addEventListener('dragleave', leave, { signal });
    addEventListener('dragover', allowDrop, { signal });
    addEventListener('drop', endDrag, { signal, capture: true });
    addEventListener('drop', event => takeFiles(event, event.dataTransfer), { signal });
    addEventListener('paste', event => takeFiles(event, event.clipboardData), { signal });
    return () => stop.abort();
  }, []);

  return isOver;
}
