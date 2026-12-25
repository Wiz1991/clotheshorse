// How to wash something, from the words on a shop page or a label.

import type { Care } from '../../../shared/types.ts';

// Polish words for washing, put into English for the rules in care-words.ts. The order counts: "nie prać chemicznie" (do not dry clean) has to come before "nie prać" (do not wash).

const LETTERS: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

/** Only the Polish ones: "wäsche" and "délicat" have to stay as they are. */
const withoutPolishAccents = (lower: string) =>
  lower.replace(/[ąćęłńóśźż]/g, letter => LETTERS[letter]);

const TO_WASH = 'pra(?:c|nie|nia|niu)';
const BY_MACHINE = '(?:w pralce(?: automatycznej)?|mechaniczn\\w+|maszynow\\w+)';
const TO_DRY = 'susz(?:yc|enie|enia)';
const IN_A_DRYER =
  '(?:w suszar\\w+(?: (?:bebnow\\w+|automatyczn\\w+))?|w bebnie|bebnow\\w+|mechaniczn\\w+)';
const TO_IRON = 'prasow(?:ac|anie|ania)';
const TO_CLEAN = 'czysz?(?:cic|czenie|czenia)';

const PHRASES: [RegExp, string][] = (
  [
    // forbidden
    [`nie (?:${TO_WASH}|${TO_CLEAN}) (?:chemiczn\\w+|na sucho)`, 'no chemicals'],
    ['nie (?:nadaje sie do|poddawac) czyszczeni\\w+ chemiczn\\w+', 'no chemicals'],
    // "above 40" allows it at 40
    [
      `nie ${TO_WASH} ${BY_MACHINE}(?! (?:w |z )?(?:temp\\w*\\.? )?(?:powyzej|wyzszej|razem))`,
      'do not machine wash',
    ],
    ['nie nadaje sie do prania w pralce', 'do not machine wash'],
    [
      `nie ${TO_WASH}(?! (?:w |z |na |razem|osobno|recznie|powyzej|wspolnie|mechan|dluzej))`,
      'do not wash',
    ],
    [`nie ${TO_DRY} ${IN_A_DRYER}`, 'do not tumble dry'],
    [
      'nie (?:nadaje sie do suszenia|uzywac suszarki|stosowac suszarki)[^.\\n]{0,20}',
      'do not tumble dry',
    ],
    [
      'nie (?:wybielac|bielic|chlorowac|(?:uzywac|stosowac) (?:wybielacz\\w*|srodkow wybielajacych))',
      'do not bleach',
    ],
    [`nie ${TO_IRON}`, 'do not iron'],
    // allowed
    [`(?:${TO_WASH}|${TO_CLEAN}) (?:wylacznie |tylko )?chemiczn\\w+`, 'dry clean'],
    [`(?:${TO_WASH} (?:wylacznie |tylko )?reczn\\w+|reczne pranie)`, 'hand wash'],
    [`${TO_WASH} ${BY_MACHINE}`, 'machine wash'],
    // two bars under the tub
    [
      '(?:proces|program|cykl) bardzo (?:lagodn\\w+|delikatn\\w+)|(?:program|cykl)\\w* (?:do |dla )?(?:prania )?weln\\w*|bardzo (?:lagodn\\w+|delikatn\\w+) (?:proces|program|cykl)',
      'wool cycle',
    ],
    [
      '(?:proces|program|cykl|pranie)\\w* (?:lagodn\\w+|delikatn\\w+)|(?:lagodn\\w+|delikatn\\w+) (?:proces|program|cykl|prani)\\w*',
      'gentle',
    ],
    [`${TO_DRY} ${IN_A_DRYER}`, 'tumble dry'],
    [`${TO_DRY} (?:na )?(?:plasko|poziomo|w pozycji poziomej)`, 'dry flat'],
    [
      `${TO_DRY} (?:w pozycji pionowej|(?:w stanie )?rozwieszon\\w+|na (?:sznurze|wieszaku))`,
      'line dry',
    ],
    [
      `${TO_IRON} (?:w |przy |na )*(?:niskiej|niska|nizszej) temp\\w*|(?:letnim|chlodnym) zelazkiem`,
      'cool iron',
    ],
    [`${TO_IRON}`, 'iron'],
    [`${TO_WASH}`, 'wash'],
    // "temp." must not look like the end of a sentence
    ['maks(?:ymaln\\w+|\\.)?|max\\.', 'max '],
    ['temp(?:eratur\\w*|\\.)', 'temperature '],
  ] as [string, string][]
).map(([words, english]) => [new RegExp(`(?<![a-z])(?:${words})(?![a-z])`, 'g'), english]);

const IS_POLISH =
  /(?<![a-z])(?:pra(?:c|nie)|prasowac|suszyc|czyscic|czyszczenie|wybielac|bielic)(?![a-z])/;

/** The same text with the Polish instructions in English. Other text comes back as it was. */
function careInEnglish(lower: string): string {
  const text = withoutPolishAccents(lower);
  return IS_POLISH.test(text)
    ? PHRASES.reduce((rest, [words, english]) => rest.replace(words, english), text)
    : lower;
}

