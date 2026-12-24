// The packing list as text, for paper and for the clipboard.
import { pieces, SLOT_NAMES, slot, type TripDay } from '../../../../shared/logic.ts';
import type { Item, Trip } from '../../../../shared/types.ts';
import { date } from '../../lib/words.ts';
import { formatDateSpan, formatWeather, nameInSentence } from './plan-words.ts';
import { getBasicId, type Suitcase } from './suitcase.ts';
import { nameTripDay } from './trip-words.ts';

export interface ListGroup {
  name: string;
  lines: { id: string; text: string }[];
}

/** "Oxford shirt, white, Uniqlo". The colour only when the name does not say it. */
function describeItem({ name, colour, brand }: Item) {
  const isColourInName = name.toLowerCase().includes((colour ?? '').toLowerCase());
  return [name, !isColourInName && colour.toLowerCase(), brand].filter(Boolean).join(', ');
}

/** One group for each kind of garment, and the basics last. */
export function groupSuitcase({ items, basics }: Suitcase): ListGroup[] {
  const garments = [...Map.groupBy(items, slot)].map(([kind, group]) => ({
    name: SLOT_NAMES[kind],
    lines: group.map(item => ({ id: item.id, text: describeItem(item) })),
  }));
  const basicLines = basics.map(basic => ({ id: getBasicId(basic.what), text: basic.name }));
  return [...garments, { name: 'Basics', lines: basicLines }];
}

export const describeOutfit = ({ outfit }: TripDay) =>
  outfit ? pieces(outfit.o).map(nameInSentence).join(', ') : 'No outfit';

export function writeTripAsText(trip: Trip, suitcase: Suitcase) {
  const { temp, rain } = trip;
  const weather = temp === undefined ? '' : `, ${formatWeather({ temp, rain })}`;
  const groups = groupSuitcase(suitcase).flatMap(({ name, lines }) => [
    name,
    ...lines.map(({ id, text }) => `[${suitcase.tickedIds.has(id) ? 'x' : ' '}] ${text}`),
    '',
  ]);
  const days = suitcase.packing.days.map(
    day => `${date(day.at)}, ${nameTripDay(trip, day).toLowerCase()}: ${describeOutfit(day)}`,
  );
  const title = `${trip.place}, ${formatDateSpan(trip.from, trip.days)}${weather}`;
  return [title, '', ...groups, 'Days', ...days].join('\n');
}
