import type { ReactNode } from 'react';
import { AnswerCard } from './AnswerCard.tsx';
import { type Message, removeMarkdown } from './conversation.ts';
import { useSubject } from './use-subject.ts';

export interface MessageBubbleProps {
  message: Message;
  /** Whether the card with this id stands under this message. */
  hasCard: (id: string) => boolean;
  /** The last one, once the answer is complete. */
  isLast: boolean;
}

/** A message and the cards under it. */
export function MessageBubble({ message, hasCard, isLast }: MessageBubbleProps) {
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
    <span className="sr-only">{isOwn ? 'You' : 'Dresser'}: </span>
    {children}
  </div>
);
