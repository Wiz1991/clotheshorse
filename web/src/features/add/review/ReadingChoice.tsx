import type { Either, Item } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';

type Field = Either['k'];

const QUESTIONS: Record<Field, string> = {
  comp: 'Which material?',
  care: 'Which wash?',
  size: 'Which size?',
  code: 'Which number?',
  brand: 'Which brand?',
};

/** What a field says, as something that can be compared. */
function getReading(field: Field, item: Partial<Item>) {
  if (field === 'comp') {
    const parts = (item.comp ?? []).map(({ pct, fibre }) => pct + fibre);
    return parts.sort().join();
  }
  return field === 'care' ? `${item.care?.wash} ${item.care?.temp ?? ''}` : item[field];
}

export interface ReadingChoiceProps {
  choice: Either;
  item: Partial<Item>;
  onPick: (change: Partial<Item>) => void;
}

/** A fact of the label that was read in two ways: a tap on the right one answers it. */
export function ReadingChoice({ choice, item, onPick }: ReadingChoiceProps) {
  const { k: field, options } = choice;
  const isAnswered = item.src?.[field] === 'you';
  const question = QUESTIONS[field];
  return (
    <div role="group" aria-label={question} className="grid gap-2 text-sm">
      <p className="flex gap-2">
        <span className="mt-0.5">
          <StateIcon state={isAnswered ? 'ok' : 'warn'} />
        </span>
        {question}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map(option => {
          const isPicked = isAnswered && getReading(field, option.item) === getReading(field, item);
          return (
            <Button
              type="button"
              key={option.text}
              size="sm"
              variant={isPicked ? 'default' : 'outline'}
              aria-pressed={isPicked}
              className="h-auto min-h-11 max-w-full shrink py-1.5 text-left font-normal whitespace-normal pointer-fine:min-h-9"
              onClick={() => onPick({ ...option.item, src: { [field]: 'you' } })}
            >
              {option.text}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
