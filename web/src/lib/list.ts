// A list that is saved as a whole. Two quick taps both count: the second starts from the first, not from what the server said last.
import { useRef, useState } from 'react';
export function useList<T>(saved: T[], send: (l: T[], text: string) => Promise<unknown>): [T[], (f: (l: T[]) => T[], text?: string) => void] {
  const [mine, set] = useState<T[] | null>(null), last = useRef(saved), n = useRef(0), line = useRef<Promise<unknown>>(Promise.resolve()); if (!mine) last.current = saved;
  return [mine ?? saved, (f, text = 'Saved') => { const l = last.current = f(last.current), k = ++n.current; set(l); line.current = line.current.then(() => send(l, text)).catch(() => {}).finally(() => { if (k === n.current) set(null); }); /* one after the other, or a slow connection could bring the older list last; what was refused is as it was before */ }];
}
