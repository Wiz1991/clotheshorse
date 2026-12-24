// Care labels: fibres, care, size and product number from a photo, read on this server itself. Where the deployment has a model, it reads the label too and the two answers are compared.
// parseLabel() is plain text work. Text recognition makes mistakes, so words are matched loosely, and percentages only count when they add up.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import type { Care, Either, Fibre, Item } from '../../shared/types.ts';
import type { Dresser } from '../context.ts';
import { Fail } from '../store.ts';
import { ask, hasAI } from './ai.ts';
import { blobs, boxBlur } from './cutout.ts';

/* ---------- words ---------- */
/** Lower case, no accents, one kind of space. Portuguese "lã" (wool) would otherwise become the word "la". */
export const plain = (s: string) =>
  s
    .replace(/\bl[ãâ]\b/giu, 'lana')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’`´]/g, "'");
/** Edits needed to turn one word into the other, given up above `max`. */
function edits(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) {
    return max + 1;
  }
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (q[j] < low) {
        low = q[j];
      }
    }
    if (low > max) {
      return max + 1;
    }
    p = q;
  }
  return p[b.length];
}
const FIBRES: Record<string, string> = {
  cotton: 'cotton coton baumwolle algodon cotone algodao katoen bomull',
  polyester: 'polyester poliester poliestere polyestere',
  elastane: 'elastane elasthanne elasthan elastan elastano elastaan spandex lycra',
  polyamide: 'polyamide polyamid poliamida poliammide polyamida nylon',
  viscose: 'viscose viskose viscosa rayon',
  wool: 'wool laine wolle lana wol schurwolle scheerwol lambswool lammwolle',
  'merino wool': 'merino merinos merinowolle merinowol merinowool',
  cashmere: 'cashmere kaschmir cachemire cachemir cachemira caxemira kasjmier',
  silk: 'silk soie seide seda seta zijde',
  linen: 'linen lin leinen lino linho linnen flax flachs vlas',
  acrylic:
    'acrylic acrylique acryl polyacryl polyacrylic acrilico acrilica acrilique polyacrylique',
  modal: 'modal',
  lyocell: 'lyocell liocel tencel',
  cupro: 'cupro',
  acetate: 'acetate acetat acetato acetaat',
  triacetate: 'triacetate triacetat triacetato',
  polyurethane: 'polyurethane polyurethan poliuretano polyurethaan',
  polypropylene: 'polypropylene polypropylen polipropileno polipropilene',
  elastomultiester: 'elastomultiester elasto-multiester elastomultiestere elastomultiesteri',
  leather: 'leather cuir leder cuero pelle couro leer',
  down: 'down daunen daune duvet plumon piumino dons penugem',
  feathers: 'feathers feather plumes federn plumas piume penas veren',
  mohair: 'mohair',
  alpaca: 'alpaca alpaga alpaka',
  angora: 'angora',
  camel: 'camel chameau kamelhaar cammello',
  hemp: 'hemp chanvre hanf canamo canapa hennep',
  ramie: 'ramie',
  jute: 'jute',
  'metallic fibre':
    'lurex metallic metallise metallisee metallisiert metalizada metalizado metallizzata',
  'other fibres': 'autres altre andere otras outras',
};
const WORDS = Object.entries(FIBRES).flatMap(([f, w]) => w.split(' ').map(x => [x, f] as const));
const EXACT = new Map(WORDS);
/** Which fibre a word means, allowing for misread letters in longer words. */
export function fibreOf(word: string): string | null {
  const w = plain(word).replace(/[^a-z-]/g, '');
  if (w.length < 3) {
    return null;
  }
  const e = EXACT.get(w);
  if (e) {
    return e;
  }
  if (w.length < 5) {
    return null;
  }
  const max = w.length > 8 ? 2 : 1;
  let best: string | null = null;
  let d = max + 1;
  for (const [x, f] of WORDS) {
    if (x.length < 5) {
      continue;
    }
    const most = x.length > 8 ? max : 1;
    const q = edits(w, x, most);
    if (q <= most && q < d) {
      d = q;
      best = f;
    }
  }
  return best;
}
type PartName = 'shell' | 'lining' | 'filling' | 'trim';
const PARTS: [PartName, RegExp][] = [
  [
    'lining',
    /\b(?:body |sleeve |hood |pocket )?linings?\b|\bdoublures?\b|\b\w*futter\b|\bforros?\b|\bfoder[ae]\b|\bvoering\b/,
  ],
  [
    'filling',
    /\bfillings?\b|\bpadding\b|\bwadding\b|\brembourrage\b|\bgarnissage\b|\bfullung\b|\bwattierung\b|\brellenos?\b|\bimbottitura\b|\benchimento\b|\bvulling\b/,
  ],
  [
    'trim',
    /\b(?:trims?|trimmings?|rib(?:bing)?|cuffs?|collar|yoke|panels?|insert|contrast|lace|pocket(?:ing| bags?)?|mesh|embroidery|coating|garnitures?|bords?[ -]cotes?|parement|besatz|bundchen|einsatz|kragen|rippe?|spitze|beschichtung|canale|ribete|puno|bordado|costina|bordo|inserti?|collo|rivestimento|punho|gola|boord|kraag)\b/,
  ],
  [
    'shell',
    /\b(?:outer(?: ?shell| fabric| material)?|shell|self|main(?: fabric| material| body)?|body|face|upper|exterieur|tissu (?:principal|exterieur)|dessus|obersto(?:ff|f|tf)|obermaterial|aussenmaterial|hauptmaterial|exterior|tejido principal|cuerpo|esterno|tessuto (?:principale|esterno)|corpo|tecido principal|buitenstof|buitenkant|hoofdmateriaal)\b/,
  ],
];

/* ---------- composition ---------- */
export interface Part {
  name: PartName | null;
  comp: Fibre[] /** percentages add up to 100 */;
  whole: boolean /** how often it was found, labels repeat it in every language */;
  times: number;
}
type Ev = { pct: number; loose?: boolean } | { fibre: string } | { part: PartName };
/** Percentages as text recognition returns them: "98%", "98 °/o", "9896", "989". */
const PCT =
  /(?<![\d.,/-])(100|\d{1,2}(?:[.,]\d)?)\s?(%|°\/?[o0]?|[o0]\/[o0]|\/[o0]\b|[o0]\/|96|9[o0]|[98](?!\d))?(?![\d/-])/g;
function events(text: string): Ev[] {
  const out: Ev[] = [];
  for (const line of plain(text).split('\n')) {
    const at: [number, Ev][] = [];
    for (const m of line.matchAll(PCT)) {
      const n = parseFloat(m[1].replace(',', '.'));
      if (n >= 0.5 && n <= 100) {
        at.push([m.index, { pct: n, ...(m[2] !== '%' && { loose: true }) }]);
      }
    }
    let rest = line;
    for (const [name, re] of PARTS) {
      for (const m of rest.matchAll(new RegExp(re.source, 'g'))) {
        at.push([m.index, { part: name }]);
        rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length);
      }
    }
    const words = [...rest.matchAll(/[a-z][a-z'-]*/g)];
    for (let i = 0; i < words.length; i++) {
      const w = words[i][0];
      const f = fibreOf(w);
      if (!f) {
        continue;
      }
      const near = [words[i - 1]?.[0], words[i + 1]?.[0]].filter(Boolean).join(' ');
      // "organic cotton", "coton biologique"; "merino wool" and "laine merinos" are one fibre, not two
      at.push([
        words[i].index,
        {
          fibre:
            (f === 'cotton' &&
              /\b(?:organic|biologi\w*|bio|organico|ecologico|kba)\b/.test(near)) ||
            (f === 'cotton' && /^bio/.test(w))
              ? 'organic cotton'
              : f === 'wool' && /merin/.test(near)
                ? 'merino wool'
                : f,
        },
      ]);
    }
    out.push(...at.sort((a, b) => a[0] - b[0]).map(x => x[1]));
  }
  return out;
}
/** `first`: the number stands before the fibre ("95% cotton") or after it ("cotton 95%"). */
function group(ev: Ev[], first: boolean): Part[] {
  const out: Part[] = [];
  let name: PartName | null = null;
  let comp: Fibre[] = [];
  let pct: number | null = null;
  let fib: string | null = null;
  const sum = () => comp.reduce((s, c) => s + c.pct, 0);
  const close = () => {
    if (comp.length) {
      out.push({ name, comp, whole: Math.abs(sum() - 100) < 0.6, times: 1 });
    }
    comp = [];
  };
  const add = (f: string, n: number) => {
    if (sum() > 99.4 || sum() + n > 100.6) {
      close();
    }
    const old = comp.find(c => c.fibre === f);
    if (old) {
      old.pct += n;
    } else {
      comp.push({ fibre: f, pct: n });
    }
    if (Math.abs(sum() - 100) < 0.6) {
      close();
    }
  };
  for (const e of ev) {
    if ('part' in e) {
      close();
      name = e.part;
      pct = fib = null;
    } else if (first) {
      if ('pct' in e) {
        pct = e.pct;
      } else if (pct !== null) {
        add(e.fibre, pct);
        pct = null;
      }
    } else if ('fibre' in e) {
      fib ??= e.fibre;
    } else if (fib) {
      add(fib, e.pct);
      fib = null;
    }
  }
  close();
  return out;
}
/** Every part of the garment with its fibres, the main fabric first. */
export function composition(text: string): Part[] {
  const ev = events(text);
  const score = (p: Part[]) =>
    p.reduce((s, x) => s + (x.whole ? 10 * (x.comp.length > 1 ? 1.5 : 1) : -2), 0);
  const a = group(ev, true);
  const b = group(ev, false);
  const all = score(b) > score(a) ? b : a;
  const out: Part[] = [];
  for (const p of all) {
    const key = (x: Part) =>
      [...x.comp]
        .sort((m, n) => (m.fibre < n.fibre ? -1 : 1))
        .map(c => c.fibre + c.pct)
        .join();
    const old = out.find(o => key(o) === key(p) && (o.name === p.name || !o.name || !p.name));
    if (old) {
      old.times++;
      old.name ??= p.name;
    } else {
      out.push({ ...p });
    }
  }
  // a half-read repeat of something that was also read whole says nothing new
  const whole = out.filter(p => p.whole);
  const kept = whole.length
    ? [
        ...whole,
        ...out.filter(
          p =>
            !p.whole &&
            p.name &&
            p.comp.length &&
            !whole.some(w => w.name === p.name || !w.name) &&
            p.comp.reduce((s, c) => s + c.pct, 0) > 40,
        ),
      ]
    : out;
  const rank = (p: Part) =>
    p.name === 'shell'
      ? 0
      : p.name === null
        ? 1
        : p.name === 'lining'
          ? 2
          : p.name === 'filling'
            ? 3
            : 4;
  return kept
    .map((p, i) => ({ p, i }))
    .sort(
      (a, b) =>
        rank(a.p) - rank(b.p) || +b.p.whole - +a.p.whole || b.p.times - a.p.times || a.i - b.i,
    )
    .map(x => x.p);
}

/* ---------- care ---------- */
/** Is this phrase somewhere in the text, give or take a few misread letters? It has to start and end with whole words: "elastaNO LAVAR a maquina" does not say "no lavar". */
function find(text: string, phrase: string): { from: number; to: number } | null {
  const letter = (i: number) => /[a-z]/.test(text[i] ?? ' ');
  for (let i = text.indexOf(phrase); i >= 0; i = text.indexOf(phrase, i + 1)) {
    if (!letter(i - 1)) {
      return { from: i, to: i + phrase.length };
    }
  }
  const n = phrase.length;
  const max = n < 9 ? 0 : n < 14 ? 1 : n < 22 ? 2 : 3;
  if (!max) {
    return null;
  }
  let p = Array.from({ length: n + 1 }, (_, k) => k);
  let from = new Array(n + 1).fill(0);
  let best = max + 1;
  let hit: { from: number; to: number } | null = null;
  for (let k = 1; k <= text.length; k++) {
    const q = [letter(k - 1) && letter(k) ? 99 : 0];
    const o = [k];
    for (let j = 1; j <= n; j++) {
      const a = p[j] + 1;
      const b = q[j - 1] + 1;
      const c = p[j - 1] + (text[k - 1] === phrase[j - 1] ? 0 : 1);
      if (c <= a && c <= b) {
        q[j] = c;
        o[j] = from[j - 1];
      } else if (a <= b) {
        q[j] = a;
        o[j] = from[j];
      } else {
        q[j] = b;
        o[j] = o[j - 1];
      }
    }
    if (q[n] < best && !letter(k)) {
      best = q[n];
      hit = { from: o[n], to: k };
    }
    p = q;
    from = o;
  }
  return hit;
}
// "do not" phrases come first and are taken out of the text, so that "do not tumble dry" is not also read as "tumble dry".
const CARE: [string, string][] = [
  [
    'nodry',
    'do not dry clean|do not dryclean|ne pas nettoyer a sec|pas de nettoyage a sec|nettoyage a sec interdit|nicht chemisch reinigen|keine chemische reinigung|no limpiar en seco|no lavar en seco|non lavare a secco|nao limpar a seco|nao lavar a seco|niet chemisch reinigen|niet stomen',
  ],
  [
    'notumble',
    "do not tumble dry|do not tumble|no tumble dry|ne pas secher en machine|ne pas secher au seche-linge|sechage en machine interdit|ne pas mettre au seche-linge|pas de seche-linge|nicht im trockner trocknen|nicht im waschetrockner trocknen|nicht in den trockner|nicht im tumbler trocknen|nicht trommeltrocknen|nicht fur den trockner geeignet|no usar secadora|no secar en secadora|no secar a maquina|no meter en la secadora|non asciugare in asciugatrice|non asciugare a macchina|non usare l'asciugatrice|nao secar na maquina|nao usar maquina de secar|nao secar a maquina|niet in de droger|niet in de droogtrommel|niet in de wasdroger|niet machinaal drogen|niet drogen in de droogtrommel",
  ],
  [
    'nobleach',
    'do not bleach|no bleach|ne pas blanchir|ne pas javelliser|ne pas utiliser de javel|pas de javel|chlorage interdit|blanchiment interdit|nicht bleichen|no usar lejia|no utilizar lejia|no blanquear|non candeggiare|non usare candeggina|nao usar lixivia|nao branquear|nao utilizar lixivia|nao usar alvejante|niet bleken|geen bleekmiddel|non-chlorine bleach|non chlorine bleach',
  ],
  [
    'noiron',
    'do not iron|ne pas repasser|nicht bugeln|no planchar|non stirare|nao passar a ferro|nao engomar|nao passar|niet strijken',
  ],
  ['nowash', 'do not wash|ne pas laver|nicht waschen|no lavar|non lavare|nao lavar|niet wassen'],
  [
    'dry',
    'dry clean only|dryclean only|professional dry clean|specialist dry clean|dry clean|nettoyage a sec|nettoyer a sec|chemische reinigung|chemisch reinigen|limpieza en seco|limpiar en seco|lavar en seco|lavare a secco|lavaggio a secco|pulire a secco|limpeza a seco|limpar a seco|lavar a seco',
  ],
  [
    'hand',
    'hand wash|handwash|wash by hand|laver a la main|lavage a la main|handwasche|von hand waschen|mit der hand waschen|lavar a mano|lavado a mano|lavare a mano|lavaggio a mano|lavar a mao|lavagem a mao|handwas|met de hand wassen',
  ],
  [
    'woolwash',
    'wool wash|wool cycle|wool programme|wool program|programme laine|cycle laine|wollwaschgang|wollprogramm|wollwasche|programa lana|programa para lana|ciclo lana|programma lana|programa de la|wolprogramma|wolwasprogramma',
  ],
  [
    'machine',
    'machine wash|machine washable|wash in machine|lavage en machine|laver en machine|lavable en machine|maschinenwasche|in der maschine waschen|maschinenwaschbar|waschmaschine|lavar a maquina|lavar en lavadora|lavado a maquina|lavare in lavatrice|lavaggio in lavatrice|lavabile in lavatrice|lavare a macchina|lavar na maquina|lavar a maquina|lavagem a maquina|machinewas|wassen in de machine|wassen in de wasmachine|wasmachine',
  ],
  [
    'tumble',
    'tumble dry|tumble dryer|sechage en machine|secher en machine|seche-linge|im trockner trocknen|trocknergeeignet|im waschetrockner|secar en secadora|secadora|asciugare in asciugatrice|asciugatrice|secar na maquina|maquina de secar|in de droger|droogtrommel|machinaal drogen',
  ],
  [
    'cooliron',
    'cool iron|low iron|iron low|iron on low|iron at low|iron cool|repasser a basse temperature|repassage a basse temperature|repasser a faible temperature|fer doux|fer tiede|massig heiss bugeln|bei niedriger temperatur bugeln|nicht heiss bugeln|bugeln mit geringer temperatur|planchar a baja temperatura|plancha a baja temperatura|plancha suave|plancha tibia|stirare a bassa temperatura|ferro tiepido|passar a ferro a baixa temperatura|engomar a baixa temperatura|strijken op lage temperatuur|lauw strijken|koel strijken|max 110|maximum 110',
  ],
  [
    'iron',
    'warm iron|hot iron|medium iron|iron medium|iron warm|iron on medium|iron hot|repasser a temperature moyenne|repasser a haute temperature|fer moyen|fer chaud|heiss bugeln|bugeln mit mittlerer temperatur|bei mittlerer temperatur bugeln|planchar a temperatura media|planchar a alta temperatura|plancha media|stirare a temperatura media|stirare a media temperatura|stirare ad alta temperatura|ferro medio|passar a ferro a temperatura media|engomar a temperatura media|strijken op gemiddelde temperatuur|strijken op middelhoge temperatuur|heet strijken',
  ],
  [
    'cold',
    'wash cold|cold wash|machine wash cold|a froid|kalt waschen|kaltwasche|agua fria|acqua fredda|koud wassen',
  ],
  [
    'mild',
    'delicate|gentle cycle|gentle|delicat|schonwaschgang|feinwasche|ciclo delicado|delicado|ciclo delicato|delicato|fijnwas',
  ],
];
export interface CareRead {
  care?: Care /** what the words did not say, filled with the careful choice */;
  missing: ('drying' | 'ironing' | 'bleaching')[];
}
export function careOf(text: string): CareRead {
  let t = ' ' + plain(text).replace(/\s+/g, ' ') + ' ';
  const has = new Set<string>();
  const all = t;
  // several languages say the same thing: take out every one of them before looking for the next kind
  for (const [k, list] of CARE) {
    for (const p of list.split('|')) {
      for (let i = 0; i < 6; i++) {
        const f = find(t, p);
        if (!f) {
          break;
        }
        has.add(k);
        t = t.slice(0, f.from) + ' # ' + t.slice(f.to);
      }
    }
  }
  const temps = [
    ...all.matchAll(/(?<!\d)(20|30|40|50|60|70|95)\s?(?:[°º*'"o]\s?c?\b|[°º*]|c\b|9c\b|deg|grad)/g),
  ].map(m => +m[1]);
  const temp = temps.length
    ? temps.sort(
        (a, b) => temps.filter(x => x === b).length - temps.filter(x => x === a).length || a - b,
      )[0]
    : has.has('cold')
      ? 30
      : undefined;
  const wash: Care['wash'] | null = has.has('hand')
    ? 'hand'
    : has.has('woolwash')
      ? 'wool'
      : has.has('machine') || (temp !== undefined && !has.has('nowash'))
        ? 'machine'
        : has.has('dry')
          ? 'dryclean'
          : has.has('nowash')
            ? has.has('nodry')
              ? 'wipe'
              : 'dryclean'
            : null;
  if (!wash) {
    return { missing: [] };
  }
  const missing: CareRead['missing'] = [];
  if (wash !== 'dryclean' && !has.has('tumble') && !has.has('notumble')) {
    missing.push('drying');
  }
  if (!has.has('noiron') && !has.has('cooliron') && !has.has('iron')) {
    missing.push('ironing');
  }
  return {
    missing,
    care: {
      wash,
      ...(temp &&
        wash !== 'dryclean' &&
        wash !== 'wipe' && {
          temp: wash === 'hand' || wash === 'wool' ? Math.min(temp, 40) : temp,
        }),
      ...(wash === 'machine' && has.has('mild') && { mild: true }),
      tumble: has.has('tumble') && !has.has('notumble'),
      iron: has.has('noiron') ? 0 : has.has('iron') && !has.has('cooliron') ? 2 : 1,
      bleach: false,
    },
  };
}

/* ---------- size, number, brand ---------- */
const BRANDS = [
  'UNIQLO',
  'ZARA',
  'H&M',
  'COS',
  'ARKET',
  'MANGO',
  'NIKE',
  'ADIDAS',
  'MASSIMO DUTTI',
  'PULL&BEAR',
  'BERSHKA',
  'STRADIVARIUS',
  "LEVI'S",
  'GAP',
  'BANANA REPUBLIC',
  'OLD NAVY',
  'WEEKDAY',
  'MONKI',
  '& OTHER STORIES',
  'ASOS',
  'TOPSHOP',
  'NEXT',
  'M&S',
  'PRIMARK',
  'GU',
  'MUJI',
  'LULULEMON',
  'PATAGONIA',
  'THE NORTH FACE',
  "ARC'TERYX",
  'CARHARTT',
  'RALPH LAUREN',
  'TOMMY HILFIGER',
  'CALVIN KLEIN',
  'LACOSTE',
  'HUGO BOSS',
  'SCOTCH & SODA',
  'G-STAR',
  'JACK & JONES',
  'SELECTED',
  'ONLY',
  'VERO MODA',
  'ESPRIT',
  'S.OLIVER',
  'BENETTON',
  'DIESEL',
  'PUMA',
  'NEW BALANCE',
  'REEBOK',
  'CONVERSE',
  'VANS',
  'DR. MARTENS',
  'REISS',
  'TED BAKER',
  'ALLSAINTS',
  'SANDRO',
  'MAJE',
  'A.P.C.',
  'ACNE STUDIOS',
  'STONE ISLAND',
  'BARBOUR',
  'SUPERDRY',
  'FRED PERRY',
  'BEN SHERMAN',
  'EVERLANE',
  'J.CREW',
  'MADEWELL',
];
const NICE: Record<string, string> = {
  UNIQLO: 'Uniqlo',
  COS: 'COS',
  GAP: 'Gap',
  ASOS: 'ASOS',
  GU: 'GU',
  MUJI: 'Muji',
  'M&S': 'M&S',
  'H&M': 'H&M',
  "LEVI'S": "Levi's",
  "ARC'TERYX": "Arc'teryx",
  'A.P.C.': 'A.P.C.',
  'J.CREW': 'J.Crew',
  'S.OLIVER': 's.Oliver',
  'G-STAR': 'G-Star',
  LULULEMON: 'lululemon',
  'PULL&BEAR': 'Pull&Bear',
  ALLSAINTS: 'AllSaints',
  'DR. MARTENS': 'Dr. Martens',
};
/** Product numbers with a shape of their own: Inditex 0000/000/000, H&M 7+3 digits, Nike AA0000-000, Uniqlo 6 digits. */
export function codeOf(text: string, brand?: string): { code: string; shop?: string } | null {
  const t = text.replace(/[|]/g, '/');
  let m = /(?<![\d/])(\d{4})\s?\/\s?(\d{3})\s?\/\s?(\d{3})(?![\d/])/.exec(t);
  if (m) {
    return { code: `${m[1]}/${m[2]}/${m[3]}` };
  }
  m = /(?<![A-Z0-9])([A-Z]{2}\d{4})\s?-\s?(\d{3})(?!\d)/.exec(t);
  if (m) {
    return { code: `${m[1]}-${m[2]}`, shop: 'Nike' };
  }
  m = /(?<!\d)([01]\d{6})[\s-]?(\d{3})(?!\d)/.exec(t);
  if (
    m &&
    (/h\s?&\s?m|hennes|\bcos\b|arket|weekday|monki/i.test(t) || m[1][0] === '0' || m[1][0] === '1')
  ) {
    return { code: m[1] + m[2] };
  }
  m = /(?<![\d/])(\d{4})\s?\/\s?(\d{3})(?![\d/])/.exec(t);
  if (m) {
    return { code: `${m[1]}/${m[2]}` };
  }
  m = /(?<![\d-])(?:\d{2,3}-)?(4\d{5})(?!\d)/.exec(t);
  if (m && (/uniqlo/i.test(t) || brand === 'Uniqlo' || /\d{2,3}-4\d{5}/.test(t))) {
    return { code: m[1], shop: 'Uniqlo' };
  }
  return null;
}
const LETTER = '(?:[2-6]\\s?)?X{0,3}[SL]|X{1,3}[SL]|[SML]|[2-6]XL';
export function sizeOf(text: string): { size: string; sure: boolean } | null {
  const t = plain(text).toUpperCase();
  let m = /\bW\s?(\d{2})\s?[\/X-]?\s?L\s?(\d{2})\b/.exec(t);
  if (m) {
    return { size: `W${m[1]} L${m[2]}`, sure: true };
  }
  m = new RegExp(
    `(?:^|[\\s:/(])(?:SIZE|TAILLE|GROSSE|GR\\.|TALLA|TAGLIA|TAMANHO|TAM\\.|MAAT)\\s?[:.]?\\s?(?:EUR?|INT|UK|US)?\\s?(${LETTER}|\\d{2,3}(?:[.,]5)?|ONE SIZE)(?![A-Z0-9%°/])`,
    'm',
  ).exec(t);
  if (m) {
    return { size: m[1].replace(/\s/g, ''), sure: true };
  }
  m = new RegExp(
    `(?:^|\\s)(EUR?|INT|UK|US|USA|IT|FR)\\s?[:.]?\\s?(${LETTER}|\\d{1,2}(?:[.,]5)?)(?![A-Z0-9%°/])`,
    'm',
  ).exec(t);
  if (m && (/\D/.test(m[2][0]) || +m[2] >= 4)) {
    return {
      size: /^\d/.test(m[2])
        ? `${m[1] === 'EUR' ? 'EU' : m[1] === 'USA' ? 'US' : m[1]} ${m[2]}`
        : m[2],
      sure: true,
    };
  }
  // a letter alone on its line is most likely the size, but it may be noise
  m = new RegExp(`^\\s*(${LETTER})\\s*$`, 'm').exec(t);
  return m ? { size: m[1].replace(/\s/g, ''), sure: m[1].length > 1 } : null;
}
export interface LabelFacts extends CareRead {
  /** two attempts gave different fibres */ doubt?: boolean;
  parts: Part[];
  size?: string;
  sizeSure?: boolean;
  code?: string;
  brand?: string;
  text: string;
}
export function parseLabel(text: string): LabelFacts {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
  const up = plain(lines.join('\n')).toUpperCase();
  const name = BRANDS.filter(b =>
    new RegExp(
      `(?:^|\\n)[^A-Z0-9\\n]*${b.replace(/[.*+?^${}()|[\]\\&]/g, x => (x === '&' ? '\\s?&\\s?' : '\\' + x))}[^A-Z0-9\\n]*(?:$|\\n)`,
    ).test(up),
  ).sort((a, b) => b.length - a.length)[0];
  const tidy = (b: string) =>
    NICE[b] ?? b.toLowerCase().replace(/(^|[\s&-])([a-z])/g, (_, a, c) => a + c.toUpperCase());
  const code = codeOf(lines.join('\n').toUpperCase(), name && tidy(name));
  const size = sizeOf(lines.join('\n'));
  const brand = name ? tidy(name) : code?.shop;
  return {
    parts: composition(text),
    ...careOf(text),
    ...(size && { size: size.size, sizeSure: size.sure }),
    ...(code && { code: code.code }),
    ...(brand && { brand }),
    text: lines.join('\n').slice(0, 4000),
  };
}

/* ---------- text recognition ---------- */
export const ocrDir = () =>
  join(
    process.env.MODELS_DIR ??
      join(process.env.DATA_DIR ?? join(import.meta.dirname, '..', '..', 'data'), 'models'),
    'ocr',
  );
const LANGS = ['eng', 'fra', 'deu', 'spa', 'ita', 'por', 'nld'];
export const hasOcr = () => existsSync(join(ocrDir(), 'eng.traineddata'));
/** Every language is there. While one is missing, a label that cannot be read is not blamed on the photo. */
export const ocrWhole = () => LANGS.every(l => existsSync(join(ocrDir(), `${l}.traineddata`)));
type Engine = import('tesseract.js').Worker;
let engine: Promise<Engine> | undefined;
let idle: NodeJS.Timeout | undefined;
/** Data comes from disk only: without langPath the library would fetch it from the internet. */
async function reader(): Promise<Engine> {
  clearTimeout(idle);
  engine ??= (async () => {
    const { createWorker, OEM } = await import('tesseract.js');
    const langs = LANGS.filter(l => existsSync(join(ocrDir(), `${l}.traineddata`)));
    const w = await createWorker(langs, OEM.LSTM_ONLY, {
      langPath: ocrDir(),
      gzip: false,
      cacheMethod: 'none',
      errorHandler: () => {},
    });
    await w.setParameters(
      {
        user_defined_dpi: '300',
        debug_file: '/dev/null',
      } as any /* else it logs every speck it sees */,
    );
    return w;
  })();
  engine.catch(() => {
    engine = undefined;
  });
  const w = await engine;
  idle = setTimeout(stopLabel, 5 * 60_000).unref();
  return w;
}
export async function stopLabel() {
  clearTimeout(idle);
  const e = engine;
  engine = undefined;
  await (await e?.catch(() => undefined))?.terminate();
}

/** Share of edges around a letter. Print measured .2 to .55, woven cloth .7 and up. */
const BUSY = 0.62;
/** Shapes that look like letters: strong contrast against their surroundings, not too thin, solid or huge, and about as tall as most others. Shapes in busy surroundings are weave, not print: paper is quiet between the letters. What is left comes back in blocks that lie together. */
interface Glyphs {
  ids: Int32Array /** 1 for each shape of this block */;
  keep: Uint8Array;
  height: number;
  count: number;
  dark: boolean /** 0 to 1: how empty the paper around the letters is */;
  quiet: number /** cloth with a coarse weave lies around it */;
  cloth: boolean /** middles of the letters */;
  at: number[][];
}
function glyphs(g: ArrayLike<number>, w: number, h: number): Glyphs[] {
  const f = Float32Array.from(g);
  const r = Math.max(6, Math.round(Math.max(w, h) / 70));
  const m = boxBlur(f, w, h, r);
  const sq = boxBlur(
    f.map(v => v * v),
    w,
    h,
    r,
  );
  const sd = new Float32Array(f.length);
  for (let i = 0; i < sd.length; i++) {
    sd[i] = Math.sqrt(Math.max(0, sq[i] - m[i] * m[i]));
  }
  const sorted = Float32Array.from(sd).sort();
  const grain = sorted[sorted.length >> 1] * 1.3;
  const strong = sorted[(sd.length * 0.97) | 0];
  const needs = [strong * 0.45, strong * 0.18]
    .map(v => Math.max(4, v))
    .filter((v, i) => !i || v > grain); // black print, then pale print next to hard edges
  const out: Glyphs[] = [];
  for (const need of needs) {
    for (const s of [1, -1]) {
      const on = new Uint8Array(f.length);
      for (let i = 0; i < on.length; i++) {
        if (sd[i] > need && (m[i] - f[i]) * s > sd[i] * 0.3) {
          on[i] = 1;
        }
      }
      const { id, list } = blobs(on, w, h);
      const tall = list.map((b, i) => {
        if (!i) {
          return 0;
        }
        const bw = b.x1 - b.x0 + 1;
        const bh = b.y1 - b.y0 + 1;
        const t = Math.max(bw, bh);
        return t >= 5 &&
          t < Math.min(w, h) / 5 &&
          Math.min(bw, bh) > t * 0.12 &&
          b.n > bw * bh * 0.16 &&
          b.n < bw * bh * 0.92 &&
          b.x0 > 0 &&
          b.y0 > 0 &&
          b.x1 < w - 1 &&
          b.y1 < h - 1
          ? t
          : 0;
      });
      const hs = tall.filter(Boolean).sort((a, b) => a - b);
      if (hs.length < 6) {
        continue;
      }
      // letters agree on a height; pick the height most shapes share
      let mid = 0;
      let most = 0;
      for (let i = 0; i < hs.length; i += Math.max(1, hs.length >> 6)) {
        const n = hs.filter(v => v > hs[i] * 0.72 && v < hs[i] * 1.35).length * Math.sqrt(hs[i]);
        if (n > most) {
          most = n;
          mid = hs[i];
        }
      }
      const keep = Uint8Array.from(tall, t => (t > mid * 0.6 && t < mid * 1.6 ? 1 : 0));
      const ink: number[] = [];
      for (let i = 0; i < id.length; i += 3) {
        if (keep[id[i]]) {
          ink.push(Math.abs(m[i] - f[i]));
        }
      }
      const edge = (ink.sort((a, b) => a - b)[ink.length >> 1] ?? 0) * 0.55;
      const busy = new Float32Array(f.length);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (Math.abs(f[i + 1] - f[i - 1]) + Math.abs(f[i + w] - f[i - w]) > edge) {
            busy[i] = 1;
          }
        }
      }
      const near = boxBlur(busy, w, h, Math.round(mid * 1.5));
      const at = list.map(b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]);
      // letters that lie together, found through a grid so that thousands of shapes stay cheap
      const woven: number[] = [];
      const cell = mid * 3.2;
      const grid = new Map<string, number[]>();
      const up = list.map((_, i) => i);
      const root = (i: number): number => {
        while (up[i] !== i) {
          i = up[i] = up[up[i]];
        }
        return i;
      };
      for (let i = 1; i < list.length; i++) {
        if (keep[i]) {
          if (near[Math.round(at[i][1]) * w + Math.round(at[i][0])] > BUSY) {
            keep[i] = 0;
            woven.push(i);
            continue;
          }
          const k = `${(at[i][0] / cell) | 0},${(at[i][1] / cell) | 0}`;
          grid.get(k)?.push(i) ?? grid.set(k, [i]);
        }
      }
      for (const [k, a] of grid) {
        const [gx, gy] = k.split(',').map(Number);
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = -1; dx < 2; dx++) {
            for (const j of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
              for (const i of a) {
                if (
                  i !== j &&
                  Math.abs(at[i][0] - at[j][0]) < cell &&
                  Math.abs(at[i][1] - at[j][1]) < cell
                ) {
                  up[root(i)] = root(j);
                }
              }
            }
          }
        }
      }
      const by = new Map<number, number[]>();
      for (let i = 1; i < list.length; i++) {
        if (keep[i]) {
          const q = root(i);
          by.get(q)?.push(i) ?? by.set(q, [i]);
        }
      }
      const around = (i: number) => near[Math.round(at[i][1]) * w + Math.round(at[i][0])];
      const calm = (b: number[]) => {
        const m = b.map(around).sort((x, y) => x - y)[b.length >> 1];
        return b.filter(i => around(i) < Math.max(m * 1.45, m + 0.1) || !woven.push(i));
      }; // cloth that touches the label is busier than the print on it
      for (const b of [...by.values()]
        .map(calm) /* all of them first: it also fills `woven` */
        .filter(b => b.length >= 6)
        .sort((a, b) => b.length - a.length)
        .slice(0, 3)) {
        const only = new Uint8Array(list.length);
        let n = 0;
        const xs = b.map(i => at[i][0]);
        const ys = b.map(i => at[i][1]);
        const [xa, xb, ya, yb] = [
          Math.min(...xs),
          Math.max(...xs),
          Math.min(...ys),
          Math.max(...ys),
        ];
        const beside = woven.filter(
          i =>
            at[i][0] > xa - mid * 5 &&
            at[i][0] < xb + mid * 5 &&
            at[i][1] > ya - mid * 5 &&
            at[i][1] < yb + mid * 5,
        ).length;
        for (const i of b) {
          only[i] = 1;
          n += around(i);
        }
        out.push({
          ids: id,
          keep: only,
          height: mid,
          count: b.length,
          dark: s === 1,
          quiet: 1 - n / b.length,
          cloth: beside > b.length * 0.15,
          at: b.map(i => at[i]),
        });
      }
    }
  }
  return out;
}
/** How the lines of text run: the angle that makes them level, found from how sharply rows of ink and rows of paper alternate, and where the text is. */
export interface Lines {
  angle: number;
  box: [number, number, number, number];
  height: number;
  dark: boolean;
  count: number /** how clearly rows of text and rows of nothing alternate; noise stays near 1 */;
  clear: number;
  cloth: boolean /** middles of the letters after levelling, from the middle of the photo */;
  at: number[][];
}
export function lines(g: ArrayLike<number>, w: number, h: number): Lines[] {
  const found: Lines[] = [];
  for (const { ids, keep, height, count, dark, quiet, cloth, at } of glyphs(g, w, h)) {
    const pts: number[] = [];
    let n = 0;
    for (const k of ids) {
      if (k && keep[k]) {
        n++;
      }
    }
    const skip = Math.max(1, Math.floor(n / 25000));
    let k = 0;
    let seed = 1;
    const jit = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5; // off the pixel grid, which has lines of its own at 45 degrees
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] && keep[ids[i]] && k++ % skip === 0) {
        pts.push((i % w) - w / 2 + jit(), ((i / w) | 0) - h / 2 + jit());
      }
    }
    const R = Math.ceil(Math.hypot(w, h) / 2) + 4;
    const row = new Float32Array(R * 2);
    const gap = Math.max(2, Math.round(height / 5));
    const score = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      const c = Math.cos(a);
      const q = Math.sin(a);
      row.fill(0);
      for (let i = 0; i < pts.length; i += 2) {
        const v = pts[i] * q + pts[i + 1] * c + R;
        const f = v | 0;
        row[f] += 1 - v + f;
        row[f + 1] += v - f;
      }
      let e = 0;
      for (let i = gap; i < row.length; i++) {
        e += (row[i] - row[i - gap]) ** 2;
      }
      return e;
    };
    let angle = 0;
    let top = -1;
    const all: number[] = [];
    for (let a = -45; a < 135; a += 1.5) {
      const v = score(a);
      all.push(v);
      if (v > top) {
        top = v;
        angle = a;
      }
    }
    const mid = all.sort((a, b) => a - b)[all.length >> 1];
    for (const step of [0.75, 0.4, 0.2]) {
      for (const a of [angle - step, angle + step]) {
        const v = score(a);
        if (v > top) {
          top = v;
          angle = a;
        }
      }
    }
    const clear = (top / (mid || 1)) * Math.min(1, count / 24) * quiet ** 2 * 2.5;
    const a = (angle * Math.PI) / 180;
    const c = Math.cos(a);
    const q = Math.sin(a);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < pts.length; i += 2) {
      xs.push(pts[i] * c - pts[i + 1] * q);
      ys.push(pts[i] * q + pts[i + 1] * c);
    }
    xs.sort((a, b) => a - b);
    ys.sort((a, b) => a - b);
    const m = xs.length - 1;
    const t = (m * 0.002) | 0;
    const py = height * 2;
    const px = py + (xs[m] - xs[0]) * 0.15;
    found.push({
      angle,
      box: [xs[t] - px, ys[t] - py, xs[m - t] + px, ys[m - t] + py],
      height,
      dark,
      count,
      clear,
      cloth,
      at: at.map(([x, y]) => [
        (x - w / 2) * c - (y - h / 2) * q,
        (x - w / 2) * q + (y - h / 2) * c,
      ]),
    }); // generous, because letters that ran together were not counted
  }
  return found.sort((a, b) => b.clear - a.clear);
}
interface Sheet {
  full: Buffer;
  w: number;
  h: number /** where print was found, best first; sizes in pixels of the full photo */;
  blocks: Lines[];
}
export async function sheetOf(photo: Buffer): Promise<Sheet> {
  const { data: full, info } = await sharp(photo, { limitInputPixels: 80e6 })
    .rotate()
    .greyscale()
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const all: Lines[] = [];
  // small print needs the large copy, large or noisy print the small one
  for (const side of [1700, 700]) {
    const k = Math.min(1, side / Math.max(info.width, info.height));
    const w = Math.round(info.width * k);
    const h = Math.round(info.height * k);
    const g = await sharp(full, { raw: { width: info.width, height: info.height, channels: 1 } })
      .resize(w, h, { fit: 'fill' })
      .toColourspace('b-w')
      .blur(0.8)
      .raw()
      .toBuffer();
    for (const l of lines(g, w, h)) {
      all.push({
        ...l,
        height: l.height / k,
        box: l.box.map(v => v / k) as Lines['box'],
        at: l.at.map(p => p.map(v => v / k)),
      });
    }
    if (k === 1 && Math.max(w, h) <= 700) {
      break;
    }
  }
  // the same print is often found twice; keep the clearer one
  const mid = (l: Lines) => {
    const a = (-l.angle * Math.PI) / 180;
    const x = (l.box[0] + l.box[2]) / 2;
    const y = (l.box[1] + l.box[3]) / 2;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  };
  const blocks: Lines[] = [];
  for (const l of all.sort((a, b) => b.clear - a.clear)) {
    if (
      !blocks.some(
        b =>
          b.dark === l.dark &&
          Math.hypot(mid(b)[0] - mid(l)[0], mid(b)[1] - mid(l)[1]) <
            Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]) * 0.3,
      )
    ) {
      blocks.push(l);
    }
  }
  return { full, w: info.width, h: info.height, blocks };
}
/** Level, letters about 34 pixels tall, evenly lit, black on white. */
export async function clean(
  sh: Sheet,
  turn: 0 | 90 | 180 | 270 = 0,
  zoom = 1,
  block = sh.blocks[0],
  only = true,
): Promise<Buffer> {
  const { w, h } = sh;
  const {
    angle,
    box: [x0, y0, x1, y1],
    height,
    dark,
  } = block ?? {
    angle: 0,
    box: [-w / 2, -h / 2, w / 2, h / 2],
    height: Math.max(w, h) / 40,
    dark: true,
  };
  const at = only ? block?.at : undefined;
  const z = Math.max(0.1, Math.min(4, (34 / height) * zoom, 2600 / Math.max(x1 - x0, y1 - y0)));
  const lw = Math.round(w * z);
  const lh = Math.round(h * z);
  const level = await sharp(
    await sharp(sh.full, { raw: { width: w, height: h, channels: 1 } })
      .resize(lw, lh, { fit: 'fill', kernel: z > 1 ? 'cubic' : 'lanczos3' })
      .toColourspace('b-w')
      .raw()
      .toBuffer(),
    { raw: { width: lw, height: lh, channels: 1 } },
  )
    .rotate(angle, { background: '#808080' })
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });
  // grain (night photos) makes the reader slow and unsure: take it out when there is a lot of it
  let grit = 0;
  let dots = 0;
  for (let i = 1; i < level.data.length - 1; i += 7) {
    const e = Math.abs(2 * level.data[i] - level.data[i - 1] - level.data[i + 1]);
    if (e < 60) {
      grit += e;
      dots++;
    }
  }
  if (grit / dots > 6) {
    level.data = await sharp(level.data, {
      raw: { width: level.info.width, height: level.info.height, channels: 1 },
    })
      .median(3)
      .blur(0.7)
      .toColourspace('b-w')
      .raw()
      .toBuffer();
  }
  const W = level.info.width;
  const H = level.info.height;
  const left = Math.max(0, Math.round(W / 2 + x0 * z));
  const top = Math.max(0, Math.round(H / 2 + y0 * z));
  const cw = Math.max(20, Math.min(W - left, Math.round((x1 - x0) * z)));
  const ch = Math.max(20, Math.min(H - top, Math.round((y1 - y0) * z)));
  const c = await sharp(level.data, { raw: { width: W, height: H, channels: 1 } })
    .extract({ left, top, width: cw, height: ch })
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  const n = cw * ch;
  const f = Float32Array.from(c, v => (dark ? v : 255 - v));
  const r = Math.round(30 * zoom);
  const mean = boxBlur(f, cw, ch, r);
  const sq = boxBlur(
    f.map(v => v * v),
    cw,
    ch,
    r,
  );
  const sd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    sd[i] = Math.sqrt(Math.max(0, sq[i] - mean[i] * mean[i]));
  }
  // where there is no ink nothing is amplified, so the grain of the ribbon stays pale
  const floor = Float32Array.from(sd).sort()[(n * 0.8) | 0] * 0.75;
  const o = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    const q = (f[i] - mean[i]) / Math.max(sd[i], floor, 5);
    o[i] = Math.max(0, Math.min(255, 235 + q * 105));
  }
  // only the lines that were found, with a little room: cloth beside the label would be read as words
  if (at) {
    const on = new Uint8Array(n);
    const H2 = height * z;
    const fill = (xa: number, xb: number, y: number) => {
      for (let v = Math.max(0, Math.round(y - H2 * 1.25)); v < Math.min(ch, y + H2 * 1.25); v++) {
        on.fill(
          1,
          v * cw + Math.max(0, Math.min(cw, Math.round(xa - H2 * 2.2))),
          v * cw + Math.max(0, Math.min(cw, Math.round(xb + H2 * 2.2))),
        );
      }
    };
    const ps = at
      .map(([x, y]) => [W / 2 + x * z - left, level.info.height / 2 + y * z - top])
      .sort((a, b) => a[0] - b[0]);
    ps.forEach(([x, y], i) => {
      const next = ps.slice(i + 1).find(p => Math.abs(p[1] - y) < H2 * 0.7);
      fill(x, next && next[0] - x < H2 * 7 ? next[0] : x, y);
    }); // a gap within a line belongs to it
    for (let i = 0; i < n; i++) {
      if (!on[i]) {
        o[i] = 255;
      }
    }
  }
  return sharp(o, { raw: { width: cw, height: ch, channels: 1 } })
    .rotate(turn)
    .extend({ top: 24, bottom: 24, left: 24, right: 24, background: '#fff' })
    .png({ compressionLevel: 1 })
    .toBuffer();
}
const worth = (f: LabelFacts, conf: number) =>
  (f.parts[0]?.whole ? 6 : f.parts.length ? 2 : 0) +
  (f.care ? 3 - f.missing.length * 0.5 : 0) +
  (f.size ? 1 : 0) +
  (f.code ? 1.5 : 0) +
  (conf - 60) / 8;
/** Read the label with the built-in reader. Null when it is not installed. */
export function ocrLabel(photo: Buffer) {
  const mine = queue.then(() => readOne(photo));
  queue = mine.catch(() => {});
  return mine;
}
let queue: Promise<unknown> = Promise.resolve(); // one at a time: the reader has one set of settings
async function readOne(photo: Buffer): Promise<(LabelFacts & { confidence: number }) | null> {
  if (!hasOcr()) {
    return null;
  }
  const sh = await sheetOf(photo);
  const w = await reader();
  let best: (LabelFacts & { confidence: number }) | null = null;
  let top = -1;
  type Turn = 0 | 90 | 180 | 270;
  let way: Turn = 0;
  let where: Lines | undefined;
  const end = Date.now() + 12_000;
  const fibres = new Set<string>();
  const look = async (turn: Turn, zoom: number, mode: string, block?: Lines, only = false) => {
    if (Date.now() > end) {
      return true;
    }
    await w.setParameters({ tessedit_pageseg_mode: mode as any });
    const { data } = await w.recognize(await clean(sh, turn, zoom, block, only));
    const f = parseLabel(data.text);
    const v = worth(f, data.confidence);
    const main = f.parts[0];
    if (main?.whole && data.confidence > 60) {
      fibres.add(
        main.comp
          .map(c => c.fibre + c.pct)
          .sort()
          .join(),
      );
    }
    if (v > top) {
      top = v;
      way = turn;
      where = block;
      best = { ...f, confidence: data.confidence };
    }
    // with the surroundings painted out a line can be lost, so fibres read that way want a second look; plain care words do not
    return only
      ? data.confidence >= 90 && !!f.care && !f.missing.length && !/%|\b100\b/.test(data.text)
      : data.confidence >= 84 && v >= 8;
  };
  // upside-down text also gives words now and then, but never with much confidence; sideways is only tried when both make no sense
  for (const b of sh.blocks.length ? sh.blocks.slice(0, 3) : [undefined]) {
    if (b?.cloth && (await look(0, 1, '6', b, true))) {
      return best;
    }
    if ((await look(0, 1, '6', b)) || (await look(180, 1, '6', b))) {
      return best;
    }
    if (top >= 5) {
      break;
    }
  }
  if (top < 5) {
    await look(90, 1, '6', sh.blocks[0]);
    await look(270, 1, '6', sh.blocks[0]);
  }
  if (top < 9) {
    for (const [z, m, only] of [
      [1, '6', true],
      [0.7, '4', false],
      [1.35, '11', false],
    ] as const) {
      if (await look(way, z, m, where, only)) {
        break; // first without the cloth around it
      }
    }
  }
  if (best && fibres.size > 1) {
    (best as LabelFacts).doubt = true;
  }
  return best;
}

/* ---------- both readers together ---------- */
const modelLabel = z.object({
  text: z.string().max(4000).nullable(),
  parts: z
    .array(
      z.object({
        part: z.enum(['shell', 'lining', 'filling', 'trim', 'other']),
        fibres: z.array(z.object({ fibre: z.string().max(40), pct: z.number() })).max(12),
      }),
    )
    .max(8),
  wash: z.enum(['machine', 'wool', 'hand', 'dryclean', 'wipe']).nullable(),
  temp: z.number().nullable(),
  bars: z.union([z.literal(0), z.literal(1), z.literal(2)]).nullable(),
  tumble: z.boolean().nullable(),
  dots: z.union([z.literal(1), z.literal(2)]).nullish(),
  iron: z.enum(['no', 'low', 'medium or high']).nullable(),
  bleach: z.boolean().nullable(),
  size: z.string().max(40).nullable(),
  code: z.string().max(60).nullable(),
  brand: z.string().max(60).nullable(),
});
const ASK = `Transcribe this garment label exactly. Copy numbers and words as printed; do not correct or complete them.
- parts: the fibres of each part with the percentages as printed, fibre names in English lower case ("cotton", "elastane", "polyamide", "merino wool"). The main fabric is "shell". Several languages usually repeat the same list: give it once.
- wash, temp, tumble, iron, bleach: from the words or the care symbols. A tub with a number is a machine wash at that temperature, two lines under it or the word wool means "wool", a hand in the tub "hand", only a circle "dryclean". A crossed-out symbol means it is not allowed.
- bars: how many lines are under the tub, 0, 1 or 2. Words such as gentle, mild or delicate cycle count as 1. null when there is no tub or its lower edge cannot be seen clearly: a missed line shrinks clothes.
- dots: how many dots are in the circle of the tumble dryer symbol, 1 or 2. Words such as low heat count as 1, normal heat as 2. null when there are none or they cannot be counted for certain: too much heat shrinks clothes.
- size, code, brand: only when printed on the label.
- null for whatever cannot be read. A wrong percentage is worse than a missing one.`;
export interface LabelRead {
  item: Pick<Partial<Item>, 'comp' | 'care' | 'size' | 'code' | 'brand'>;
  unsure: string[];
  notes: string[] /** what the two readers read differently */;
  either: Either[];
  text: string;
  by: 'reader' | 'ai' | 'both' | 'none';
}
const say = (c: Fibre[]) => c.map(f => `${+f.pct.toFixed(1)}% ${f.fibre}`).join(', ');
const same = (a: Fibre[], b: Fibre[]) =>
  a.length === b.length &&
  a.every(x => b.some(y => y.fibre === x.fibre && Math.abs(y.pct - x.pct) < 0.6));
const total = (c: Fibre[]) => c.reduce((s, x) => s + x.pct, 0);
const PARTWORD: Record<string, string> = { lining: 'Lining', filling: 'Filling', trim: 'Trim' };

/** Everything the label says. Without a model the reader's answer counts when its percentages add up; with one, agreement settles it and a difference is shown to the person. */
export async function readLabel(r: Dresser, photo: Buffer): Promise<LabelRead> {
  let gone: string | undefined;
  const smart = async () => {
    if (!hasAI()) {
      return null;
    }
    try {
      return await ask(r, { what: 'label', text: ASK, images: [photo], schema: modelLabel });
    } catch (e) {
      if (e instanceof Fail) {
        if (e.code !== 'unreadable') {
          gone = e.message;
        }
        return null;
      }
      throw e;
    }
  };
  const [a, b] = await Promise.all([
    ocrLabel(photo).catch(e => {
      r.log.error({ err: String(e?.message ?? e) }, 'label reader failed');
      return null;
    }),
    smart(),
  ]);
  return { ...merge(a, b), ...(gone && { notes: [...merge(a, b).notes, gone] }) };
}
export function merge(a: LabelFacts | null, b: z.infer<typeof modelLabel> | null): LabelRead {
  const item: LabelRead['item'] = {};
  const unsure = new Set<string>();
  const notes: string[] = [];
  const either: Either[] = [];
  const two = (k: Either['k'], ...o: [string, LabelRead['item']][]) => {
    unsure.add(k);
    either.push({ k, options: o.map(([text, item]) => ({ text, item })) });
  };
  const mine = a?.parts[0];
  const theirs = b?.parts
    .map(p => ({
      name: p.part,
      comp: p.fibres
        .filter(f => f.pct > 0 && f.fibre.trim())
        .map(f => ({
          fibre:
            fibreOf(f.fibre) && !/\s/.test(f.fibre.trim())
              ? fibreOf(f.fibre)!
              : f.fibre.trim().toLowerCase(),
          pct: f.pct,
        })),
    }))
    .filter(p => p.comp.length);
  const main = theirs?.find(p => p.name === 'shell') ?? theirs?.[0];
  const full = !!main && Math.abs(total(main.comp) - 100) < 0.6;
  if (mine && main) {
    if (same(mine.comp, main.comp)) {
      item.comp = main.comp;
      if (!full) {
        unsure.add('comp');
      }
    } else {
      item.comp = full || !mine.whole ? main.comp : mine.comp;
      two('comp', [say(main.comp), { comp: main.comp }], [say(mine.comp), { comp: mine.comp }]);
    }
  } else if (main) {
    item.comp = main.comp;
    unsure.add('comp');
    notes.push(full ? 'Check the fibres' : `Fibres add up to ${+total(main.comp).toFixed(1)}%`);
  } else if (mine) {
    item.comp = mine.comp;
    if (mine.whole && a?.doubt) {
      unsure.add('comp');
      notes.push('Check the fibres');
    }
    if (!mine.whole) {
      unsure.add('comp');
      notes.push(`Fibres add up to ${+total(mine.comp).toFixed(1)}%`);
    }
  }
  const more = theirs?.length
    ? theirs.filter(p => p !== main && Math.abs(total(p.comp) - 100) < 0.6)
    : (a?.parts.slice(1).filter(p => p.whole && p.name && p.name !== 'shell') ?? []);
  for (const p of more) {
    notes.push(`${PARTWORD[p.name ?? ''] ?? 'Another part'}: ${say(p.comp)}`);
  }
  // care
  const c = a?.care;
  const d: Care | undefined = b?.wash
    ? {
        wash: b.wash === 'machine' && b.bars === 2 ? 'wool' : b.wash,
        ...(b.temp && b.wash !== 'dryclean' && b.wash !== 'wipe' && { temp: b.temp }),
        ...(b.wash === 'machine' &&
          (b.bars === 1 || a?.care?.mild ? { mild: true } : b.bars === 0 && { mild: false })),
        tumble: !!b.tumble,
        ...(b.tumble && b.dots && { heat: b.dots }),
        iron: b.iron === 'no' ? 0 : b.iron === 'medium or high' ? 2 : 1,
        bleach: !!b.bleach,
      }
    : undefined;
  if (c && d) {
    item.care = d;
    if (c.wash !== d.wash || (c.temp && d.temp && c.temp !== d.temp)) {
      const w = (x: Care): [string, LabelRead['item']] => [
        {
          machine: 'Machine wash',
          wool: 'Wool wash',
          hand: 'Hand wash',
          dryclean: 'Dry clean',
          wipe: 'Wipe clean',
        }[x.wash] + (x.temp ? ` ${x.temp} °C` : ''),
        { care: x },
      ];
      two('care', w(d), w(c));
    }
  } else if (d) {
    item.care = d;
  } else if (c) {
    item.care = c;
    if (a!.missing.length) {
      notes.push(`Check ${a!.missing.join(' and ')} on the label`);
    }
  }
  // size, number, brand
  const flat = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const put = (k: 'size' | 'code' | 'brand', x?: string, y?: string | null, sure = true) => {
    const v = y?.trim() || x;
    if (!v) {
      return;
    }
    item[k] = v;
    if (x && y && flat(x) !== flat(y) && !flat(y).includes(flat(x)) && !flat(x).includes(flat(y))) {
      two(k, [v, { [k]: v }], [x, { [k]: x }]);
    } else if (!y && !sure) {
      unsure.add(k);
    }
  };
  put('size', a?.size, b?.size, a?.sizeSure);
  put('code', a?.code, b?.code);
  put('brand', a?.brand, b?.brand);
  const text = b?.text ?? a?.text ?? '';
  const got = Object.keys(item).length > 0;
  return {
    item,
    unsure: [...unsure],
    notes,
    either,
    text,
    by: !got ? 'none' : a && b ? 'both' : b ? 'ai' : 'reader',
  };
}
