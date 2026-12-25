// What a garment is made of and how the cloth looks, from the words of a shop or a label.

import type { Fibre, GarmentType, Pattern, Texture } from '../../../shared/types.ts';

/** The first one that is mentioned wins. */
const PATTERNS: [Pattern, RegExp][] = [
  ['colourblock', /colou?r ?-?block/i],
  [
    'stripe',
    /strip(?:e|ed|es)\b|breton|gestreift|streifen|rayé|rayures|rayas|righe|(?<!\p{L})(?:w|we) (?:\p{L}+ )?(?:paski|prążki)|w pasy/iu,
  ],
  [
    'check',
    /check(?:ed|s)?\b|plaid|tartan|gingham|houndstooth|kariert|karo|carreaux|cuadros|quadri|w krat[ęk]|w pepitkę/i,
  ],
  [
    'print',
    /print|graphic|floral|flower|logo|motif|camo|leopard|paisley|bedruckt|imprimé|estampad|nadruk|kwiatow|w kwiaty|w groszki|panterk|moro(?!\p{L})/iu,
  ],
];

export const patternOf = (text: string): Pattern =>
  PATTERNS.find(([, words]) => words.test(text))?.[0] ?? 'plain';

/** The first one that is mentioned wins. */
const TEXTURES: [Texture, RegExp][] = [
  ['cord', /cord(?:uroy)?\b|velours côtelé|pana\b|sztruks/i],
  ['cable', /cable|zopf|torsad|warkocz/i],
  ['waffle', /waffle|waffel/i],
  ['rib', /\brib(?:bed)?\b|gerippt|côtelé|prążkowan/i],
  ['fleece', /fleece|sherpa|teddy|borg|polar(?:ow|\b)/i],
  ['leather', /leather|leder|\bcuir\b|suede|nubuck|cuero|piel\b|skórzan|ze skóry|zamsz/i],
  ['satin', /satin|silk|seide|soie|satyn|jedwab/i],
  ['linen', /linen|leinen|\blin\b|lino|lnian/i],
  ['oxford', /oxford/i],
  ['denim', /denim|jeans|dżins/i],
  ['twill', /twill|gabardine|chinos?\b|canvas/i],
  ['melange', /marl|melange|heather|flannel|tweed|herringbone|overcoat/i],
  ['knit', /knit|strick|maille|jumper|sweater|merino|cashmere|dzianin|sweter|kaszmir/i],
  ['jersey', /jersey/i],
];
/** What a kind of garment usually looks like, when no word says it. */
const USUAL_TEXTURE: Partial<Record<GarmentType, Texture>> = {
  jeans: 'denim',
  chinos: 'twill',
  shirt: 'oxford',
  knit: 'knit',
  cardigan: 'knit',
  roll: 'rib',
  coat: 'melange',
  trousers: 'twill',
  boot: 'leather',
  loafer: 'leather',
  sneaker: 'leather',
  sandal: 'leather',
  heel: 'leather',
  belt: 'leather',
  bag: 'leather',
  beanie: 'rib',
  scarf: 'knit',
  gloves: 'knit',
  overshirt: 'twill',
  blazer: 'melange',
};

export function textureOf(text: string, type?: GarmentType | null): Texture {
  const named = TEXTURES.find(
    // an Oxford shoe is a cut, not a cloth
    ([texture, words]) => words.test(text) && !(texture === 'oxford' && type === 'loafer'),
  );
  return named?.[0] ?? USUAL_TEXTURE[type ?? 'tee'] ?? 'jersey';
}

