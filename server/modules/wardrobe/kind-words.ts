// Which kind of garment a name means, in English, German, Dutch, French, Spanish and Italian, and what is not clothing at all. Polish has a file of its own.

import type { GarmentType } from '../../../shared/types.ts';
import { polishKind } from './polish-words.ts';

/** 'unkept': socks and underwear, which Dresser does not keep. They are known, so that they are left out and not taken for something else. */
type Kind = GarmentType | 'unkept';

// [kind, words where the last one names the thing (English, German, Dutch), words where the first one does (French, Spanish, Italian)]
const KINDS: [Kind, RegExp, RegExp?][] = [
  [
    'overshirt',
    /over ?shirts?\b|shackets?\b|shirt jackets?\b|hemdjacken?\b/gi,
    /\bsur-?chemises?\b|\bsobrecamisas?\b/gi,
  ],
  [
    'swimwear',
    /swim ?(?:wear|suits?|shorts|trunks)\b|bikinis?\b|badehosen?\b|badeanz(?:u|ü)ge?\b|board ?shorts\b/gi,
    /\bmaillots? de bain\b|\bbañador(?:es)?\b|\bcostume da bagno\b/gi,
  ],
  [
    'sleepwear',
    /py?j?amas?\b|pyjamas?\b|night(?:ies?|wear|dress(?:es)?|shirts?)\b|sleepwear\b|schlafanz(?:u|ü)ge?\b|nachthemde?n?\b|dressing gowns?\b/gi,
    /\bpigiam[ai]\b/gi,
  ],
  [
    'unkept',
    /\b(?:boxers?|briefs?|trunks|underwear|bras?|bralettes?|knickers|thongs?|panties|undershirts?)\b|boxer shorts\b|unterhosen?\b|unterw(?:a|ä)sche\b|unterhemde?n?\b|slips?\b/gi,
    /\b(?:caleçons?|culottes? menstruelles?|soutiens?-gorge|calzoncillos|mutande|boxer)\b/gi,
  ],
  [
    'unkept',
    /socks?\b|tights\b|socken?\b|str(?:u|ü)mpfe\b|strumpfhosen?\b|sokken\b/gi,
    /\bchaussettes?\b|\bcalcetines\b|\bcalzini\b|\bcollants?\b/gi,
  ],
  [
    'jumpsuit',
    /jump ?suits?\b|play ?suits?\b|dungarees\b|overalls?\b|romper\b|latzhosen?\b/gi,
    /\bcombinaisons?\b|\bsalopettes?\b|\bmonos?\b/gi,
  ],
  [
    'dress',
    /dress(?:es)?\b|gowns?\b|kleid(?:er)?\b|jurk(?:en)?\b/gi,
    /\brobes?\b|\bvestidos?\b|\babit[oi]\b|\bvestit[oi]\b/gi,
  ],
  [
    'skirt',
    /skirts?\b|skorts?\b|r(?:o|ö)cke?\b|minirock\b|rokken\b/gi,
    /\bjupes?\b|\bfaldas?\b|\bgonn[ae]\b/gi,
  ],
  ['cardigan', /cardigans?\b|strickjacken?\b/gi, /\bgilets? en maille\b|\b(?:cárdigan|rebeca)\b/gi],
  [
    'gilet',
    /gilets?\b|body ?warmers?\b|(?:puffer|padded|down|quilted|waist|fleece) ?(?:vests?|coats? sleeveless)\b|waistcoats?\b|steppwesten?\b|westen?\b/gi,
    /\bdoudounes? sans manches\b|\bchalecos?\b/gi,
  ],
  [
    'blazer',
    /blazers?\b|suit jackets?\b|sport ?coats?\b|tuxedo jackets?\b|sakkos?\b|suits?\b/gi,
    /\bvestes? de costume\b|\bamericanas?\b|\bgiacca da abito\b/gi,
  ],
  [
    'shell',
    /rain ?(?:coats?|jackets?|shells?)\b|(?:hard|soft) ?shells?\b|shell jackets?\b|wind ?(?:breakers?|cheaters?)\b|anoraks?\b|cagoules?\b|waterproof jackets?\b|regenjacken?\b|regenm(?:a|ä)ntel\b|windjacken?\b/gi,
    /\bimperméables?\b|\bchubasqueros?\b|\bimpermeabil[ei]\b|\bcoupe-vents?\b/gi,
  ],
  [
    'coat',
    /coats?\b|parkas?\b|m(?:a|ä)ntel\b|trench\b|jassen\b/gi,
    /\bmanteaux?\b|\babrigos?\b|\bcappott[oi]\b/gi,
  ],
  [
    'jacket',
    /jackets?\b|jacken?\b|bombers?\b|puffers?\b|blousons?\b|truckers?\b/gi,
    /\bvestes?\b|\bblousons?\b|\bdoudounes?\b|\bchaquetas?\b|\bcazadoras?\b|\bgiacc(?:a|he)\b|\bgiubbott[oi]\b/gi,
  ],
  [
    'hoodie',
    /hood(?:ies?|y)\b|hooded sweat ?(?:shirts?|ers?)\b|sweat ?shirts?\b|half ?-?zips?\b|crew sweats?\b|fleeces?\b|kapuzen(?:pullover|jacken?)\b/gi,
    /\bsweats? (?:à capuche|zippé)\b|\bsudaderas?\b|\bfelp[ae]\b|\bsweats?\b/gi,
  ],
  [
    'roll',
    /(?:roll|turtle|polo|mock|funnel) ?-?necks?(?: \w+){0,2}\b|rollkragen(?:pullover|pulli)?s?\b|rollneck\b/gi,
    /\bcols? roulés?\b|\bcuello (?:alto|vuelto|cisne)\b|\bdolcevita\b/gi,
  ],
  [
    'knit',
    /jumpers?\b|sweaters?\b|pull ?overs?\b|pulli\b|knit(?:wear|s|ted top)?\b|crew ?necks?\b|truien?\b|trui\b/gi,
    /\bpulls?\b|\bjers[eé]is?\b|\bmaglion[ei]\b|\bmaglia\b/gi,
  ],
  ['polo', /polos?(?: shirts?)?\b|poloshirts?\b|polohemde?n?\b/gi, /\bpolos?\b/gi],
  [
    'tee',
    /t-?\s?shirts?\b|\btees?\b|\btanks?\b(?: tops?)?|vest tops?\b|camis?(?:oles?)?\b|\btops?\b|henleys?\b|long ?-?sleeves?\b|bod(?:y ?suits?|ies)\b/gi,
    /\btee-?shirts?\b|\bcamisetas?\b|\bmagliett[ae]\b|\bdébardeurs?\b|\btops?\b/gi,
  ],
  [
    'shirt',
    /shirts?\b|blouses?\b|hemde?n?\b|hemd\b|blusen?\b|overhemd(?:en)?\b/gi,
    /\bchemis(?:es?|iers?)\b|\bcamisas?\b|\bcamici[ae]\b|\bblus[ae]s?\b/gi,
  ],
  [
    'leggings',
    /leggings?\b|(?:yoga|cycling) (?:pants|tights|shorts)\b/gi,
    /\bleggings?\b|\bmallas\b/gi,
  ],
  [
    'sweats',
    /sweat ?-?pants?\b|joggers?\b|jogging(?:hosen?| bottoms)\b|track ?(?:pants|suit bottoms|suits?)\b|lounge ?(?:pants|trousers)\b/gi,
    /\bpantal(?:on|ones) (?:de )?(?:jogging|survêtement|chándal)\b|\bjoggings?\b/gi,
  ],
  [
    'shorts',
    /shorts\b|bermudas?\b|kurze hosen?\b/gi,
    /\bshorts?\b|\bbermudas?\b|\bpantalones cortos\b|\bpantaloncini\b/gi,
  ],
  [
    'jeans',
    /jeans\b|\blevi'?s? 5\d\d\b|\b5\d\d (?:original|slim|straight)\b/gi,
    /\bjeans?\b|\bvaqueros?\b/gi,
  ],
  ['chinos', /chinos?\b|khakis\b/gi, /\bchinos?\b/gi],
  [
    'trousers',
    /trousers?\b|pants\b|slacks\b|culottes\b|cargos?\b|hosen?\b|broek(?:en)?\b/gi,
    /\bpantal(?:ons?|ones|[oó]n)\b|\bpantaloni?\b/gi,
  ],
  [
    'sandal',
    /sandals?\b|sandalen\b|sliders?\b|slides\b|flip ?-?flops?\b|espadrilles?\b|mules?\b|birkenstocks?\b/gi,
    /\bsandales?\b|\bsandalias?\b|\bsandal[oi]\b|\btongs\b/gi,
  ],
  ['heel', /heels?\b|pumps\b|stilettos?\b|high heels\b/gi, /\bescarpins?\b|\btacones\b/gi],
  [
    'boot',
    /boots?\b|booties\b|stiefel(?:etten?)?\b|chelseas?\b|laarzen\b/gi,
    /\bbottin?es?\b|\bbottes?\b|\bbotas?\b|\bbotines\b|\bstival(?:i|etti)\b/gi,
  ],
  [
    'sneaker',
    /sneakers?\b|trainers\b|(?:running|tennis|basketball|training|gym) shoes?\b|plimsolls?\b|turnschuhe?\b|laufschuhe?\b|\bsamba\b|\bgazelle\b|air (?:force|max)\b|stan smith\b|chuck taylor\b/gi,
    /\bbaskets?\b|\bzapatillas?\b|\bscarpe da ginnastica\b/gi,
  ],
  [
    'loafer',
    /loafers?\b|(?:derby|oxford|brogue|monk|deck|boat|dress)s? shoes?\b|derbys?\b|derbies\b|brogues?\b|moccasins?\b|shoes?\b|schuhe?n?\b|schoenen\b|ballet flats?\b|ballerinas?\b|clogs?\b/gi,
    /\bmocassins?\b|\bmocasines\b|\bmocassin[oi]\b|\bchaussures?\b|\bzapatos?\b|\bscarpe\b/gi,
  ],
  [
    'beanie',
    /beanies?\b|bobble hats?\b|woolly hats?\b|m(?:u|ü)tzen?\b|\bhats?\b/gi,
    /\bbonnets?\b|\bgorros?\b|\bberrett[oi]\b/gi,
  ],
  [
    'cap',
    /\bcaps?\b|baseball ?caps?\b|bucket hats?\b|\bkappen?\b/gi,
    /\bcasquettes?\b|\bgorras?\b|\bcappellin[oi]\b/gi,
  ],
  [
    'scarf',
    /scar(?:f|ves)\b|snoods?\b|schals?\b|t(?:u|ü)cher\b|halstuch\b|bandanas?\b/gi,
    /\bécharpes?\b|\bfoulards?\b|\bbufandas?\b|\bsciarp[ae]\b/gi,
  ],
  ['gloves', /gloves?\b|mittens?\b|handschuhe?\b/gi, /\bgants\b|\bguantes\b|\bguanti\b/gi],
  [
    'belt',
    /belts?\b|g(?:u|ü)rtel\b/gi,
    /\bceintures?\b|\bcinturon(?:es)?\b|\bcinturón\b|\bcintur[ae]\b/gi,
  ],
  [
    'bag',
    /\bbags?\b|(?:tote|cross ?body|shoulder|hand|belt|weekend|messenger) ?bags?\b|back ?packs?\b|ruck ?s(?:a|ä)cke?\b|handtaschen?\b|taschen?\b|\btotes?\b|wallets?\b/gi,
    /\bsac(?:s|oches?)?\b|\bbolsos?\b|\bbors[ae]\b|\bmochilas?\b/gi,
  ],
];

