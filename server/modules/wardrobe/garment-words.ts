// What shop words mean: the kind of garment, its colour, fibres, care, size and price, read from names and text in English, German, French, Spanish and Italian. No network, no model.

import { cap } from '../../../shared/logic.ts';
import type { Care, Fibre, GarmentType, Item, Pattern, Texture } from '../../../shared/types.ts';

// [type, words where the last one names the thing (English, German, Dutch), words where the first one does (French, Spanish, Italian)]
// 'unkept': socks and underwear, which Dresser does not keep. They are known, so that they are left out and not taken for something else
const KINDS: [GarmentType | 'unkept', RegExp, RegExp?][] = [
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
const NOT =
  /gift ?(?:card|wrap|box|voucher|receipt)|geschenk(?:karte|gutschein)|carte cadeau|e-?voucher|shipping|delivery|postage|versand|livraison|envío|packaging|carrier bag|shopping bag|paper bag|tragetasche|sac (?:papier|kraft)|perfume|parfum|eau de|fragrance|cologne|candle|kerze|bougie|diffuser|make-?up|lipstick|mascara|nail polish|shampoo|soap|lotion|sunscreen|towel|handtuch|serviette|duvet|bed ?(?:ding|linen|sheet)|bettwäsche|pillow|cushion|curtain|blanket|rug\b|lamp|vase|mug|plate|bowl|kitchen|chair|table\b|poster|book\b|toy|puzzle|umbrella|regenschirm|parapluie|phone case|water bottle|lunch|insurance|membership|donation|charity|shoe (?:care|polish|cleaner|trees?)|laces?\b|insoles?|hanger|laundry|detergent|sewing|repair|alteration|earrings?|necklace|bracelet|\brings?\b|watch\b|jewell?ery|sunglasses|sonnenbrille|keyring|key ?chain|hair (?:clip|band|tie)|dog|cat\b|baby grow/i;
export const notClothes = (name: string) => {
  if (unkept(name)) {
    return true;
  }
  const m = NOT.exec(name);
  return (
    !!m &&
    !/print|graphic|motif|with|mit\b|avec/i.test(name.slice(m.index)) &&
    !(
      typeOf(name) &&
      /^(?:book|rings?|watch|plate|bowl|dog|cat|toy|table|laces?|towel|repair)$/i.test(m[0])
    )
  );
};
/** The part of a product name that says what it is: before "with", "in", "made of", brackets and commas. */
const core = (s: string) =>
  s
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .split(
      /\s+(?:with|mit|avec|con|made of|made from|aus|in|en|im|à|featuring)\s+|\s+[-–|]\s+|,|\//i,
    )
    .filter(x => x.trim())[0] ?? s;
/** "Shoes" alone says little: an earlier word such as "Samba" or "running" decides. */
const shoe = (t: GarmentType | 'unkept', s: string): GarmentType | 'unkept' =>
  t !== 'loafer'
    ? t
    : (KINDS.filter(k => ['sandal', 'heel', 'boot', 'sneaker'].includes(k[0])).find(k =>
        new RegExp(k[1].source, 'i').test(s),
      )?.[0] ?? (/\b(?:running|sport|training|skate|court)\w*\b/i.test(s) ? 'sneaker' : 'loafer'));
export const typeOf = (name: string): GarmentType | null => {
  const k = kindOf(name);
  return k === 'unkept' ? null : k;
};
/** Socks or underwear by its name. */
export const unkept = (name: string) => kindOf(name) === 'unkept';
function kindOf(name: string): GarmentType | 'unkept' | null {
  for (const part of [core(name), name]) {
    let best: { t: GarmentType | 'unkept'; at: number; n: number } | null = null;
    for (const [t, last] of KINDS) {
      for (const m of part.matchAll(last)) {
        const at = m.index + m[0].length;
        if (!best || at > best.at || (at === best.at && m[0].length > best.n)) {
          best = { t, at, n: m[0].length };
        }
      }
    }
    if (best) {
      return shoe(best.t, part);
    }
    for (const [t, , first] of KINDS) {
      if (first) {
        for (const m of part.matchAll(first)) {
          if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.n)) {
            best = { t, at: m.index, n: m[0].length };
          }
        }
      }
    }
    if (best) {
      return shoe(best.t, part);
    }
  }
  return null;
}

