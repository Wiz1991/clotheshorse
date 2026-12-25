// Polish words for garments and colours. In Polish the garment comes before most of what describes it, and nearly every word has several endings, so these have rules of their own.

import type { GarmentType } from '../../../shared/types.ts';

/** 'unkept': socks and underwear. 'thing': no clothing at all, such as a mug. */
type PolishKind = GarmentType | 'unkept' | 'thing';

/** Up to three words between a garment and the word that makes it a more exact one: "Kurtka z kapturem przeciwdeszczowa". */
const MORE = '(?: [\\w-]+){0,3}';

/** Without Polish letters, because addresses and some shops leave them out. */
const KINDS: [PolishKind, string[]][] = [
  ['overshirt', [`kurtka${MORE} koszulowa`, 'koszula wierzchnia', 'kurtka overshirt']],
  [
    'swimwear',
    [
      'kapielowki',
      `(?:stroj|kostium)${MORE} kapielowy`,
      `(?:szorty|spodenki)${MORE} kapielowe`,
      'kapielowe (?:szorty|spodenki)',
    ],
  ],
  ['sleepwear', ['pizam[ay]', 'koszula nocna', 'szlafrok']],
  [
    'unkept',
    [
      'bokser(?:ki|ek)',
      'majt(?:ki|ek|eczki)',
      'figi',
      'par fig',
      'stringi',
      'slipy',
      'biustonosze?',
      'staniki?',
      'bielizna',
      'kalesony',
      'skarpet(?:y|ki|ek)?',
      'stop(?:ki|ek)',
      'rajstopy',
      'ponczochy',
      'podkolanowki',
    ],
  ],
  ['jumpsuit', ['kombinezon', 'ogrodniczki']],
  ['dress', ['sukien(?:ka|ki)', 'suknia']],
  ['skirt', ['spodnic[ay]', 'spodniczka', 'spodnicospodnie']],
  ['cardigan', ['kardigan', 'sweter rozpinany', 'rozpinany sweter']],
  ['gilet', ['kamizelka', 'bezrekawnik']],
  ['blazer', ['marynarka', 'zakiet', 'garnitur']],
  [
    'shell',
    [
      `kurtka${MORE} (?:przeciwdeszczowa|przeciwwiatrowa|softshell|hardshell)`,
      `plaszcz${MORE} przeciwdeszczowy`,
      'wiatrowka',
      'peleryna',
    ],
  ],
  ['coat', ['plaszcz', 'parka', 'trencz', 'prochowiec', 'kozuch']],
  ['jacket', ['kurt(?:ka|ki)', 'ramoneska', 'puchowka', 'bomberka']],
  ['hoodie', ['bluz[ay]']],
  [
    'roll',
    [
      `sweter${MORE} z (?:\\w+ )?(?:pol)?golfem`,
      'polgolf',
      // English names say "golf" too: "Golf polo"
      '^golf(?=$| (?:z|ze|w) )',
    ],
  ],
  ['knit', ['swet(?:er|ry)', 'pulower']],
  ['polo', [`koszulka${MORE} polo`, 'polowka']],
  [
    'tee',
    [
      'koszul(?:ka|ki|ek)',
      'podkoszulek',
      'bokserka',
      'gorset',
      'body (?:halter|dzieciece|niemowlece)',
      'body(?=$| (?:z|ze|w|o|na|bez) )',
      'top(?=$| (?:z|ze|w|o|na|bez) )',
    ],
  ],
  ['shirt', ['koszul[ae]?', 'bluz(?:ka|ki)']],
  ['leggings', ['leg+insy']],
  [
    'sweats',
    [
      `spodnie${MORE} (?:dresowe|joggingowe|jogger(?:y|ki)?|typu jogger)`,
      '(?:dresowe|joggingowe) spodnie',
      'spodnie (?:od dresu|do joggingu)',
      'dres(?:y)?',
      'joggery',
    ],
  ],
  [
    'shorts',
    [
      'szorty',
      'spodenki',
      `spodnie${MORE} (?:krotkie|bermudy)`,
      'krotkie spodnie',
      '(?:jeansowe |dzinsowe )?bermudy',
    ],
  ],
  [
    'jeans',
    [
      'jeansy',
      'dzinsy',
      `spodnie${MORE} (?:jeans(?:y|owe)?|dzins(?:y|owe))`,
      '(?:jeansowe|dzinsowe) spodnie',
    ],
  ],
  ['chinos', ['chinosy', `spodnie${MORE} chinos?y?`]],
  ['trousers', ['spodnie', 'bojowki', 'kuloty', 'cygaretki', 'dzwony']],
  ['sandal', ['sandal(?:y|ki)', 'klapki', 'japonki', 'espadryle']],
  [
    'heel',
    [
      'szpilki',
      'czolenka',
      `buty${MORE} na (?:\\w+ )?(?:obcasie|obcasach|szpilce|slupku|koturnie)`,
    ],
  ],
  [
    'boot',
    [
      'botki',
      'kozaki',
      'kowbojki',
      'oficerki',
      'trzewiki',
      'kalosze',
      'trapery',
      'sztyblety',
      'sniegowce',
      `buty${MORE} (?:trekkingowe|zimowe)`,
    ],
  ],
  [
    'sneaker',
    [
      'tenisowki',
      'trampki',
      'sneakersy',
      'adidasy',
      `buty${MORE} (?:sportowe|do biegania)`,
      'sportowe buty',
    ],
  ],
  [
    'loafer',
    [
      'buty',
      'polbuty',
      'mokasyny',
      'pantofle',
      'lordsy',
      'loafersy',
      'balerin(?:y|ki)',
      'oksfordy',
      'chodaki',
      'kapcie',
      'buciki',
    ],
  ],
  ['beanie', ['czapka']],
  [
    'cap',
    [
      `czapka${MORE} z (?:\\w+ )?daszkiem`,
      `czapka${MORE} (?:baseballowa|bejsbolowa|bejsbolowka)`,
      'bejsbolowka',
      'kapelusz',
    ],
  ],
  ['scarf', ['szal(?:ik)?', 'chust(?:a|ka)', 'apaszka', 'bandanka', 'komin']],
  ['gloves', ['rekawicz?ki', 'rekawice']],
  ['belt', ['pasek']],
  [
    'bag',
    [
      'tor(?:ba|by)',
      'toreb(?:ka|ki)',
      'plecak',
      'nerka',
      'portfel',
      'kopertowka',
      'shopperka',
      'listonoszka',
    ],
  ],
  [
    'thing',
    [
      'karta (?:podarunkowa|upominkowa)',
      'bon podarunkowy',
      'opakowanie',
      '(?:koszt(?:y)? )?dostaw[ay]',
      'przesylka',
      'perfumy',
      'woda (?:perfumowana|toaletowa|kolonska)',
      'mgielka',
      'balsam (?:do|z)',
      'mydlo',
      'swiec(?:a|e|znik)',
      'dyfuzor',
      'recznik(?:i)?',
      'posciel',
      'poszew(?:ka|ki)',
      'podusz(?:ka|ki)',
      'przescieradlo',
      'narzuta',
      'koc',
      'zaslon[ay]',
      'dywan(?:ik)?',
      'obrus',
      'serwet(?:ka|ki)',
      'kub(?:ek|ki)',
      'filizanka',
      'szklank[ai]',
      'talerz(?:e|yk)?',
      'mis(?:ka|ki)',
      'wazon',
      'ozdob[ay]',
      'wieszak(?:i)?',
      'uchwyt(?:y)?',
      'ksiazka',
      'zabawka',
      'parasol(?:ka)?',
      'okulary',
      'zegarek',
      'pasek do (?:zegarka|torebki|torby)',
      'kolczyki',
      'naszyjnik(?:i|ow)?',
      'bransolet(?:a|ka|ki|ek)',
      'pierscion(?:ek|ki)',
      'brelok',
      'etui',
    ],
  ],
];

