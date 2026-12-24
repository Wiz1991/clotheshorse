// Is there room for two columns? On a laptop and a landscape tablet yes, unless the assistant stands beside the page and takes the second one.
import { useEffect, useState } from 'react';
import { useTalk } from '../ui/chat/store.ts';

export function useWide(): boolean {
  const { open } = useTalk(), [w, set] = useState(innerWidth); useEffect(() => { const f = () => set(innerWidth); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return w >= (open ? 1480 : 1024);
}
