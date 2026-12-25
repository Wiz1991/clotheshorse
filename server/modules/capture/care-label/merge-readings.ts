// Makes one answer of two readings of a label. Without a model the built-in reader counts when its percentages add up; with one, agreement settles it and a difference is shown to the person.
import { cap } from '../../../../shared/logic.ts';
import type { Care, Either, Fibre, Item } from '../../../../shared/types.ts';
import type { LabelAnswer } from './care-label.schema.ts';
import { fibreOf, type LabelFacts } from './label-text.ts';

export interface LabelRead {
  item: Pick<
    Partial<Item>,
    'comp' | 'care' | 'careRules' | 'origin' | 'size' | 'code' | 'brand' | 'name' | 'colour'
  >;
  unsure: string[];
  notes: string[];
  /** what the two readers read differently */
  either: Either[];
  text: string;
  /** long numbers on the label, any of which may be the product's */
  numbers: string[];
  /** the company printed on it: "Hennes & Mauritz GBC AB, Stockholm" */
  maker?: string;
  by: 'reader' | 'ai' | 'both' | 'none';
}
type LabelItem = LabelRead['item'];
interface Merging {
  item: LabelItem;
  unsure: Set<string>;
  notes: string[];
  either: Either[];
}

/** `printed` comes from the built-in reader, `answer` from the model. */
export function merge(printed: LabelFacts | null, answer: LabelAnswer | null): LabelRead {
  const result: Merging = { item: {}, unsure: new Set(), notes: [], either: [] };

  mergeFibres(result, printed, answer);
  mergeCare(result, printed, answer);
  // a label with "M" and "UK 38" has both sizes on it, and the model was asked for the one people shop by
  const isBesideAnother = standsAlone(printed?.text, answer?.size);
  mergeWord(
    result,
    'size',
    isBesideAnother ? undefined : printed?.size,
    answer?.size,
    printed?.sizeSure,
  );
  mergeWord(result, 'code', printed?.code, styleCode(answer?.code));
  mergeWord(result, 'brand', printed?.brand, answer?.brand);
  addPrintedWords(result.item, printed, answer);

  const maker = answer?.maker?.trim();
  return {
    item: result.item,
    unsure: [...result.unsure],
    notes: result.notes,
    either: result.either,
    text: answer?.text ?? printed?.text ?? '',
    numbers: answer?.numbers ?? [],
    ...(maker && { maker }),
    by: Object.keys(result.item).length ? readBy(printed, answer) : 'none',
  };
}

const readBy = (printed: LabelFacts | null, answer: LabelAnswer | null) => {
  if (printed && answer) {
    return 'both';
  }
  return answer ? 'ai' : 'reader';
};

/** Keeps both readings for the person to pick from. */
function askWhich(result: Merging, k: Either['k'], ...readings: [string, LabelItem][]) {
  result.unsure.add(k);
  result.either.push({ k, options: readings.map(([text, item]) => ({ text, item })) });
}

/* ---------- fibres ---------- */
const PART_WORDS: Record<string, string> = { lining: 'Lining', filling: 'Filling', trim: 'Trim' };
const total = (comp: Fibre[]) => comp.reduce((sum, fibre) => sum + fibre.pct, 0);
const isWhole = (comp: Fibre[]) => Math.abs(total(comp) - 100) < 0.6;
const inWords = (comp: Fibre[]) => comp.map(f => `${+f.pct.toFixed(1)}% ${f.fibre}`).join(', ');
const addsUpTo = (comp: Fibre[]) => `Fibres add up to ${+total(comp).toFixed(1)}%`;
const isSame = (a: Fibre[], b: Fibre[]) =>
  a.length === b.length &&
  a.every(x => b.some(y => y.fibre === x.fibre && Math.abs(y.pct - x.pct) < 0.6));

/** "merino wool" says more than "wool", so only single words are brought to their usual name. */
const usualName = (fibre: string) => {
  const name = fibre.trim();
  return (!/\s/.test(name) && fibreOf(name)) || name.toLowerCase();
};
const partsOf = (answer: LabelAnswer | null) =>
  (answer?.parts ?? [])
    .map(({ part, fibres }) => ({
      name: part,
      comp: fibres
        .filter(f => f.pct > 0 && f.fibre.trim())
        .map(f => ({ fibre: usualName(f.fibre), pct: f.pct })),
    }))
    .filter(part => part.comp.length);

function mergeFibres(result: Merging, printed: LabelFacts | null, answer: LabelAnswer | null) {
  const parts = partsOf(answer);
  const main = parts.find(part => part.name === 'shell') ?? parts[0];
  const read = printed?.parts[0];
  const others = parts.length
    ? parts.filter(part => part !== main && isWhole(part.comp))
    : (printed?.parts.slice(1).filter(p => p.whole && p.name && p.name !== 'shell') ?? []);

  if (main) {
    mergeMainFibres(result, main.comp, read);
  } else if (read) {
    result.item.comp = read.comp;
    if (!read.whole || printed?.doubt) {
      result.unsure.add('comp');
      result.notes.push(read.whole ? 'Check the fibres' : addsUpTo(read.comp));
    }
  }
  for (const part of others) {
    const name = PART_WORDS[part.name ?? ''] ?? 'Another part';
    result.notes.push(`${name}: ${inWords(part.comp)}`);
  }
}