const FIBRES: [string, RegExp][] = [
  [
    'organic cotton',
    /organic cotton|bio-?baumwolle|coton (?:bio|biologique)|bawełn\p{L}+ (?:organiczn|ekologiczn)|(?:organiczn|ekologiczn)\p{L}+ bawełn/u,
  ],
  ['cotton', /cotton|baumwolle|coton|algod[oó]n|cotone|katoen|bomull|bawe[łl]n/],
  [
    'merino wool',
    /merino\w*(?: wool| wolle)?|laine mérinos|lana merino|we[łl]n\p{L}+ (?:z )?meryn|meryno/u,
  ],
  ['cashmere', /cashmere|kaschmir|cachemire|cachemir|kaszmir/],
  ['alpaca', /alpa[ck]a|alpaga/],
  ['mohair', /mohair|moher/],
  ['wool', /(?:virgin |lambs?)?wool|(?:schur)?wolle|laine|\blana\b|\bwol\b|\bull\b|we[łl]n/],
  ['silk', /silk|seide|\bsoie\b|\bseda\b|\bseta\b|jedwab/],
  ['linen', /linen|leinen|\blin\b|\blino\b|\bflax\b|\blen\b|\blnu\b|\blnian/],
  ['viscose', /viscose|viskose|viscosa|rayon|wiskoz/],
  ['lyocell', /lyocell|liocel|tencel/],
  ['modal', /modal/],
  ['cupro', /cupro|kupro/],
  ['acetate', /acetate?|triacetate|octan/],
  ['elastane', /[eé]last(?:h?an{1,2}[eo]?|aan)|spandex|lycra|élasthanne|elastano/],
  ['polyamide', /polyamide?|poliamida|poliammide|poliamid|nylon/],
  ['acrylic', /a[ck]r[yií]l(?:ic|ique|ico|ico)?|polyacryl/],
  ['polyester', /pol[yi][eé]ster(?:e)?/],
  ['polyurethane', /polyurethane?|poliuretan/],
  ['down', /\bdown\b|daunen?|duvet|plumón|piumino|\bpuch(?:u|owy)?\b/],
  ['feathers', /feathers?|federn?|plumes|\bpierz[ea]\b|\bpi[óo]r/],
  [
    'leather',
    /leather|leder|\bcuir\b|cuero|pelle|suede|sk[óo]r[aąy](?! (?:ekologiczn|syntetyczn|sztuczn))|zamsz/,
  ],
  ['hemp', /hemp|hanf|chanvre|konopi/],
  ['ramie', /ramie/],
  ['elastomultiester', /elastomultiester/],
];

/** Fibre content written as percentages. Reads the main fabric (shell, outer), not the lining. Empty when it does not add up. */
export function fibresIn(text: string): Fibre[] {
  const lower = text.replace(/\u00a0/g, ' ').toLowerCase();
  const mainFabric =
    /(?:outer(?: ?shell| fabric)?|shell|main(?: fabric| material)?|obermaterial|oberstoff|tissu (?:principal|extérieur)|exterior|esterno|upper|body|materia[łl] (?:zewn[ęe]trzny|g[łl][óo]wny|podstawowy|pierwszy)|tkanina (?:zewn[ęe]trzna|g[łl][óo]wna)|warstwa zewn[ęe]trzna|wierzch|cholewka)\s*[:\-–]?\s*([\s\S]{0,160})/.exec(
      lower,
    );
  const ofMainFabric = mainFabric ? percentagesIn(mainFabric[1]) : [];
  return ofMainFabric.length ? ofMainFabric : percentagesIn(lower);
}

/** "98% cotton" first, then "cotton 98%". */
function percentagesIn(text: string): Fibre[] {
  const numberFirst = text.matchAll(
    /(?<percent>\d{1,3}(?:[.,]\d)?)\s*%\s*(?<words>[a-zà-ž][a-zà-ž -]{1,40})/g,
  );
  const fibres = addUp(numberFirst);
  if (fibres.length) {
    return fibres;
  }
  const wordsFirst = text.matchAll(
    /(?<words>[a-zà-ž][a-zà-ž -]{1,40}?)\s*[:(]?\s*(?<percent>\d{1,3}(?:[.,]\d)?)\s*%/g,
  );
  return addUp(wordsFirst);
}

/** Takes fibres until they make 100%. None when they do not. */
function addUp(matches: Iterable<RegExpExecArray>): Fibre[] {
  const fibres: Fibre[] = [];
  const total = () => fibres.reduce((sum, { pct }) => sum + pct, 0);
  for (const { groups } of matches) {
    const pct = parseFloat(groups!.percent.replace(',', '.'));
    const fibre = FIBRES.find(([, words]) => words.test(groups!.words))?.[0];
    if (!fibre || !pct || pct > 100) {
      continue;
    }
    const known = fibres.find(one => one.fibre === fibre);
    if (known) {
      known.pct += pct;
    } else {
      fibres.push({ fibre, pct });
    }
    if (total() >= 99.5) {
      break;
    }
  }
  const isWhole = total() >= 97 && total() <= 103;
  return isWhole ? fibres.sort((a, b) => b.pct - a.pct) : [];
}
