// How to wash something, from the words on a shop page or a label.

import type { Care } from '../../../shared/types.ts';

const ONLY_DRY_CLEAN_OR_NO_WASH =
  /dry ?-?clean(?:ing)? only|nur (?:chemische )?reinigung|nettoyage à sec uniquement|(?:do|must|can) ?not (?:be )?wash|nicht waschen|ne pas laver|no lavar|non lavare/;
const DRY_CLEAN = /dry ?-?clean|reinigung|nettoyage à sec|limpieza en seco|lavaggio a secco/;
const HAND_WASH = /hand ?-?wash(?! cycle)|handwäsche|lavage à la main|lavar a mano|lavare a mano/;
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
  const lower = text.toLowerCase();
  const temperature = TEMPERATURE.exec(lower)?.[1];
  const wash = washIn(lower, temperature !== undefined);
  if (!wash) {
    return;
  }
  const isDryClean = wash === 'dryclean';
  return {
    wash,
    ...(temperature && !isDryClean && { temp: +temperature }),
    ...(!isDryClean && !isHandWash(lower) && GENTLE.test(lower) && { mild: true }),
    tumble: !NO_TUMBLE.test(lower) && TUMBLE.test(lower),
    iron: ironIn(lower),
    bleach: /bleach/.test(lower) && !NO_BLEACH.test(lower),
  };
}

const isHandWash = (lower: string) => HAND_WASH.test(lower) && !/machine wash/.test(lower);

function washIn(lower: string, hasTemperature: boolean): Care['wash'] | null {
  const isByHand = isHandWash(lower);
  const isByMachine = MACHINE_WASH.test(lower) || hasTemperature;
  const isOnlyDryClean =
    ONLY_DRY_CLEAN_OR_NO_WASH.test(lower) && /clean|reinig|sec\b|seco/.test(lower);
  // "Professional dry clean" beside a washing temperature only says that it is allowed
  if (isOnlyDryClean || (!isByHand && !isByMachine && DRY_CLEAN.test(lower))) {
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
