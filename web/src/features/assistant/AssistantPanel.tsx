import { type RefObject, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { AboutLabel } from './AboutLabel.tsx';
import { setMessageField, updateAssistant, useAssistant } from './assistant-store.ts';
import { Conversation, WorkingStep } from './Conversation.tsx';
import { stopAnswer } from './conversation.ts';
import { ExampleList } from './ExampleList.tsx';
import { type Example, listExamples } from './examples.ts';
import { MessageBox } from './MessageBox.tsx';
import { MessageBubble } from './MessageBubble.tsx';
import { NoAnswer } from './NoAnswer.tsx';
import { PanelHeader } from './PanelHeader.tsx';
import { useConversation } from './use-conversation.ts';
import { useSubject } from './use-subject.ts';

/** The field takes the focus when the sidebar opens, unless somebody speaks: then the keyboard stays away. */
function useMessageField(field: RefObject<HTMLTextAreaElement | null>) {
  const { voice } = useAssistant();
  useEffect(() => {
    setMessageField(field.current);
    if (voice === 'off') {
      field.current?.focus({ preventScroll: true });
    }
    return () => setMessageField(null);
  }, []);
}

interface AssistantPanelProps {
  close: () => void;
  /** Opened on Plan or on a trip. */
  isPlanning: boolean;
}

export function AssistantPanel({ close, isPlanning }: AssistantPanelProps) {
  const { s: state } = useApp();
  return canDo(state, 'read') ? (
    <TalkPanel close={close} isPlanning={isPlanning} />
  ) : (
    <>
      <PanelHeader canClear={false} close={close} />
      {/* takes the focus, so that Escape closes it */}
      <p ref={note => note?.focus()} tabIndex={-1} className="p-4 text-sm outline-none">
        Not set up on this server. The assistant needs an AI key.
      </p>
    </>
  );
}

function TalkPanel({ close, isPlanning }: AssistantPanelProps) {
  const { s: state } = useApp();
  const { step, voiceProblem, about } = useAssistant();
  const conversation = useConversation();
  const { messages, isBusy, error } = conversation;
  const subject = useSubject(about);
  const examples = useMemo(() => listExamples(state, isPlanning), [state, isPlanning]);
  const field = useRef<HTMLTextAreaElement>(null);
  useMessageField(field);

  const chooseExample = (example: Example) => {
    updateAssistant({ about: example.about, text: example.text });
    field.current?.focus();
  };
  return (
    <>
      <PanelHeader canClear={messages.length > 0} close={close} />
      <Conversation
        isBusy={isBusy}
        ownCount={messages.filter(message => message.role === 'user').length}
      >
        {conversation.isEmpty && <ExampleList examples={examples} onChoose={chooseExample} />}
        {messages.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            hasCard={id => conversation.cardPlaces.get(id) === index}
            isLast={!isBusy && index === messages.length - 1}
          />
        ))}
        {conversation.isWaiting && <WorkingStep>{step || 'Working'}</WorkingStep>}
        {(error || conversation.hasNoAnswer) && <NoAnswer error={error} />}
      </Conversation>
      <div className="px-4 py-2 lg:pb-4 max-lg:pb-[max(.5rem,env(safe-area-inset-bottom,0px))] [.typing_&]:max-lg:pb-2">
        {subject && <AboutLabel subject={subject} />}
        {voiceProblem && (
          <p className="mb-2 text-sm text-destructive" role="alert">
            {voiceProblem}
          </p>
        )}
        <MessageBox
          field={field}
          isBusy={isBusy}
          onStop={() => void stopAnswer()}
          subject={subject}
          isPlanning={isPlanning}
        />
      </div>
    </>
  );
}
