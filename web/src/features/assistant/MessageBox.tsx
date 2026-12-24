import { ArrowUp, Square } from 'lucide-react';
import type { FormEvent, KeyboardEvent, RefObject } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { sendMessage, updateAssistant, useAssistant } from './assistant-store.ts';
import { MicrophoneButton } from './MicrophoneButton.tsx';
import type { Subject } from './use-subject.ts';
import { cancelListening, canHear } from './voice.ts';

const LONGEST_MESSAGE = 2000;

export interface MessageBoxProps {
  field: RefObject<HTMLTextAreaElement | null>;
  /** An answer is being made. The button stops it. */
  isBusy: boolean;
  onStop: () => void;
  subject: Subject | null;
  isPlanning: boolean;
}

function chooseExample({ subject, isPlanning }: Pick<MessageBoxProps, 'subject' | 'isPlanning'>) {
  if (subject) {
    return subject.item ? 'A bit small now' : 'No boots';
  }
  return isPlanning ? 'Lisbon, 3 to 7 January' : "I'm wearing the grey jumper";
}

/** The field to write in, with the microphone beside it. It grows with the text. Enter sends, Shift and Enter starts a new line. */
export function MessageBox({ field, isBusy, onStop, subject, isPlanning }: MessageBoxProps) {
  const { s: state } = useApp();
  const { text, voice } = useAssistant();
  const hasMicrophone = !!canHear(state);
  const isListening = voice === 'on' || voice === 'asking';
  const isReading = voice === 'reading';

  const write = (value: string) => {
    if (voice !== 'off') {
      // somebody who types is not speaking
      cancelListening();
    }
    updateAssistant({ text: value, voiceProblem: '' });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) {
      onStop();
    } else {
      void sendMessage();
    }
  };
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!isBusy) {
        void sendMessage();
      }
    } else if (event.key === 'Escape' && isBusy) {
      // the sidebar stays open
      event.stopPropagation();
      onStop();
    }
  };
  const describePlaceholder = () => {
    if (isListening) {
      return 'Listening';
    }
    return isReading ? 'One moment' : chooseExample({ subject, isPlanning });
  };
  return (
    <form
      className="flex items-end gap-1 rounded-lg border border-input bg-background p-1 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20"
      onSubmit={submit}
    >
      <textarea
        ref={field}
        rows={1}
        aria-label="Message"
        enterKeyHint="send"
        maxLength={LONGEST_MESSAGE}
        autoComplete="off"
        value={text}
        onChange={event => write(event.target.value)}
        onKeyDown={handleKey}
        className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
        placeholder={describePlaceholder()}
      />
      {hasMicrophone && !isBusy && (
        <MicrophoneButton isListening={isListening} isReading={isReading} />
      )}
      {(isBusy || !(hasMicrophone && isListening)) && (
        <SubmitButton
          isStop={isBusy}
          isDisabled={!isBusy && (!text.trim() || (hasMicrophone && isReading))}
        />
      )}
    </form>
  );
}

/** Sends, or stops the answer. One button for both, so that it keeps the focus. */
const SubmitButton = ({ isStop, isDisabled }: { isStop: boolean; isDisabled: boolean }) => (
  <Button
    type="submit"
    size="icon"
    className="size-11 pointer-fine:size-11"
    aria-label={isStop ? 'Stop' : 'Send'}
    title={isStop ? 'Stop' : 'Send'}
    disabled={isDisabled}
  >
    {isStop ? (
      <Square size={14} fill="currentColor" strokeWidth={0} />
    ) : (
      <ArrowUp size={20} strokeWidth={1.5} />
    )}
  </Button>
);
