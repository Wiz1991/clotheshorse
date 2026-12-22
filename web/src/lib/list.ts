// A list that is saved as a whole. Two quick taps both count: the second starts from the first, not from what the server said last.
import { useRef, useState } from 'react';
export function useList<T>(saved: T[], send: (l: T[], text: string) => Promise<unknown>): [T[], (f: (l: T[]) => T[], text?: string) => void] {
  const [mine, set] = useState<T[] | null>(null), last = useRef(saved), n = useRef(0); if (!mine) last.current = saved;
  return [mine ?? saved, (f, text = 'Saved') => { const l = last.current = f(last.current), k = ++n.current; set(l); void send(l, text).finally(() => { if (k === n.current) set(null); }); /* what was refused is as it was before */ }];
}