// Common shop colours. The longest name found wins; light and dark words shift it.
const SHADE = '(?:(?:dark|light|pale|deep|mid|washed|dunkel|hell|mittel|bright)[ -]?)?';
const COLOURS: [string, RegExp][] = (
  [
    [
      '#f3f2ee',
      /off-?white|ecru|écru|cream|creme|crème|ivory|natural white|chalk|bone|wollweiß|blanc cassé|crudo/i,
    ],
    ['#f7f8fa', /white|weiß|weiss|\bblanc(?:he)?\b|blanco|bianco|optic/i],
    ['#1c1d21', /black|schwarz|\bnoir(?:e)?\b|negro|nero|onyx|\bjet\b/i],
    ['#3b3d42', /charcoal|anthraci?te|anthrazit|antracita|graphite/i],
    ['#8d9096', /gr[ae]y|grau|\bgris(?:e)?\b|grigio|silver|melange|marl|heather/i],
    ['#26304f', /navy|marine|midnight|marino|dunkelblau|\bink\b/i],
    ['#2b3f66', /indigo|dark wash|raw denim|\brinse/i],
    [
      '#a9c0dc',
      /(?:light|sky|baby|pale|powder|ice) blue|hellblau|bleu (?:clair|ciel)|celeste|azzurro/i,
    ],
    ['#5f7fa8', /denim|mid ?blue|medium wash|stone ?wash|light wash/i],
    ['#2f56a6', /blue|blau|\bbleu(?:e)?\b|azul|\bblu\b|cobalt|royal/i],
    ['#2d4a4a', /teal|petrol|pétrole/i],
    ['#5fb0b7', /turquoise|aqua|türkis/i],
    ['#5b6247', /olive|khaki|moss|kaki|military|\barmy\b/i],
    ['#2f4a3b', /forest|bottle green|dark green|pine|dunkelgrün|hunter/i],
    ['#9caf94', /sage|salbei|mint|pistachio/i],
    ['#3f7a52', /green|grün|\bvert(?:e)?\b|verde/i],
    ['#6d2430', /burgundy|bordeaux|maroon|wine|oxblood|burdeos|granate/i],
    ['#b5382c', /\bred\b|\brot\b|rouge|\brojo\b|rosso|scarlet|cherry/i],
    ['#b8573a', /rust|terracotta|brick|copper/i],
    ['#d9762f', /orange|naranja|arancione|apricot/i],
    ['#d9b23c', /mustard|yellow|gelb|jaune|amarillo|giallo|ochre|gold|senf/i],
    ['#e7b9c0', /pink|\brosa\b|\brose\b|blush|fuchsia/i],
    ['#7a5a8c', /purple|lila|violet|aubergine|plum|lavender|mauve|morado|viola/i],
    ['#d6cbb6', /oatmeal|oat\b|sand\b|beige|stone|nude|taupe|natural|cream|biscuit|greige|arena/i],
    ['#b98d5a', /camel|\btan\b|tobacco|cognac|caramel|toffee/i],
    ['#5a3f2d', /brown|braun|\bmarron\b|marrón|marrone|chocolate|espresso|mocha|coffee|walnut/i],
  ] as [string, RegExp][]
).map(([h, re]) => [h, new RegExp(`(?<!\\p{L})${SHADE}(?:${re.source})`, 'iu')]);
const shift = (hex: string, by: number) =>
  '#' +
  [1, 3, 5]
    .map(i => {
      const v = parseInt(hex.slice(i, i + 2), 16);
      return Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by))
        .toString(16)
        .padStart(2, '0');
    })
    .join('');
