import { useChat } from '@ai-sdk/react';
import { type ReactNode, type RefObject, useEffect, useMemo, useRef } from 'react';
import { GarmentThumb } from '../../components/GarmentThumb.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { AnswerCard } from './AnswerCard.tsx';
import { sendMessage, setMessageField, updateAssistant, useAssistant } from './assistant-store.ts';
import { Conversation, WorkingStep } from './Conversation.tsx';
import { getChat, loadConversation, type Message, stopAnswer, tryAgain } from './conversation.ts';
import { type Example, listExamples } from './examples.ts';
import { MessageBox } from './MessageBox.tsx';
import { PanelHeader } from './PanelHeader.tsx';
import { removeMarkdown } from './plain-text.ts';
import { TalkBar } from './TalkBar.tsx';
import { beginAnswer, endAnswer, followAnswer } from './talk.ts';
import { type Subject, useSubject } from './use-subject.ts';

/** A phone that wakes up needs a moment until it is online again. */
const WAKE_UP_TIME = 600;

/** Brings an answer that was finished while the phone was asleep. */
function useFreshConversation() {
  useEffect(() => {
    void loadConversation();
    let timer = 0;
    const reload = () => {
      if (!document.hidden) {
        timer = window.setTimeout(loadConversation, WAKE_UP_TIME);
      }
    };
    document.addEventListener('visibilitychange', reload);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', reload);
    };
  }, []);
}

const hasWords = (message: Message) =>
  message.parts.some(part => part.type === 'text' && part.text);

/** A card stands once, under the last answer about it: the index of that message, by the id of the card. */
function findCardPlaces(messages: Message[]) {
  const places = new Map<string, number>();
  for (const [index, message] of messages.entries()) {
    for (const part of message.parts) {
      if (part.type === 'data-card') {
        places.set(part.data.id, index);
      }
    }
  }
  return places;
}

function useConversation() {
  const { isLoaded } = useAssistant();
  const { messages, status, error } = useChat<Message>({
    chat: getChat(),
    // what was said before comes first
    resume: isLoaded,
    throttle: 50,
  });
  useFreshConversation();
  const isBusy = status === 'submitted' || status === 'streaming';
  const last = messages.at(-1);
  const isAnswering = last?.role === 'assistant' && hasWords(last);
  /** Stopped before a word was said. */
  const isUnanswered =
    !!last && (last.role === 'user' || !last.parts.some(part => part.type !== 'text' || part.text));
  return {
    messages,
    error,
    isBusy,
    isWaiting: isBusy && !isAnswering,
    hasNoAnswer: !isBusy && !error && isLoaded && isUnanswered,
    isEmpty: isLoaded && !messages.length && !isBusy,
    cardPlaces: findCardPlaces(messages),
  };
}

interface MessageBubbleProps {
  message: Message;
  /** Whether the card with this id stands under this message. */
  hasCard: (id: string) => boolean;
  /** The last one, once the answer is complete. */
  isLast: boolean;
}

/** A message and the cards under it. */
function MessageBubble({ message, hasCard, isLast }: MessageBubbleProps) {
  const isOwn = message.role === 'user';
  const subject = useSubject(isOwn ? message.metadata?.about : undefined);
  const text = message.parts
    .flatMap(part => (part.type === 'text' && part.text.trim() ? [removeMarkdown(part.text)] : []))
    .join('\n');
  const cards = message.parts.flatMap(part => {
    const isShown =
      part.type === 'data-done' ||
      part.type === 'data-ask' ||
      (part.type === 'data-card' && hasCard(part.data.id));
    return isShown ? [part] : [];
  });
  if (!text && !cards.length) {
    return null;
  }
  return (
    <Bubble isOwn={isOwn}>
      {subject && <span className="block text-[13px] text-muted-foreground">{subject.name}</span>}
      {text && (isOwn ? text : <p className="whitespace-pre-line">{text}</p>)}
      {cards.map(part => (
        <AnswerCard key={part.type + part.data.id} part={part} isLast={isLast} />
      ))}
    </Bubble>
  );
}

const OWN_BUBBLE =
  'ml-auto max-w-[85%] rounded-lg bg-muted px-4 py-2.5 text-[15px] break-words whitespace-pre-wrap';