function mergeMainFibres(
  result: Merging,
  answered: Fibre[],
  read: LabelFacts['parts'][0] | undefined,
) {
  const { item, unsure, notes } = result;
  const whole = isWhole(answered);
  // a reading that does not add up says nothing against one that does
  if (!read || (whole && !read.whole)) {
    item.comp = answered;
    unsure.add('comp');
    notes.push(whole ? 'Check the fibres' : addsUpTo(answered));
    return;
  }
  if (isSame(read.comp, answered)) {
    item.comp = answered;
    if (!whole) {
      unsure.add('comp');
    }
    return;
  }
  item.comp = whole || !read.whole ? answered : read.comp;
  askWhich(
    result,
    'comp',
    [inWords(answered), { comp: answered }],
    [inWords(read.comp), { comp: read.comp }],
  );
}

/* ---------- care ---------- */
const WASH_WORDS: Record<Care['wash'], string> = {
  machine: 'Machine wash',
  wool: 'Wool wash',
  hand: 'Hand wash',
  dryclean: 'Dry clean',
  wipe: 'Wipe clean',
};
const washReading = (care: Care): [string, LabelItem] => [
  WASH_WORDS[care.wash] + (care.temp ? ` ${care.temp} °C` : ''),
  { care },
];
const IRON = { no: 0, low: 1, 'medium or high': 2 } as const;

function answeredCare(answer: LabelAnswer | null, saysMild: boolean): Care | undefined {
  if (!answer?.wash) {
    return undefined;
  }
  const { wash, temp, bars, tumble, dots, iron, bleach } = answer;
  const isMild = bars === 1 || saysMild;
  return {
    wash: wash === 'machine' && bars === 2 ? 'wool' : wash,
    ...(temp && wash !== 'dryclean' && wash !== 'wipe' && { temp }),
    // without a count of the bars it stays open, and the cloth decides
    ...(wash === 'machine' && (isMild || bars === 0) && { mild: isMild }),
    tumble: !!tumble,
    ...(tumble && dots && { heat: dots }),
    iron: IRON[iron ?? 'low'],
    bleach: !!bleach,
  };
}

function mergeCare(result: Merging, printed: LabelFacts | null, answer: LabelAnswer | null) {
  const read = printed?.care;
  const answered = answeredCare(answer, !!read?.mild);
  const care = answered ?? read;
  if (!care) {
    return;
  }
  result.item.care = care;
  if (!answered && printed?.missing.length) {
    result.notes.push(`Check ${printed.missing.join(' and ')} on the label`);
  }
  if (!answered || !read) {
    return;
  }
  const otherTemp = read.temp && answered.temp && read.temp !== answered.temp;
  if (read.wash !== answered.wash || otherTemp) {
    askWhich(result, 'care', washReading(answered), washReading(read));
  }
}

/* ---------- words and numbers ---------- */
const flat = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** One is part of the other: "1023456" and "Style 1023456". */
const agree = (a: string, b: string) => flat(a).includes(flat(b)) || flat(b).includes(flat(a));

function mergeWord(
  result: Merging,
  k: 'size' | 'code' | 'brand',
  read: string | undefined,
  answered: string | null | undefined,
  isSure = true,
) {
  const answer = answered?.trim();
  const value = answer || read;
  if (!value) {
    return;
  }
  result.item[k] = value;
  if (read && answer && !agree(read, answer)) {
    askWhich(result, k, [answer, { [k]: answer }], [read, { [k]: read }]);
  } else if (!answer && !isSure) {
    result.unsure.add(k);
  }
}

/** Whether the built-in reader saw these words too, as a line of their own. */
const standsAlone = (text: string | undefined, words: string | null | undefined) =>
  !!words && !!text?.split('\n').some(line => flat(line) === flat(words));

/** RN and CA numbers name the importer, not the garment. */
const styleCode = (code?: string | null) =>
  /^\s*(?:RN|CA)[\s#:]*\d+/i.test(code ?? '') ? null : code;

/** Labels print in capitals. The app writes "Mixed sherpa overshirt". */
export const printedName = (text: string) => {
  const words = text.replace(/\s+/g, ' ').trim();
  return words === words.toUpperCase() ? cap(words.toLowerCase()) : words;
};

function addPrintedWords(item: LabelItem, printed: LabelFacts | null, answer: LabelAnswer | null) {
  const careRules = answer?.rules ?? printed?.careRules ?? [];
  const origin = answer?.origin?.trim() || printed?.origin;
  if (careRules.length) {
    item.careRules = [...new Set(careRules)];
  }
  if (origin) {
    item.origin = origin;
  }
  if (answer?.product?.trim()) {
    item.name = printedName(answer.product);
  }
  if (answer?.colour?.trim()) {
    item.colour = printedName(answer.colour);
  }
}
