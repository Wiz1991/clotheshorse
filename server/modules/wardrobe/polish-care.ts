// Polish words for washing, put into English for the rules in care-words.ts. Polish says "nie prać chemicznie" for "do not dry clean" and "nie prać" for "do not wash", so the order counts: what forbids something comes first, and the longer phrase before the shorter one.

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
export const withoutPolishAccents = (lower: string) =>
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
export function careInEnglish(lower: string): string {
  const text = withoutPolishAccents(lower);
  return IS_POLISH.test(text)
    ? PHRASES.reduce((rest, [words, english]) => rest.replace(words, english), text)
    : lower;
}
