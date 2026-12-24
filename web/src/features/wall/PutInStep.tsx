import { clsx } from 'clsx';
import type { Item } from '../../../../shared/types.ts';
import type { Wash } from '../../../../shared/washing.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Checkbox } from '../../components/ui/checkbox.tsx';
import { soon } from '../../lib/words.ts';
import type { Due } from '../laundry/loads.ts';
import { TICK_BOX } from '../planning/control-classes.ts';
import { isDueSoon } from '../planning/plan-words.ts';
import { LoadStep, LoadWarning } from './LoadStep.tsx';
import type { LoadChoice } from './use-load-choice.ts';

const roundKilos = (kilos: number) => String(Math.round(kilos * 10) / 10);

/** "3.2 of 5 kg, too full". */
function describeWeight({ kg, set }: Wash) {
  const limit = set?.max;
  if (!limit) {
    return undefined;
  }
  const isTooFull = kg > limit + 0.01;
  return `${roundKilos(kg)} of ${roundKilos(limit)} kg${isTooFull ? ', too full' : ''}`;
}

interface PutInStepProps {
  load: Wash;
  due: Map<string, Due>;
  choice: LoadChoice;
}

/** The pieces, each with a tick, and which ones better stay out. */
export function PutInStep({ load, due, choice }: PutInStepProps) {
  const { wash, items, now, isIn, setIsIn, leaveOut } = choice;
  const describe = (item: Item) => {
    if (wash.because?.id === item.id) {
      return `Max ${wash.temp}°`;
    }
    const deadline = due.get(item.id);
    return deadline ? `By ${soon(deadline.by)}` : item.colour;
  };
  const isUrgent = (item: Item) => {
    const deadline = due.get(item.id);
    return !!deadline && isDueSoon(deadline.by, now);
  };
  const renderLeaveOut = (some: Item[]) =>
    some.length < items.length && (
      <Button variant="outline" size="lg" onClick={() => leaveOut(some)}>
        Leave out
      </Button>
    );
  return (
    <LoadStep
      icon="basket"
      title={wash.k === 'clean' ? 'Drop off' : 'Put in'}
      note={items.length > 0 ? describeWeight(wash) : undefined}
    >
      <ul className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 md:grid-cols-3">
        {load.items.map(item => (
          <TickedGarment
            key={item.id}
            item={item}
            isIn={isIn(item)}
            onChange={value => setIsIn(item, value)}
            note={describe(item)}
            isUrgent={isUrgent(item)}
          />
        ))}
      </ul>
      {wash.dye.length > 0 && (
        <LoadWarning items={wash.dye} button={renderLeaveOut(wash.dye)}>
          Colours may run
        </LoadWarning>
      )}
      {!!wash.cls && wash.blind.length > 0 && (
        <LoadWarning items={wash.blind} button={renderLeaveOut(wash.blind)}>
          No care label
        </LoadWarning>
      )}
    </LoadStep>
  );
}

/** The tick lies on a photo, so it has the same colours in the dark. */
const TICK_ON_PHOTO =
  'absolute! top-1.5 left-1.5 border-neutral-500! bg-white! data-[state=checked]:border-neutral-900! data-[state=checked]:bg-neutral-900! data-[state=checked]:text-white!';

interface TickedGarmentProps {
  item: Item;
  isIn: boolean;
  onChange: (isIn: boolean) => void;
  note?: string;
  isUrgent: boolean;
}

/** A piece with a tick. Without it the piece stays in the laundry for another time. */
const TickedGarment = ({ item, isIn, onChange, note, isUrgent }: TickedGarmentProps) => (
  <li className="min-w-0">
    <label className="block cursor-pointer">
      <span className="relative block aspect-[4/5] bg-tile">
        <GarmentPicture
          item={item}
          width={240}
          alt=""
          className={clsx(
            'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0',
            !isIn && 'opacity-40',
          )}
        />
        <Checkbox
          className={`${TICK_BOX} ${TICK_ON_PHOTO}`}
          checked={isIn}
          onCheckedChange={value => onChange(!!value)}
        />
      </span>
      <span className="mt-1 block truncate text-base font-normal">{item.name}</span>
    </label>
    <span
      className={clsx(
        'block truncate text-sm',
        isUrgent ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {isIn ? note : 'Stays'}
    </span>
  </li>
);
