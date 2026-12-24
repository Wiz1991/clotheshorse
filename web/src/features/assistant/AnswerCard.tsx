// What stands under an answer: a trip with its days, an event with its outfit, garments, what was done with a way back, and "Which one?" with pictures to tap.
import type { ChatCard } from '../../../../shared/types.ts';
import { AskCard } from './AskCard.tsx';
import { ChoicesCard } from './ChoicesCard.tsx';
import type { Message } from './conversation.ts';
import { DoneCard } from './DoneCard.tsx';
import { DraftCard } from './DraftCard.tsx';
import { GarmentsCard, LooksCard } from './GarmentsCard.tsx';
import { PlanCard } from './PlanCard.tsx';
import { TripCard } from './TripCard.tsx';
import { WashCard } from './WashCard.tsx';

export interface AnswerCardProps {
  part: Message['parts'][number];
  /** It belongs to the last message, so its buttons still answer something. */
  isLast: boolean;
}

export function AnswerCard({ part, isLast }: AnswerCardProps) {
  switch (part.type) {
    case 'data-done':
      return <DoneCard done={part.data} />;
    case 'data-ask':
      return <AskCard ask={part.data} />;
    case 'data-card':
      return <SubjectCard card={part.data} isLast={isLast} />;
    default:
      return null;
  }
}

function SubjectCard({ card, isLast }: { card: ChatCard; isLast: boolean }) {
  switch (card.kind) {
    case 'choices':
      return <ChoicesCard questions={card.questions} isOpen={isLast} />;
    case 'wash':
      return <WashCard ids={card.ids} />;
    case 'trip':
      return <TripCard id={card.id} />;
    case 'plan':
      return <PlanCard id={card.id} />;
    case 'items':
      return <GarmentsCard ids={card.ids} />;
    case 'looks':
      return <LooksCard looks={card.looks} />;
    default:
      return <DraftCard id={card.id} />;
  }
}
