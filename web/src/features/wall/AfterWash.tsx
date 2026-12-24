import {
  IRON,
  ironing,
  minutesText,
  type Tumble,
  tumbleText,
  type Wash,
} from '../../../../shared/washing.ts';
import { LoadPart, LoadStep } from './LoadStep.tsx';

/** How long it takes, and which turn of the dryer it is. */
function describeTurn({ programme }: Tumble, index: number, count: number) {
  if (!programme) {
    return undefined;
  }
  const duration = programme.minutes && minutesText(programme.minutes);
  return [duration, count > 1 && `${index + 1} of ${count}`].filter(Boolean).join(', ');
}

/** How warm the iron may be, as the sign of the care label. */
const IRON_SIGNS = { 0: 'noiron', 1: 'cool', 2: 'medium' } as const;

/** What goes in the dryer on which programme, what hangs, what lies flat, and what to iron how hot. */
export function AfterWash({ wash }: { wash: Wash }) {
  if (wash.k === 'clean' || wash.k === 'wipe' || !wash.items.length) {
    return null;
  }
  const { tumble, hang, flat } = wash;
  const ironed = ironing(wash.items);
  return (
    <>
      <LoadStep icon="dry" title="Dry">
        {tumble.map((turn, index) => (
          <LoadPart
            key={index}
            sign={turn.heat > 1 ? 'normal' : 'low'}
            title={turn.programme?.name ?? tumbleText(turn)}
            detail={describeTurn(turn, index, tumble.length)}
            isUnsure={!!turn.programme?.unsure.some(what => what !== 'name')}
            items={turn.items}
          />
        ))}
        {hang.length > 0 && <LoadPart sign="hang" title="Hang" items={hang} />}
        {flat.length > 0 && <LoadPart sign="flat" title="Lay flat" items={flat} />}
      </LoadStep>
      {ironed.length > 0 && (
        <LoadStep icon="iron" title="Iron">
          {ironed.map(({ heat, items }) => (
            <LoadPart key={heat} sign={IRON_SIGNS[heat]} title={IRON[heat]} items={items} />
          ))}
        </LoadStep>
      )}
    </>
  );
}
