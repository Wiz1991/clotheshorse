import { LoaderCircle, Mic, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../lib/cn.ts';
import { onLevel, toggleListening } from './voice.ts';

/** How much the ring grows with the loudest voice. */
const RING_GROWTH = 0.45;

export interface MicrophoneButtonProps {
  isListening: boolean;
  /** Finding out what was said. */
  isReading: boolean;
}

/** While it listens a ring moves with the voice, so it is plain that it hears something. */
export function MicrophoneButton({ isListening, isReading }: MicrophoneButtonProps) {
  const ring = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!isListening) {
      return;
    }
    return onLevel(level => {
      if (ring.current) {
        ring.current.style.transform = `scale(${1 + level * RING_GROWTH})`;
      }
    });
  }, [isListening]);
  return (
    <span className="relative grid size-11 shrink-0 place-items-center">
      {isListening && (
        <span
          ref={ring}
          aria-hidden="true"
          className="absolute inset-1 rounded-full bg-destructive/20 transition-transform duration-75"
        />
      )}
      <Button
        type="button"
        variant={isListening ? 'default' : 'ghost'}
        size="icon"
        className={cn(
          'relative size-11 pointer-fine:size-11',
          isListening &&
            'size-9 rounded-full bg-destructive text-white hover:bg-destructive pointer-fine:size-9 dark:text-black',
        )}
        aria-label={isListening ? 'Stop listening' : 'Speak'}
        aria-pressed={isListening}
        title={isListening ? 'Stop' : 'Speak'}
        disabled={isReading}
        onClick={() => void toggleListening()}
      >
        <MicrophoneIcon isListening={isListening} isReading={isReading} />
      </Button>
    </span>
  );
}

function MicrophoneIcon({ isListening, isReading }: MicrophoneButtonProps) {
  if (isReading) {
    return <LoaderCircle size={18} strokeWidth={1.5} className="animate-spin" />;
  }
  return isListening ? (
    <Square size={12} fill="currentColor" strokeWidth={0} />
  ) : (
    <Mic size={20} strokeWidth={1.5} />
  );
}