const ANSWER = 'grid max-w-full gap-3 text-[15px] break-words';

/** `data-mine` marks the questions, so that the conversation can scroll to them. */
const Bubble = ({ isOwn, children }: { isOwn: boolean; children: ReactNode }) => (
  <div data-mine={isOwn || undefined} className={isOwn ? OWN_BUBBLE : ANSWER}>
    <span className="sr-only">{isOwn ? 'You' : 'Komoda'}: </span>
    {children}
  </div>
);

/** What the next message is about, over the field to write in. */
const AboutLabel = ({ subject: { name, item } }: { subject: Subject }) => (
  <p className="mb-2 flex w-fit max-w-full items-center rounded-md border text-sm">
    {item && <GarmentThumb item={item} className="ml-1 h-9 w-7 p-px" />}
    <span className="truncate py-1.5 pl-3">{name}</span>
    <button
      type="button"
      aria-label={`Not about ${name}`}
      title="Remove"
      className="grid size-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9"
      onClick={() => updateAssistant({ about: undefined })}
    >
      <Icon name="close" size={14} />
    </button>
  </p>
);

interface ExampleListProps {
  examples: Example[];
  onChoose: (example: Example) => void;
}

/** Shown before anything was said. A tap writes it in the field. */
const ExampleList = ({ examples, onChoose }: ExampleListProps) => (
  <ul className="grid justify-items-start gap-2" aria-label="Examples">
    {examples.map(example => (
      <li key={`${example.text}${example.name}`} className="max-w-full">
        <button
          type="button"
          onClick={() => onChoose(example)}
          className="min-h-11 rounded-md border px-4 py-2 text-left text-sm hover:bg-accent"
        >
          {example.name && <span className="text-muted-foreground">{example.name} </span>}
          {example.text}
        </button>
      </li>
    ))}
  </ul>
);

/** With `error` it went wrong; without, it was stopped before a word was said. */
const NoAnswer = ({ error }: { error?: Error }) => (
  <div
    className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
    role={error ? 'alert' : undefined}
  >
    <span className={error ? 'text-destructive' : 'text-muted-foreground'}>
      {error ? error.message : 'No answer'}
    </span>
    <Button variant="outline" size="sm" onClick={() => void tryAgain()}>
      <Icon name="refresh" />
      Try again
    </Button>
  </div>
);

/** The field takes the focus when the sidebar opens, unless somebody speaks: then the keyboard stays away. */
function useMessageField(field: RefObject<HTMLTextAreaElement | null>) {
  const { voice, isTalking } = useAssistant();
  useEffect(() => {
    setMessageField(field.current);
    if (voice === 'off' && !isTalking) {
      field.current?.focus({ preventScroll: true });
    }
    return () => setMessageField(null);
  }, []);
}

const wordsOf = (message?: Message) =>
  message?.role === 'assistant'
    ? message.parts.flatMap(part => (part.type === 'text' ? [part.text] : [])).join('\n')
    : '';

/** While somebody talks with it, every answer is read out as it arrives. */
function useSpokenAnswer(messages: Message[], isBusy: boolean, error?: Error) {
  const { isTalking } = useAssistant();
  const isFollowed = useRef(false);
  useEffect(() => {
    if (isTalking && isBusy) {
      if (!isFollowed.current) {
        isFollowed.current = true;
        beginAnswer();
      }
      followAnswer(wordsOf(messages.at(-1)));
    } else if (isFollowed.current) {
      isFollowed.current = false;
      // the last words can be ahead of what is drawn
      void endAnswer(wordsOf(getChat().messages.at(-1)), error?.message);
    }
  }, [isTalking, isBusy, messages, error]);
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
  const { step, voiceProblem, about, isTalking } = useAssistant();
  const conversation = useConversation();
  const { messages, isBusy, error } = conversation;
  useSpokenAnswer(messages, isBusy, error);
  const subject = useSubject(about);
  const examples = useMemo(() => listExamples(state, isPlanning), [state, isPlanning]);
  const field = useRef<HTMLTextAreaElement>(null);
  useMessageField(field);

  const chooseExample = (example: Example) => {
    updateAssistant({ about: example.about, text: example.text });
    if (isTalking) {
      void sendMessage();
    } else {
      field.current?.focus();
    }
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
        {isTalking && <TalkBar />}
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
