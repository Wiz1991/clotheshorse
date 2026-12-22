// The assistant for every screen: <AssistantButton> in the bar at the top, openAssistant() to open it from anywhere else. It is always the same sidebar. The conversation behind it is loaded once the page stands.
import { lazy, Suspense, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { useRoute } from '../../lib/route.ts';
import { Button } from '../shadcn/button.tsx';
import { closeAssistant, followHistory, openAssistant, useTalk } from './store.ts';
export { closeAssistant, openAssistant, type Context } from './store.ts';

const load = () => import('./Assistant.tsx'), Assistant = lazy(async () => ({ default: (await load()).Assistant }));
/** Once in the app, next to the screens. */
export function AssistantHost() { const { open } = useTalk(); useEffect(() => { const t = setTimeout(load, 1500), off = followHistory(); return () => { clearTimeout(t); off(); }; }, []); return open ? <Suspense><Assistant /></Suspense> : null; }
/** The one way in, at the top of every page: it opens the sidebar. On the page of a garment or a trip it is about that one. Another press closes it. */
export function AssistantButton() { const at = useRoute(), { open } = useTalk(), about = at.name === 'item' || at.name === 'trip' ? at.id : undefined; return <Button type="button" variant="outline" aria-expanded={open} className="mr-1 h-10! gap-1.5 px-3 max-[359px]:mr-0 max-[359px]:px-2.5 pointer-coarse:h-11!" onClick={() => open ? closeAssistant() : openAssistant({ about })}><MessageCircle size={18} strokeWidth={1.5} />Assistant</Button>; }