const NOT_CLOTHES =
  /gift ?(?:card|wrap|box|voucher|receipt)|geschenk(?:karte|gutschein)|carte cadeau|e-?voucher|shipping|delivery|postage|versand|livraison|envío|packaging|carrier bag|shopping bag|paper bag|tragetasche|sac (?:papier|kraft)|perfume|parfum|eau de|fragrance|cologne|candle|kerze|bougie|diffuser|make-?up|lipstick|mascara|nail polish|shampoo|soap|lotion|sunscreen|towel|handtuch|serviette|duvet|bed ?(?:ding|linen|sheet)|bettwäsche|pillow|cushion|curtain|blanket|rug\b|lamp|vase|mug|plate|bowl|kitchen|chair|table\b|poster|book\b|toy|puzzle|umbrella|regenschirm|parapluie|phone case|water bottle|lunch|insurance|membership|donation|charity|shoe (?:care|polish|cleaner|trees?)|laces?\b|insoles?|hanger|laundry|detergent|sewing|repair|alteration|earrings?|necklace|bracelet|\brings?\b|watch\b|jewell?ery|sunglasses|sonnenbrille|keyring|key ?chain|hair (?:clip|band|tie)|dog|cat\b|baby grow/i;
/** After one of the words above: "Tee with dog print" is a tee. */
const DECORATION = /print|graphic|motif|with|mit\b|avec/i;
/** Words from the list above that are also part of names of clothes, such as "Watch cap" and "Table tennis shoes". */
const CAN_BE_IN_A_NAME =
  /^(?:book|rings?|watch|plate|bowl|dog|cat|toy|table|laces?|towel|repair)$/i;