const ONLY_DRY_CLEAN_OR_NO_WASH =
  /dry ?-?clean(?:ing)? only|nur (?:chemische )?reinigung|nettoyage à sec uniquement|(?:do|must|can) ?not (?:be )?wash|nicht waschen|ne pas laver|no lavar|non lavare/;
const DRY_CLEAN = /dry ?-?clean|reinigung|nettoyage à sec|limpieza en seco|lavaggio a secco/;
const HAND_WASH = /hand ?-?wash(?! cycle)|handwäsche|lavage à la main|lavar a mano|lavare a mano/;
/** "Do not machine wash above 40°" allows the machine. */
const NO_MACHINE =
  /\b(?:(?:do not|don['’]?t|never|not|no) machine ?-?wash(?:able|ing)?(?! (?:above|over|hotter|at more|with|together))|nicht (?:in der )?(?:wasch)?maschine(?:nwäsche|nwasche| waschen)|(?:ne )?pas (?:laver en|de lavage en|lavable en) machine|no lavar (?:a m[áa]quina|en lavadora)|non lavare in lavatrice|nie pra[ćc] (?:w pralce|mechanicznie)(?! (?:[wz] )?(?:temp\w*\.? )?(?:powy|wy[żz]sz)))/g;
/** The words without the part that forbids the machine. */
export function withoutNoMachine(lower: string): { rest: string; isForbidden: boolean } {
  const rest = lower.replace(NO_MACHINE, ' ');
  return { rest, isForbidden: rest !== lower };
}
const MACHINE_WASH =
  /machine ?-?wash|maschinenwäsche|waschmaschine|machine washable|lavable en machine|lavage en machine|lavar a máquina|lavare in lavatrice/;
const TEMPERATURE =
  /(?:wash|wäsche|waschen|lav(?:age|ar|are)|máquina|machine|max\.?|at|bei|à)[^.\n%]{0,30}?\b(20|30|40|50|60|90|95)\s*°?\s*c?\b/;
const WOOL_CYCLE = /wool(?:lens)? (?:cycle|programme|wash)|wollwaschgang|wool cycle/;
const GENTLE =
  /gentle|delicate|mild (?:cycle|wash|process)|schonwasch|schonend|feinwäsche|délicat|delicad|delicat/;
const NO_TUMBLE =
  /(?:do not|don'?t|not) tumble|(?:not suitable|unsuitable) for tumble|nicht (?:im )?trockner|trocknergeeignet: nein|pas de séchage en machine|ne pas (?:mettre au|sécher en) |no (?:usar )?secadora|dry flat|line dry|liegend trocknen/;
const TUMBLE = /tumble[ -]dry|trockner/;
const NO_IRON = /do not iron|nicht bügeln|ne pas repasser|no planchar/;
const COOL_IRON = /cool iron|low iron|iron (?:at |on )?(?:a )?(?:low|cool)|110\s*°|lauwarm bügeln/;
const NO_BLEACH = /(?:do not|don'?t|not|no) (?:use )?bleach/;

/** Nothing when the text does not say how to wash it. */
export function careIn(text: string): Care | undefined {
  const { rest: lower, isForbidden } = withoutNoMachine(careInEnglish(text.toLowerCase()));
  const temperature = TEMPERATURE.exec(lower)?.[1];
  const wash = washIn(lower, temperature !== undefined, isForbidden);
  if (!wash) {
    return;
  }
  const isDryClean = wash === 'dryclean';
  return {
    wash,
    ...(temperature && !isDryClean && { temp: +temperature }),
    ...(!isDryClean && wash !== 'hand' && GENTLE.test(lower) && { mild: true }),
    tumble: !NO_TUMBLE.test(lower) && TUMBLE.test(lower),
    iron: ironIn(lower),
    bleach: /bleach/.test(lower) && !NO_BLEACH.test(lower),
  };
}

const isHandWash = (lower: string) => HAND_WASH.test(lower) && !/machine wash/.test(lower);

function washIn(
  lower: string,
  hasTemperature: boolean,
  isMachineForbidden: boolean,
): Care['wash'] | null {
  const saysDryClean = DRY_CLEAN.test(lower);
  // no machine and nothing else said: by hand is the careful choice
  const isByHand = isHandWash(lower) || (isMachineForbidden && !saysDryClean);
  const isByMachine = !isMachineForbidden && (MACHINE_WASH.test(lower) || hasTemperature);
  const isOnlyDryClean =
    ONLY_DRY_CLEAN_OR_NO_WASH.test(lower) && /clean|reinig|sec\b|seco/.test(lower);
  // "Professional dry clean" beside a washing temperature only says that it is allowed
  if (isOnlyDryClean || (!isByHand && !isByMachine && saysDryClean)) {
    return 'dryclean';
  }
  if (!isByHand && !isByMachine) {
    return null;
  }
  if (WOOL_CYCLE.test(lower)) {
    return 'wool';
  }
  return isByHand ? 'hand' : 'machine';
}

function ironIn(lower: string): Care['iron'] {
  if (NO_IRON.test(lower)) {
    return 0;
  }
  return COOL_IRON.test(lower) ? 1 : 2;
}
