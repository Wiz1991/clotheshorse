// When a wash was started. People press the button of the machine first.
import { useState } from 'react';
import { DAY, HOUR } from '../../../../shared/logic.ts';
import { Input } from '../../components/ui/input.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx';
import { toTimeValue } from '../planning/plan-words.ts';
import { Fact } from './WashFacts.tsx';

const MINUTE = 6e4;
const AT_TIME = 'at';
/** Minutes ago. */
const CHOICES: [value: string, text: string][] = [
  ['0', 'Now'],
  ['30', '30 min ago'],
  ['60', '1 h ago'],
  ['120', '2 h ago'],
  ['240', '4 h ago'],
  [AT_TIME, 'Set time'],
];

/** The last time the clock said this: later than now can only have been yesterday. */
function findLastTime(clock: string) {
  const [hours, minutes] = clock.split(':').map(Number);
  const today = new Date().setHours(hours || 0, minutes || 0, 0, 0);
  return today > Date.now() ? today - DAY : today;
}

export function useStartTime() {
  const [choice, setChoice] = useState('0');
  const [clock, setClock] = useState(() => toTimeValue(Date.now() - HOUR));
  const getStartedAt = () =>
    choice === AT_TIME ? findLastTime(clock) : Date.now() - Number(choice) * MINUTE;
  const countMinutesAgo = () => {
    const minutes = Math.round((Date.now() - getStartedAt()) / MINUTE);
    return Math.min(DAY / MINUTE, Math.max(0, minutes));
  };
  return { choice, setChoice, clock, setClock, getStartedAt, countMinutesAgo };
}

export const StartTimeField = ({
  startTime: { choice, setChoice, clock, setClock },
}: {
  startTime: ReturnType<typeof useStartTime>;
}) => (
  <Fact name="Started" isSmall>
    <span className="flex items-center gap-2">
      {choice === AT_TIME && (
        <Input
          type="time"
          aria-label="Start time"
          className="h-11! w-28"
          value={clock}
          onChange={event => setClock(event.target.value)}
        />
      )}
      <Select value={choice} onValueChange={setChoice}>
        <SelectTrigger
          aria-label="Started"
          className="h-11! border-0 bg-transparent! pr-0 text-[15px]"
        >
          {/* written here, because the text the list lends it is gone before the row has closed */}
          <SelectValue>{CHOICES.find(([value]) => value === choice)?.[1]}</SelectValue>
        </SelectTrigger>
        <SelectContent align="end">
          {CHOICES.map(([value, text]) => (
            <SelectItem key={value} value={value}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </span>
  </Fact>
);
