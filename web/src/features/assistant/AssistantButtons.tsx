// The ways into the assistant, on every screen. It is always the same sidebar. The conversation behind it is loaded once the page stands.
import { MessageCircle, Mic } from 'lucide-react';
import { Suspense, useEffect, useLayoutEffect } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { loadLater } from '../../lib/load-later.ts';
import { useRoute } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { closeAssistant, followHistory, openAssistant, useAssistant } from './assistant-store.ts';
import { canHear } from './voice.ts';

/** The first page has loaded by then. */
const LOAD_AFTER = 1500;

const AssistantSidebar = loadLater(() => import('./AssistantSidebar.tsx'), 'AssistantSidebar');

/** Once in the app, next to the screens. */
export function AssistantHost() {
  const { isOpen, takesRoom } = useAssistant();
  useEffect(() => {
    const timer = setTimeout(AssistantSidebar.load, LOAD_AFTER);
    const stopFollowing = followHistory();
    return () => {
      clearTimeout(timer);
      stopFollowing();
    };
  }, []);
  // on a large screen the page makes room, so that what changes can be seen: in the same moment as its columns change
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('beside', takesRoom);
    return () => document.documentElement.classList.remove('beside');
  }, [takesRoom]);
  return isOpen ? (
    <Suspense>
      <AssistantSidebar />
    </Suspense>
  ) : null;
}

/** On the page of a garment or a trip it is about that one. */
function usePageSubject() {
  const { name, id } = useRoute();
  return name === 'item' || name === 'trip' ? id : undefined;
}

/** From a tablet on, at the top of every page: it opens the sidebar. Another press closes it. */
export function AssistantButton() {
  const { isOpen } = useAssistant();
  const about = usePageSubject();
  return (
    <Button
      type="button"
      variant="outline"
      aria-expanded={isOpen}
      className="mr-1 h-10! gap-1.5 px-3 max-sm:hidden pointer-coarse:h-11!"
      onClick={() => (isOpen ? closeAssistant() : openAssistant({ about }))}
    >
      <MessageCircle size={18} strokeWidth={1.5} />
      Assistant
    </Button>
  );
}

/** On a phone, under the thumb: the middle of the bar at the bottom. It listens at once where it can, and otherwise the keyboard opens. */
export function AssistantTab() {
  const { s: state } = useApp();
  const { isOpen } = useAssistant();
  const about = usePageSubject();
  const hasMicrophone = !!canHear(state);
  const Drawn = hasMicrophone ? Mic : MessageCircle;
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => openAssistant({ about, talk: hasMicrophone })}
      aria-label="Assistant"
      className="group hit-x grid flex-1 place-items-center [-webkit-tap-highlight-color:transparent] sm:hidden"
    >
      <span className="grid size-12 place-items-center rounded-full border bg-secondary transition-[scale] duration-(--snap-time) ease-(--snap) group-active:scale-90 group-active:duration-75">
        <Drawn size={22} strokeWidth={1.5} aria-hidden="true" />
      </span>
    </button>
  );
}