const GARMENTS = KINDS.map(
  ([kind, words]) => [kind, new RegExp(`\\b(?:${words.join('|')})\\b`, 'g')] as const,
);

/** "Kąpielówki" becomes "kapielowki". */
const withoutPolishLetters = (text: string) =>
  text.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');

/** The garment, or other thing, that a Polish name mentions first. Of two that start together, the longer one. */
export function polishKind(name: string): PolishKind | null {
  const text = withoutPolishLetters(name).trim();
  let best: { kind: PolishKind; start: number; length: number } | null = null;
  for (const [kind, words] of GARMENTS) {
    for (const match of text.matchAll(words)) {
      const start = match.index;
      const { length } = match[0];
      if (!best || start < best.start || (start === best.start && length > best.length)) {
        best = { kind, start, length };
      }
    }
  }
  return best && best.kind;
}

/** A colour word with the endings of an adjective: "czarn" also finds "czarny", "czarna", "czarne" and "czarno-". */
const adjectives = (...stems: string[]) =>
  `(?:${stems.join('|')})(?:y|i|a|e|ą|ie|ia|ią|ej|iej|ego|iego|ym|im|ych|ich|o)(?!\\p{L})`;
const nouns = (...words: string[]) => `(?:${words.join('|')})(?!\\p{L})`;

