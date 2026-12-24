// What a wash asks for, in a few words: the setting, the dryer, and how each piece is prepared, dried and ironed.
import type { Item } from '../../../../shared/types.ts';
import { degrees, ironing, selectOf, tumbleText, type Wash } from '../../../../shared/washing.ts';
import { keepTimesTogether } from '../planning/load-words.ts';

/** One line of what is known: "Inside out, mesh bag, iron cool". */
export const joinNotes = (notes: (string | 0 | false | undefined)[]) =>
  notes
    .filter((note): note is string => !!note)
    .map((note, index) => (index ? note[0].toLowerCase() + note.slice(1) : note))
    .join(', ');

/** "Dark Care, 30°, 1 h 45": enough to tell the loads apart. The spin speed is beside it. */
export const describeSetting = (wash: Wash) =>
  keepTimesTogether(
    selectOf(wash)
      .filter(part => !/rpm|spin/i.test(part))
      .join(', '),
  );

/** The dryer programmes, one line each: "Gentle Dry, 1 h 30". */
export function listDryerLines(wash: Wash) {
  const byProgramme = Map.groupBy(wash.tumble, turn => turn.programme?.id ?? '');
  return [...byProgramme.values()].map(turns =>
    keepTimesTogether(tumbleText(turns[0], turns.length).replaceAll(' ·', ',')),
  );
}

const IRON_NOTES = ['Do not iron', 'Iron cool', 'Iron medium'];

/** How one piece is prepared and ironed: "Inside out, mesh bag, iron cool". */
export function describeCare(item: Item, wash: Wash) {
  const heat = ironing([item])[0]?.heat;
  const tips = wash.tips.filter(tip => tip.ids?.includes(item.id)).map(tip => tip.text);
  const setsTemperature = wash.because?.id === item.id && wash.temp !== undefined;
  return joinNotes([
    ...tips,
    setsTemperature && `Max ${degrees(wash.temp!)}`,
    heat !== undefined && IRON_NOTES[heat],
  ]);
}

export function describeDrying(item: Item, wash: Wash) {
  if (wash.k === 'clean' || wash.k === 'wipe') {
    return '';
  }
  const hasItem = (items: Item[]) => items.some(other => other.id === item.id);
  const turn = wash.tumble.find(({ items }) => hasItem(items));
  if (turn) {
    const hasSeveral = listDryerLines(wash).length > 1;
    return (hasSeveral && turn.programme?.name) || 'Dryer';
  }
  return hasItem(wash.flat) ? 'Dry flat' : 'Hang';
}
