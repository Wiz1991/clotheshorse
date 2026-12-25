// What a model read on a care label, as facts about a garment. A wrong temperature or fibre ruins clothes, so what cannot be right is marked for the person to check.
import { cap } from '../../../../shared/logic.ts';
import type { Care, Fibre, Item } from '../../../../shared/types.ts';
import type { LabelAnswer } from './care-label.schema.ts';

export interface LabelRead {
  item: Pick<
    Partial<Item>,
    'comp' | 'care' | 'careRules' | 'origin' | 'size' | 'code' | 'brand' | 'name' | 'colour'
  >;
  unsure: ('comp' | 'care')[];
  notes: string[];
  /** Long numbers on the label, any of which may be the product's. */
  numbers: string[];
  /** The company printed on it: "Hennes & Mauritz GBC AB, Stockholm". */
  maker?: string;
}

export const NOTHING_READ: LabelRead = { item: {}, unsure: [], notes: [], numbers: [] };
export const isEmpty = (label: LabelRead) => !Object.keys(label.item).length;

export function checkLabel(answer: LabelAnswer): LabelRead {
  const { comp, notes } = fibresOf(answer);
  const { care, problem } = careOf(answer);
  const { size, brand, origin, maker, product, colour, rules, numbers } = answer;
  return {
    item: {
      ...(comp && { comp }),
      ...(care && { care }),
      ...(rules?.length && { careRules: [...new Set(rules)] }),
      ...withWords({
        origin,
        size,
        brand,
        code: styleCode(answer.code),
        name: product && printedName(product),
        colour: colour && printedName(colour),
      }),
    },
    unsure: [...(comp ? (['comp'] as const) : []), ...(problem ? (['care'] as const) : [])],
    notes: [...notes, ...(problem ? [problem] : [])],
    numbers: numbers ?? [],
    ...withWords({ maker }),
  };
}

/** Only the words that are there. */
const withWords = <Key extends string>(words: Record<Key, string | null | undefined>) =>
  Object.fromEntries(
    Object.entries<string | null | undefined>(words).flatMap(([key, value]) =>
      value?.trim() ? [[key, value.trim()]] : [],
    ),
  ) as Partial<Record<Key, string>>;

/* ---------- fibres ---------- */
const PART_WORDS: Record<string, string> = { lining: 'Lining', filling: 'Filling', trim: 'Trim' };
const total = (comp: Fibre[]) => comp.reduce((sum, fibre) => sum + fibre.pct, 0);
const isWhole = (comp: Fibre[]) => Math.abs(total(comp) - 100) < 0.6;
const inWords = (comp: Fibre[]) => comp.map(f => `${+f.pct.toFixed(1)}% ${f.fibre}`).join(', ');

/** The main fabric. The other parts are only told. */
function fibresOf(answer: LabelAnswer): { comp?: Fibre[]; notes: string[] } {
  const parts = answer.parts
    .map(({ part, fibres }) => ({
      name: part,
      comp: fibres
        .filter(f => f.pct > 0 && f.fibre.trim())
        .map(f => ({ fibre: f.fibre.trim().toLowerCase(), pct: f.pct })),
    }))
    .filter(part => part.comp.length);
  const main = parts.find(part => part.name === 'shell') ?? parts[0];
  if (!main) {
    return { notes: [] };
  }
  const others = parts.filter(part => part !== main && isWhole(part.comp));
  return {
    comp: main.comp,
    notes: [
      isWhole(main.comp) ? 'Check the fibres' : `Fibres add up to ${+total(main.comp).toFixed(1)}%`,
      ...others.map(({ name, comp }) => `${PART_WORDS[name] ?? 'Another part'}: ${inWords(comp)}`),
    ],
  };
}

/* ---------- care ---------- */
const IRON = { no: 0, low: 1, 'medium or high': 2 } as const;
/** The temperatures that labels have. */
const TEMPERATURES = [20, 30, 40, 50, 60, 70, 90, 95];
const HOTTEST_GENTLE = 40;

/** A temperature that no label has is left out: without one it is washed at 30. */
function careOf(answer: LabelAnswer): { care?: Care; problem?: string } {
  if (!answer.wash) {
    return {};
  }
  const { temp, bars, tumble, dots, iron, bleach } = answer;
  const wash = answer.wash === 'machine' && bars === 2 ? 'wool' : answer.wash;
  const isWashed = wash !== 'dryclean' && wash !== 'wipe';
  const isPossible =
    temp !== null && TEMPERATURES.includes(temp) && (wash === 'machine' || temp <= HOTTEST_GENTLE);
  return {
    care: {
      wash,
      ...(isWashed && isPossible && { temp }),
      // without a count of the bars it stays open, and the cloth decides
      ...(wash === 'machine' && bars !== null && { mild: bars === 1 }),
      tumble: !!tumble,
      ...(tumble && dots && { heat: dots }),
      iron: IRON[iron ?? 'low'],
      bleach: !!bleach,
    },
    ...(isWashed && !isPossible && { problem: 'Check the washing temperature on the label' }),
  };
}

/* ---------- words and numbers ---------- */
/** RN and CA numbers name the importer, not the garment. */
const styleCode = (code: string | null) =>
  /^\s*(?:RN|CA)[\s#:]*\d+/i.test(code ?? '') ? null : code;

/** Labels print in capitals. The app writes "Mixed sherpa overshirt". */
function printedName(text: string) {
  const words = text.replace(/\s+/g, ' ').trim();
  return words === words.toUpperCase() ? cap(words.toLowerCase()) : words;
}