/** The same shades as those of the other languages, see `colour-words.ts`. */
export const POLISH_COLOURS: [string, RegExp][] = (
  [
    [
      '#f3f2ee',
      `${adjectives('kremow', 'śmietankow')}|${nouns('złamana biel', 'kość słoniowa', 'krem')}`,
    ],
    ['#f7f8fa', `${adjectives('biał')}|${nouns('biel')}`],
    ['#1c1d21', `${adjectives('czarn')}|${nouns('czerń')}`],
    ['#3b3d42', `${adjectives('antracytow', 'grafitow')}|${nouns('antracyt', 'grafit')}`],
    ['#8d9096', `${adjectives('szar', 'srebrn', 'popielat')}|${nouns('szarość')}`],
    ['#26304f', `${adjectives('granatow', 'ciemnoniebiesk')}|${nouns('granat')}`],
    ['#2b3f66', nouns('indygo')],
    ['#a9c0dc', `${adjectives('jasnoniebiesk', 'błękitn')}|${nouns('błękit')}`],
    ['#2f56a6', `${adjectives('niebiesk', 'kobaltow', 'chabrow')}|${nouns('kobalt')}`],
    ['#2d4a4a', adjectives('morsk', 'petrolow')],
    ['#5fb0b7', `${adjectives('turkusow')}|${nouns('turkus')}`],
    ['#5b6247', `${adjectives('oliwkow')}|${nouns('oliwka')}`],
    [
      '#2f4a3b',
      `${adjectives('ciemnozielon', 'butelkow')}(?: zieleń)?|${nouns('butelkowa zieleń')}`,
    ],
    ['#9caf94', `${adjectives('miętow', 'szałwiow', 'pistacjow')}|${nouns('mięta', 'szałwia')}`],
    ['#3f7a52', `${adjectives('zielon')}|${nouns('zieleń')}`],
    ['#6d2430', `${adjectives('bordow', 'burgundow', 'wiśniow')}|${nouns('bordo', 'burgund')}`],
    ['#b5382c', `${adjectives('czerwon')}|${nouns('czerwień')}`],
    ['#b8573a', `${adjectives('rdzaw', 'rud', 'ceglast', 'miedzian')}|${nouns('terakota')}`],
    ['#d9762f', `${adjectives('pomarańczow', 'morelow')}|${nouns('pomarańcz')}`],
    ['#d9b23c', `${adjectives('żółt', 'musztardow', 'złot')}|${nouns('musztarda', 'złoto')}`],
    ['#e7b9c0', `${adjectives('różow', 'pudrow')}(?: róż)?|${nouns('róż')}`],
    [
      '#7a5a8c',
      `${adjectives('fioletow', 'liliow', 'lawendow', 'śliwkow', 'wrzosow')}|${nouns('fiolet')}`,
    ],
    ['#d6cbb6', `${adjectives('beżow', 'piaskow', 'cielist')}|${nouns('beż')}`],
    ['#b98d5a', `${adjectives('karmelow', 'camelow', 'koniakow')}|${nouns('karmel')}`],
    ['#5a3f2d', `${adjectives('brązow', 'czekoladow', 'kawow')}|${nouns('brąz', 'czekolada')}`],
  ] as [string, string][]
).map(([hex, words]) => [hex, new RegExp(words, 'iu')]);
