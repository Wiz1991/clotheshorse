// The assistant for every screen: <AssistantButton> in the bar at the top, <AssistantTab> in the middle of the bar at the bottom of a phone, openAssistant() to open it from anywhere else. It is always the same sidebar. The conversation behind it is loaded once the page stands.
import { lazy, Suspense, useEffect } from 'react';
import { MessageCircle, Mic } from 'lucide-react';
import { useApp } from '../../lib/store.tsx';
import { useRoute } from '../../lib/route.ts';
import { Button } from '../shadcn/button.tsx';
import { closeAssistant, followHistory, openAssistant, useTalk } from './store.ts';
import { canHear } from './voice.ts';
export { closeAssistant, openAssistant, type Context } from './store.ts';

const load = () => import('./Assistant.tsx'), Assistant = lazy(async () => ({ default: (await load()).Assistant }));
/** Once in the app, next to the screens. */
export function AssistantHost() { const { open } = useTalk(); useEffect(() => { const t = setTimeout(load, 1500), off = followHistory(); return () => { clearTimeout(t); off(); }; }, []); return open ? <Suspense><Assistant /></Suspense> : null; }
/** On the page of a garment or a trip it is about that one. */
const useAbout = () => { const at = useRoute(); return at.name === 'item' || at.name === 'trip' ? at.id : undefined; };
/** From a tablet on, at the top of every page: it opens the sidebar. Another press closes it. */
export function AssistantButton() { const { open } = useTalk(), about = useAbout(); return <Button type="button" variant="outline" aria-expanded={open} className="mr-1 h-10! gap-1.5 px-3 max-sm:hidden pointer-coarse:h-11!" onClick={() => open ? closeAssistant() : openAssistant({ about })}><MessageCircle size={18} strokeWidth={1.5} />Assistant</Button>; }
/** On a phone, under the thumb. It listens at once where it can, and otherwise the keyboard opens. */
export function AssistantTab() { const { s } = useApp(), { open } = useTalk(), about = useAbout(), ear = canHear(s), I = ear ? Mic : MessageCircle; return <button type="button" aria-expanded={open} onClick={() => openAssistant({ about, talk: !!ear })} className="hit-x flex flex-1 flex-col items-center justify-center gap-0.5 pt-2 pb-1.5 text-[11px] text-muted-foreground hover:text-foreground sm:hidden"><I size={22} strokeWidth={1.5} aria-hidden="true" />Assistant</button>; }