/** A likely shade for a colour name, only used until a picture gives the real one. */
export function hexOf(colour: string): string | null {
  const hits = COLOURS.map(([hex, re]) => {
    const m = re.exec(colour);
    return m && { hex, at: m.index, n: m[0].length };
  })
    .filter(x => !!x)
    .sort((a, b) => a.at - b.at || b.n - a.n);
  if (!hits.length) {
    return null;
  }
  const h = hits.find(x => x.n > hits[0].n && x.at <= hits[0].at + hits[0].n + 1) ?? hits[0];
  const plain = [
    '#8d9096',
    '#2f56a6',
    '#3f7a52',
    '#5a3f2d',
    '#b5382c',
    '#d6cbb6',
    '#5b6247',
    '#5f7fa8',
  ].includes(h.hex);
  return plain && /dark|deep|dunkel|foncé|oscuro|scuro/i.test(colour)
    ? shift(h.hex, -0.42)
    : plain && /light|pale|hell|clair|claro|chiaro|washed/i.test(colour)
      ? shift(h.hex, 0.4)
      : h.hex;
}
/** A colour written inside a product name ("Slim jeans in dark blue"). */
export function colourIn(name: string): string | null {
  const m = COLOURS.map(([, re]) => new RegExp(`${re.source}(?:\\s+marl)?`, 'iu').exec(name))
    .filter(x => !!x && !/natural|stone ?wash|\bnude|denim|mint cond/i.test(x[0]))
    .sort((a, b) => b![0].length - a![0].length)[0];
  return m ? cap(m[0].trim().toLowerCase()) : null;
}
export function patternOf(s: string): Pattern {
  return /colou?r ?-?block/i.test(s)
    ? 'colourblock'
    : /strip(?:e|ed|es)\b|breton|gestreift|streifen|rayé|rayures|rayas|righe/i.test(s)
      ? 'stripe'
      : /check(?:ed|s)?\b|plaid|tartan|gingham|houndstooth|kariert|karo|carreaux|cuadros|quadri/i.test(
            s,
          )
        ? 'check'
        : /print|graphic|floral|flower|logo|motif|camo|leopard|paisley|bedruckt|imprimé|estampad/i.test(
              s,
            )
          ? 'print'
          : 'plain';
}
export function textureOf(s: string, t?: GarmentType | null): Texture {
  const r: [Texture, RegExp][] = [
    ['cord', /cord(?:uroy)?\b|velours côtelé|pana\b/i],
    ['cable', /cable|zopf|torsad/i],
    ['waffle', /waffle|waffel/i],
    ['rib', /\brib(?:bed)?\b|gerippt|côtelé/i],
    ['fleece', /fleece|sherpa|teddy|borg/i],
    ['leather', /leather|leder|\bcuir\b|suede|nubuck|cuero|piel\b/i],
    ['satin', /satin|silk|seide|soie/i],
    ['linen', /linen|leinen|\blin\b|lino/i],
    ['oxford', /oxford/i],
    ['denim', /denim|jeans/i],
    ['twill', /twill|gabardine|chinos?\b|canvas/i],
    ['melange', /marl|melange|heather|flannel|tweed|herringbone|overcoat/i],
    ['knit', /knit|strick|maille|jumper|sweater|merino|cashmere/i],
    ['jersey', /jersey/i],
  ];
  for (const [x, re] of r) {
    if (re.test(s) && !(x === 'oxford' && t === 'loafer')) {
      return x;
    }
  }
  return (
    (
      {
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
      } as Partial<Record<GarmentType, Texture>>
    )[t ?? 'tee'] ?? 'jersey'
  );
}
const FIBRES: [string, RegExp][] = [
  ['organic cotton', /organic cotton|bio-?baumwolle|coton (?:bio|biologique)/],
  ['cotton', /cotton|baumwolle|coton|algod[oó]n|cotone|katoen|bomull/],
  ['merino wool', /merino\w*(?: wool| wolle)?|laine mérinos|lana merino/],
  ['cashmere', /cashmere|kaschmir|cachemire|cachemir/],
  ['alpaca', /alpa[ck]a|alpaga/],
  ['mohair', /mohair/],
  ['wool', /(?:virgin |lambs?)?wool|(?:schur)?wolle|laine|\blana\b|\bwol\b|\bull\b/],
  ['silk', /silk|seide|\bsoie\b|\bseda\b|\bseta\b/],
  ['linen', /linen|leinen|\blin\b|\blino\b|\bflax\b/],
  ['viscose', /viscose|viskose|viscosa|rayon/],
  ['lyocell', /lyocell|tencel/],
  ['modal', /modal/],
  ['cupro', /cupro/],
  ['acetate', /acetate?|triacetate/],
  ['elastane', /[eé]last(?:h?an{1,2}[eo]?|aan)|spandex|lycra|élasthanne|elastano/],
  ['polyamide', /polyamide?|poliamida|poliammide|nylon/],
  ['acrylic', /a[ck]r[yií]l(?:ic|ique|ico|ico)?|polyacryl/],
  ['polyester', /pol[yi][eé]ster(?:e)?/],
  ['polyurethane', /polyurethane?|poliuretano/],
  ['down', /\bdown\b|daunen?|duvet|plumón|piumino/],
  ['feathers', /feathers?|federn?|plumes/],
  ['leather', /leather|leder|\bcuir\b|cuero|pelle|suede/],
  ['hemp', /hemp|hanf|chanvre/],
  ['ramie', /ramie/],
  ['elastomultiester', /elastomultiester/],
];
/** Fibre content written as percentages. Reads the main fabric (shell, outer), not the lining. Empty when it does not add up. */
export function fibresIn(text: string): Fibre[] {
  const t = text.replace(/\u00a0/g, ' ').toLowerCase();
  const read = (part: string, re: RegExp, word: number, num: number) => {
    const out: Fibre[] = [];
    const sum = () => out.reduce((s, x) => s + x.pct, 0);
    for (const m of part.matchAll(re)) {
      const pct = parseFloat(m[num].replace(',', '.'));
      const f = FIBRES.find(([, r]) => r.test(m[word]))?.[0];
      if (!f || !pct || pct > 100) {
        continue;
      }
      const old = out.find(x => x.fibre === f);
      if (old) {
        old.pct += pct;
      } else {
        out.push({ fibre: f, pct });
      }
      if (sum() >= 99.5) {
        break;
      }
    }
    return sum() >= 97 && sum() <= 103 ? out.sort((a, b) => b.pct - a.pct) : [];
  };
  // "98% cotton" first, then "cotton 98%"
  const one = (part: string) => {
    const a = read(part, /(\d{1,3}(?:[.,]\d)?)\s*%\s*([a-zà-ÿ][a-zà-ÿ -]{1,40})/g, 2, 1);
    return a.length
      ? a
      : read(part, /([a-zà-ÿ][a-zà-ÿ -]{1,40}?)\s*[:(]?\s*(\d{1,3}(?:[.,]\d)?)\s*%/g, 1, 2);
  };
  const m =
    /(?:outer(?: ?shell| fabric)?|shell|main(?: fabric| material)?|obermaterial|oberstoff|tissu (?:principal|extérieur)|exterior|esterno|upper|body)\s*[:\-–]?\s*([\s\S]{0,160})/.exec(
      t,
    );
  const main = m ? one(m[1]) : [];
  return main.length ? main : one(t);
}
export function careIn(text: string): Care | undefined {
  const t = text.toLowerCase();
  const only =
    /dry ?-?clean(?:ing)? only|nur (?:chemische )?reinigung|nettoyage à sec uniquement|(?:do|must|can) ?not (?:be )?wash|nicht waschen|ne pas laver|no lavar|non lavare/.test(
      t,
    );
  const hand =
    /hand ?-?wash(?! cycle)|handwäsche|lavage à la main|lavar a mano|lavare a mano/.test(t) &&
    !/machine wash/.test(t);
  const temp =
    /(?:wash|wäsche|waschen|lav(?:age|ar|are)|máquina|machine|max\.?|at|bei|à)[^.\n%]{0,30}?\b(20|30|40|50|60|90|95)\s*°?\s*c?\b/.exec(
      t,
    )?.[1];
  const machine =
    /machine ?-?wash|maschinenwäsche|waschmaschine|machine washable|lavable en machine|lavage en machine|lavar a máquina|lavare in lavatrice/.test(
      t,
    ) || !!temp;
  // "Professional dry clean" beside a washing temperature only says that it is allowed
  const dc =
    (only && /clean|reinig|sec\b|seco/.test(t)) ||
    (!hand &&
      !machine &&
      /dry ?-?clean|reinigung|nettoyage à sec|limpieza en seco|lavaggio a secco/.test(t));
  if (!dc && !hand && !machine) {
    return;
  }
  const noTumble =
    /(?:do not|don'?t|not) tumble|(?:not suitable|unsuitable) for tumble|nicht (?:im )?trockner|trocknergeeignet: nein|pas de séchage en machine|ne pas (?:mettre au|sécher en) |no (?:usar )?secadora|dry flat|line dry|liegend trocknen/.test(
      t,
    );
  return {
    wash: dc
      ? 'dryclean'
      : /wool(?:lens)? (?:cycle|programme|wash)|wollwaschgang|wool cycle/.test(t)
        ? 'wool'
        : hand
          ? 'hand'
          : 'machine',
    ...(temp && !dc && { temp: +temp }),
    ...(!dc &&
      !hand &&
      /gentle|delicate|mild (?:cycle|wash|process)|schonwasch|schonend|feinwäsche|délicat|delicad|delicat/.test(
        t,
      ) && { mild: true }),
    tumble: !noTumble && /tumble[ -]dry|trockner/.test(t),
    iron: /do not iron|nicht bügeln|ne pas repasser|no planchar/.test(t)
      ? 0
      : /cool iron|low iron|iron (?:at |on )?(?:a )?(?:low|cool)|110\s*°|lauwarm bügeln/.test(t)
        ? 1
        : 2,
    bleach: /bleach/.test(t) && !/(?:do not|don'?t|not|no) (?:use )?bleach/.test(t),
  };
}
const CUR: [RegExp, string][] = [
  [/£|\bgbp\b/i, 'GBP'],
  [/€|\beur\b|euro/i, 'EUR'],
  [/\bcad\b|ca\$|c\$/i, 'CAD'],
  [/\baud\b|au\$|a\$/i, 'AUD'],
  [/us\$|\$|\busd\b/i, 'USD'],
  [/\bchf\b|\bfr\.\s*\d/i, 'CHF'],
  [/\bsek\b/i, 'SEK'],
  [/\bdkk\b/i, 'DKK'],
  [/\bnok\b/i, 'NOK'],
  [/\bkr\b/i, 'SEK'],
  [/zł|\bpln\b/i, 'PLN'],
  [/¥|\bjpy\b|円/i, 'JPY'],
  [/\btry\b|₺/i, 'TRY'],
  [/\bczk\b|kč/i, 'CZK'],
];
export const amount = (s: string) => {
  const t = s.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  const dec = /[.,](\d{1,2})$/.exec(t);
  const whole = (dec ? t.slice(0, dec.index) : t).replace(/[.,]/g, '');
  const n = +(whole || '0') + (dec ? +dec[1] / 10 ** dec[1].length : 0);
  return Number.isFinite(n) ? n : NaN;
};
export const MONEY =
  /(?:(?:£|€|(?:US|CA|AU|C|A)?\$|¥|₺|\b(?:GBP|EUR|USD|CAD|AUD|CHF|SEK|DKK|NOK|PLN|JPY)\b)\s?\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|(?<![\d/][.,]?)(?:\d{1,3}(?:(?:[.\s]\d{3})+|(?:,\d{3})+)(?!\d)|\d{1,6})(?:[.,]\d{1,2})?\s?(?:(?:£|€|\$|¥|₺)(?!\s?\d)|zł|kr\b|Kč|\b(?:GBP|EUR|USD|CAD|AUD|CHF|SEK|DKK|NOK|PLN|JPY)\b))/gi;
/** Every price in a text, in the order written. */
export const moneyIn = (s: string) =>
  [...s.replace(/\u00a0/g, ' ').matchAll(MONEY)]
    .map(m => ({
      price: amount(m[0]),
      currency: CUR.find(([re]) => re.test(m[0]))?.[1],
      at: m.index,
      text: m[0],
    }))
    .filter(m => m.price > 0 && m.price < 1e5);
const LETTER = '(?:XXS|XS|S/M|M/L|L/XL|XS/S|S|M|L|XL|XXL|XXXL|[2-5]XL)';
const SIZE = new RegExp(
  `^(?:${LETTER}(?:\\s*\\([^)]{1,20}\\))?|(?:EU|UK|US|EUR|IT|FR|DE)?\\s?\\d{1,3}(?:[.,]5|\\s?1/2)?(?:\\s?(?:R|S|L|Regular|Short|Long|EU|UK|US))?|W?\\s?\\d{2}W?\\s?[/xX\\s]\\s?L?\\s?\\d{2}L?|W\\d{2}|\\d{2} ?in|One ?size|O/?S|Einheitsgröße|Taille unique|Talla única|TU)$`,
  'i',
);
const WORDS: Record<string, string> = {
  'extra small': 'XS',
  'x-small': 'XS',
  small: 'S',
  medium: 'M',
  large: 'L',
  'extra large': 'XL',
  'x-large': 'XL',
  'xx-large': 'XXL',
};
export const isSize = (s: string) => SIZE.test(s.trim()) || s.trim().toLowerCase() in WORDS;
/** A size after its label ("Size: M", "Größe 38", "Taille : 40"), or none. */
export const sizeIn = (s: string) => {
  const m = new RegExp(
    `(?:\\bsize|größe|\\bgr\\.|\\btaille|\\btalla|\\btaglia|\\bmaat|\\bstorlek)\\s*[:\\-]?\\s*((?:(?:EU|UK|US|EUR|IT|FR|DE)\\s?)?(?:${LETTER}\\b|W?\\s?\\d{2}\\s?[/xX]\\s?L?\\s?\\d{2}|W\\s?\\d{2}(?:\\s?L\\s?\\d{2})?|\\d{1,3}(?:[.,]5)?|One size|Einheitsgröße|Taille unique|Talla única))`,
    'i',
  ).exec(s);
  return m ? tidySize(m[1]) : null;
};
export const tidySize = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return (
    WORDS[t.toLowerCase()] ??
    (/^(?:one ?size|o\/?s|einheitsgröße|taille unique|talla única|tu)$/i.test(t)
      ? 'One size'
      : /^w?\s?(\d{2})\s?[/x\s]?\s?l\s?(\d{2})$/i.test(t) ||
          /^w?\s?(\d{2})w?\s?[/x]\s?(\d{2})l?$/i.test(t)
        ? t.replace(/^w?\s?(\d{2})\D+(\d{2})l?$/i, '$1/$2')
        : new RegExp(`^${LETTER}$`, 'i').test(t)
          ? t.toUpperCase()
          : t)
  );
};
/** Everything a name and a colour word say about a garment. Only facts the words state; the shade is a stand-in until there is a picture. */
export function describe(name: string, colour?: string | null): Partial<Item> {
  const type = typeOf(name);
  const c = colour?.trim() || colourIn(name);
  const hex = c ? hexOf(c) : null;
  const s = `${name} ${colour ?? ''}`;
  return {
    ...(type && { type }),
    ...(c && { colour: cap(c.toLowerCase() === c || c.toUpperCase() === c ? c.toLowerCase() : c) }),
    ...(hex && { hex }),
    pattern: patternOf(s),
    texture: textureOf(s, type),
    ...((type === 'shell' ||
      /waterproof|water-?repellent|gore-?tex|wasserdicht|imperméable/i.test(name)) && {
      rain: true,
    }),
    ...(/\b(?:running|training|gym|workout|sports?|yoga|cycling|football|tennis|dri-?fit|aeroready)\b/i.test(
      name,
    ) && { sport: true }),
  };
}
