// A conversation out loud, in the place of the field to write in. One button that is found without looking, and the hanger on it, which shows what is going on: it swings with your voice, slowly while it works, and lightly while it speaks.
import { useEffect, useRef } from 'react';
import { Logo } from '../../components/Logo.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { cn } from '../../lib/cn.ts';
import { isCalm } from '../../lib/motion/play.ts';
import { useScreenAwake } from '../../lib/use-screen-awake.ts';
import { focusMessageField, useAssistant } from './assistant-store.ts';
import { endTalk, interrupt } from './talk.ts';
import { onLevel } from './voice.ts';

type Phase = 'listening' | 'working' | 'speaking';
const WORDS: Record<Phase, { state: string; tap: string }> = {
  listening: { state: 'Listening', tap: 'Send' },
  working: { state: 'One moment', tap: 'Interrupt' },
  speaking: { state: 'Speaking', tap: 'Interrupt' },
};

function usePhase(): Phase {
  const { voice, isSpeaking } = useAssistant();
  if (voice === 'on' || voice === 'asking') {
    return 'listening';
  }
  return isSpeaking ? 'speaking' : 'working';
}

/** Degrees at the loudest, to each side. */
const WIDEST_SWING = 24;
/** ms for one way. */
const SWING_TIME = 260;

function Hanger({ phase }: { phase: Phase }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (phase !== 'listening' || isCalm()) {
      return;
    }
    const stop = onLevel(level => {
      const side = Math.sin((performance.now() / SWING_TIME) * Math.PI);
      if (box.current) {
        box.current.style.rotate = `${side * level * WIDEST_SWING}deg`;
      }
    });
    return () => {
      stop();
      if (box.current) {
        box.current.style.rotate = '';
      }
    };
  }, [phase]);
  return (
    <span
      ref={box}
      className={cn(
        // it hangs by its hook
        'origin-top transition-[rotate] duration-150',
        phase === 'working' && 'animate-swing-slow',
        phase === 'speaking' && 'animate-swing',
      )}
    >
      <Logo size={36} />
    </span>
  );
}

export function TalkBar() {
  const phase = usePhase();
  // a phone that locks itself stops listening
  useScreenAwake();
  const { state, tap } = WORDS[phase];
  return (
    <div className="flex items-center gap-1">
      <IconButton icon="close" label="Stop talking" onClick={() => endTalk()} />
      <button
        type="button"
        aria-label={tap}
        title={tap}
        onClick={interrupt}
        className={cn(
          'press flex h-24 min-w-0 flex-1 items-center justify-center gap-4 rounded-lg border text-base [-webkit-tap-highlight-color:transparent]',
          phase === 'listening' && 'border-foreground bg-foreground text-background',
        )}
      >
        <Hanger phase={phase} />
        <span className="min-w-24 text-left" role="status">
          {state}
        </span>
      </button>
      <IconButton
        icon="keyboard"
        label="Write"
        onClick={() => {
          endTalk();
          focusMessageField();
        }}
      />
    </div>
  );
}