export const notClothes = (name: string) => {
  if (unkept(name)) {
    return true;
  }
  const polish = polishKind(name);
  if (polish) {
    return polish === 'thing';
  }
  const match = NOT_CLOTHES.exec(name);
  if (!match || DECORATION.test(name.slice(match.index))) {
    return false;
  }
  return !(typeOf(name) && CAN_BE_IN_A_NAME.test(match[0]));
};

export const typeOf = (name: string): GarmentType | null => {
  const kind = kindOf(name);
  return kind === 'unkept' ? null : kind;
};

/** Socks or underwear by its name. */
export const unkept = (name: string) => kindOf(name) === 'unkept';

function kindOf(name: string): Kind | null {
  const polish = polishKind(name);
  if (polish) {
    return polish === 'thing' ? null : polish === 'loafer' ? kindOfShoe(name) : polish;
  }
  for (const text of [mainPart(name), name]) {
    const kind = kindByLastWord(text) ?? kindByFirstWord(text);
    if (kind) {
      return kind === 'loafer' ? kindOfShoe(text) : kind;
    }
  }
  return null;
}

/** The part of a product name that says what it is: before "with", "in", "made of", brackets and commas. */
const mainPart = (name: string) =>
  name
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .split(
      /\s+(?:with|mit|avec|con|made of|made from|aus|in|en|im|à|featuring|z|ze|w|na|bez)\s+|\s+[-–|]\s+|,|\//i,
    )
    .filter(part => part.trim())[0] ?? name;

/** The word that ends last names the thing. Of two that end together, the longer one. */
function kindByLastWord(text: string): Kind | null {
  let best: { kind: Kind; end: number; length: number } | null = null;
  for (const [kind, words] of KINDS) {
    for (const match of text.matchAll(words)) {
      const { length } = match[0];
      const end = match.index + length;
      if (!best || end > best.end || (end === best.end && length > best.length)) {
        best = { kind, end, length };
      }
    }
  }
  return best && best.kind;
}

/** The word that starts first names the thing. Of two that start together, the longer one. */
function kindByFirstWord(text: string): Kind | null {
  let best: { kind: Kind; start: number; length: number } | null = null;
  for (const [kind, , words] of KINDS) {
    for (const match of words ? text.matchAll(words) : []) {
      const start = match.index;
      const { length } = match[0];
      if (!best || start < best.start || (start === best.start && length > best.length)) {
        best = { kind, start, length };
      }
    }
  }
  return best && best.kind;
}

const MORE_EXACT_SHOES: Kind[] = ['sandal', 'heel', 'boot', 'sneaker'];

/** "Shoes" alone says little: an earlier word such as "Samba" or "running" decides. */
function kindOfShoe(text: string): Kind {
  const exact = KINDS.find(
    ([kind, words]) => MORE_EXACT_SHOES.includes(kind) && new RegExp(words.source, 'i').test(text),
  );
  if (exact) {
    return exact[0];
  }
  return /\b(?:running|sport|training|skate|court)\w*\b/i.test(text) ? 'sneaker' : 'loafer';
}
