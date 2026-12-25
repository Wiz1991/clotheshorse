// What the printed words of a care label mean: fibres, care, size, product number and brand. Plain text work, nothing is looked up.
// Text recognition makes mistakes, so words are matched loosely, and percentages only count when they add up.
import { CARE_RULE_NAMES } from '../../../../shared/care-rules.ts';
import type { Care, CareRule, Fibre } from '../../../../shared/types.ts';
import { withoutNoMachine } from '../../wardrobe/care-words.ts';

/* ---------- words ---------- */
/** Lower case, no accents, one kind of space. Portuguese "lã" (wool) would otherwise become the word "la". */
export const plain = (s: string) =>
  s
    .replace(/\bl[ãâ]\b/giu, 'lana')
    .replace(/ß/g, 'ss')
    .replace(/ł/gi, 'l')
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
  cotton: 'cotton coton baumwolle algodon cotone algodao katoen bomull bawelna bawelny bawelniana',
  polyester: 'polyester poliester poliestere polyestere poliestru',
  elastane: 'elastane elasthanne elasthan elastan elastano elastaan spandex lycra elastanu',
  polyamide: 'polyamide polyamid poliamida poliammide polyamida nylon poliamid poliamidu',
  viscose: 'viscose viskose viscosa rayon wiskoza wiskozy',
  wool: 'wool laine wolle lana wol schurwolle scheerwol lambswool lammwolle welna welny',
  'merino wool': 'merino merinos merinowolle merinowol merinowool merynos merynosow merynosowa',
  cashmere: 'cashmere kaschmir cachemire cachemir cachemira caxemira kasjmier kaszmir kaszmiru',
  silk: 'silk soie seide seda seta zijde jedwab jedwabiu',
  linen: 'linen lin leinen lino linho linnen flax flachs vlas len lnu',
  acrylic:
    'acrylic acrylique acryl polyacryl polyacrylic acrilico acrilica acrilique polyacrylique akryl akrylu poliakryl',
  modal: 'modal',
  lyocell: 'lyocell liocel tencel',
  cupro: 'cupro kupro',
  acetate: 'acetate acetat acetato acetaat octan octanu',
  triacetate: 'triacetate triacetat triacetato',
  polyurethane: 'polyurethane polyurethan poliuretano polyurethaan poliuretan poliuretanu',
  polypropylene: 'polypropylene polypropylen polipropileno polipropilene polipropylen',
  elastomultiester: 'elastomultiester elasto-multiester elastomultiestere elastomultiesteri',
  leather: 'leather cuir leder cuero pelle couro leer skora skory',
  down: 'down daunen daune duvet plumon piumino dons penugem puch puchu',
  feathers: 'feathers feather plumes federn plumas piume penas veren pierze pierza piora',
  mohair: 'mohair moher',
  alpaca: 'alpaca alpaga alpaka',
  angora: 'angora',
  camel: 'camel chameau kamelhaar cammello wielblad',
  hemp: 'hemp chanvre hanf canamo canapa hennep konopie konopi',
  ramie: 'ramie',
  jute: 'jute juta',
  'metallic fibre':
    'lurex metallic metallise metallisee metallisiert metalizada metalizado metallizzata',
  'other fibres': 'autres altre andere otras outras inne',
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
    /\b(?:body |sleeve |hood |pocket )?linings?\b|\bdoublures?\b|\b\w*futter\b|\bforros?\b|\bfoder[ae]\b|\bvoering\b|\bpodszewk[ai]\b/,
  ],
  [
    'filling',
    /\bfillings?\b|\bpadding\b|\bwadding\b|\brembourrage\b|\bgarnissage\b|\bfullung\b|\bwattierung\b|\brellenos?\b|\bimbottitura\b|\benchimento\b|\bvulling\b|\bwypelnieni[ea]\b|\bocieplin[ay]\b/,
  ],
  [
    'trim',
    /\b(?:trims?|trimmings?|rib(?:bing)?|cuffs?|collar|yoke|panels?|insert|contrast|lace|pocket(?:ing| bags?)?|mesh|embroidery|coating|garnitures?|bords?[ -]cotes?|parement|besatz|bundchen|einsatz|kragen|rippe?|spitze|beschichtung|canale|ribete|puno|bordado|costina|bordo|inserti?|collo|rivestimento|punho|gola|boord|kraag|sciagacz\w*|mankiety?|kolnierz|kieszeni?e?|wykonczenie|lamowka|koronka)\b/,
  ],
  [
    'shell',
    /\b(?:outer(?: ?shell| fabric| material)?|shell|self|main(?: fabric| material| body)?|body|face|upper|exterieur|tissu (?:principal|exterieur)|dessus|obersto(?:ff|f|tf)|obermaterial|aussenmaterial|hauptmaterial|exterior|tejido principal|cuerpo|esterno|tessuto (?:principale|esterno)|corpo|tecido principal|buitenstof|buitenkant|hoofdmateriaal|material (?:zewnetrzny|glowny|podstawowy|pierwszy)|tkanina (?:zewnetrzna|glowna)|warstwa zewnetrzna|wierzch)\b/,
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
/** Above zero when most lines begin with the number ("95% cotton 5% elastane"), below when they begin with the fibre. */
function leadingNumbers(text: string): number {
  return text.split('\n').reduce((lead, line) => {
    const found = events(line).filter(event => !('part' in event));
    const isPair = found.some(event => 'pct' in event) && found.some(event => 'fibre' in event);
    return isPair ? lead + ('pct' in found[0] ? 1 : -1) : lead;
  }, 0);
}
/** Every part of the garment with its fibres, the main fabric first. */
export function composition(text: string): Part[] {
  const ev = events(text);
  const score = (p: Part[]) =>
    p.reduce((s, x) => s + (x.whole ? 10 * (x.comp.length > 1 ? 1.5 : 1) : -2), 0);
  const a = group(ev, true);
  const b = group(ev, false);
  // one language that was misread can make the wrong order add up as often as the right one
  const all = score(b) > score(a) + 10 * Math.sign(leadingNumbers(text)) ? b : a;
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
    'do not dry clean|do not dryclean|ne pas nettoyer a sec|pas de nettoyage a sec|nettoyage a sec interdit|nicht chemisch reinigen|keine chemische reinigung|no limpiar en seco|no lavar en seco|non lavare a secco|nao limpar a seco|nao lavar a seco|niet chemisch reinigen|niet stomen|nie czyscic chemicznie|nie prac chemicznie|nie prac na sucho|nie czyscic na sucho',
  ],
  [
    'notumble',
    "do not tumble dry|do not tumble|no tumble dry|ne pas secher en machine|ne pas secher au seche-linge|sechage en machine interdit|ne pas mettre au seche-linge|pas de seche-linge|nicht im trockner trocknen|nicht im waschetrockner trocknen|nicht in den trockner|nicht im tumbler trocknen|nicht trommeltrocknen|nicht fur den trockner geeignet|no usar secadora|no secar en secadora|no secar a maquina|no meter en la secadora|non asciugare in asciugatrice|non asciugare a macchina|non usare l'asciugatrice|nao secar na maquina|nao usar maquina de secar|nao secar a maquina|niet in de droger|niet in de droogtrommel|niet in de wasdroger|niet machinaal drogen|niet drogen in de droogtrommel|nie suszyc w suszarce bebnowej|nie suszyc w suszarce|nie suszyc mechanicznie|nie suszyc bebnowo|nie suszyc w bebnie|nie uzywac suszarki",
  ],
  [
    'nobleach',
    'do not bleach|no bleach|ne pas blanchir|ne pas javelliser|ne pas utiliser de javel|pas de javel|chlorage interdit|blanchiment interdit|nicht bleichen|no usar lejia|no utilizar lejia|no blanquear|non candeggiare|non usare candeggina|nao usar lixivia|nao branquear|nao utilizar lixivia|nao usar alvejante|niet bleken|geen bleekmiddel|non-chlorine bleach|non chlorine bleach|nie wybielac|nie bielic|nie chlorowac|nie uzywac wybielacza|nie stosowac wybielacza',
  ],
  [
    'noiron',
    'do not iron|ne pas repasser|nicht bugeln|no planchar|non stirare|nao passar a ferro|nao engomar|nao passar|niet strijken|nie prasowac',
  ],
  ['nowash', 'do not wash|ne pas laver|nicht waschen|no lavar|non lavare|nao lavar|niet wassen'],
  [
    'dry',
    'dry clean only|dryclean only|professional dry clean|specialist dry clean|dry clean|nettoyage a sec|nettoyer a sec|chemische reinigung|chemisch reinigen|limpieza en seco|limpiar en seco|lavar en seco|lavare a secco|lavaggio a secco|pulire a secco|limpeza a seco|limpar a seco|lavar a seco|czyszczenie chemiczne|czyscic chemicznie|pranie chemiczne|prac chemicznie',
  ],
  [
    'hand',
    'hand wash|handwash|wash by hand|laver a la main|lavage a la main|handwasche|von hand waschen|mit der hand waschen|lavar a mano|lavado a mano|lavare a mano|lavaggio a mano|lavar a mao|lavagem a mao|handwas|met de hand wassen|prac recznie|pranie reczne|prac tylko recznie',
  ],
  [
    'woolwash',
    'wool wash|wool cycle|wool programme|wool program|programme laine|cycle laine|wollwaschgang|wollprogramm|wollwasche|programa lana|programa para lana|ciclo lana|programma lana|programa de la|wolprogramma|wolwasprogramma|proces bardzo lagodny|bardzo lagodny proces|program do welny|cykl do welny',
  ],
  [
    'machine',
    'machine wash|machine washable|wash in machine|lavage en machine|laver en machine|lavable en machine|maschinenwasche|in der maschine waschen|maschinenwaschbar|waschmaschine|lavar a maquina|lavar en lavadora|lavado a maquina|lavare in lavatrice|lavaggio in lavatrice|lavabile in lavatrice|lavare a macchina|lavar na maquina|lavar a maquina|lavagem a maquina|machinewas|wassen in de machine|wassen in de wasmachine|wasmachine|prac w pralce|pranie w pralce|prac mechanicznie|pranie mechaniczne',
  ],
  [
    'tumble',
    'tumble dry|tumble dryer|sechage en machine|secher en machine|seche-linge|im trockner trocknen|trocknergeeignet|im waschetrockner|secar en secadora|secadora|asciugare in asciugatrice|asciugatrice|secar na maquina|maquina de secar|in de droger|droogtrommel|machinaal drogen|suszyc w suszarce|suszenie w suszarce|suszyc mechanicznie|suszenie bebnowe',
  ],
  [
    'cooliron',
    'cool iron|low iron|iron low|iron on low|iron at low|iron cool|repasser a basse temperature|repassage a basse temperature|repasser a faible temperature|fer doux|fer tiede|massig heiss bugeln|bei niedriger temperatur bugeln|nicht heiss bugeln|bugeln mit geringer temperatur|planchar a baja temperatura|plancha a baja temperatura|plancha suave|plancha tibia|stirare a bassa temperatura|ferro tiepido|passar a ferro a baixa temperatura|engomar a baixa temperatura|strijken op lage temperatuur|lauw strijken|koel strijken|max 110|maximum 110|prasowac w niskiej temperaturze|prasowac w niskiej temp|prasowac w max. temp. 110|prasowac w temperaturze do 110|prasowac w temp. max. 110',
  ],
  [
    'iron',
    'warm iron|hot iron|medium iron|iron medium|iron warm|iron on medium|iron hot|repasser a temperature moyenne|repasser a haute temperature|fer moyen|fer chaud|heiss bugeln|bugeln mit mittlerer temperatur|bei mittlerer temperatur bugeln|planchar a temperatura media|planchar a alta temperatura|plancha media|stirare a temperatura media|stirare a media temperatura|stirare ad alta temperatura|ferro medio|passar a ferro a temperatura media|engomar a temperatura media|strijken op gemiddelde temperatuur|strijken op middelhoge temperatuur|heet strijken|prasowac w sredniej temperaturze|prasowac w wysokiej temperaturze|prasowac w max. temp. 150|prasowac w max. temp. 200|prasowac w temperaturze do 150',
  ],
  [
    'cold',
    'wash cold|cold wash|machine wash cold|a froid|kalt waschen|kaltwasche|agua fria|acqua fredda|koud wassen|zimnej wodzie',
  ],
  [
    'mild',
    'delicate|gentle cycle|gentle|mild|mild process|cycle modere|schonend|delicat|schonwaschgang|feinwasche|ciclo delicado|delicado|ciclo delicato|delicato|fijnwas|proces lagodny|lagodny proces|program delikatny|cykl delikatny|pranie delikatne|delikatne pranie',
  ],
];
export interface CareRead {
  care?: Care /** what the words did not say, filled with the careful choice */;
  missing: ('drying' | 'ironing' | 'bleaching')[];
}
export function careOf(text: string): CareRead {
  const words = ' ' + plain(text).replace(/\s+/g, ' ') + ' ';
  const { rest, isForbidden: noMachine } = withoutNoMachine(words);
  let t = rest;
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
      : !noMachine && (has.has('machine') || (temp !== undefined && !has.has('nowash')))
        ? 'machine'
        : has.has('dry')
          ? 'dryclean'
          : has.has('nowash')
            ? has.has('nodry')
              ? 'wipe'
              : 'dryclean'
            : noMachine
              ? 'hand'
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

/* ---------- rules in words ---------- */
/** English, French, German, Spanish, Italian and Polish, without accents. */
const RULE_WORDS: Record<CareRule, RegExp> = {
  'inside-out':
    /(?:wash|washed|and dry|iron)[^.\n]{0,24}inside out|laver[^.\n]{0,12}a l'envers|auf links waschen|lavar[^.\n]{0,12}del reves|lavare[^.\n]{0,12}a rovescio|pra(?:c|nie)[^.\n]{0,24}(?:na lewej stronie|na lewa strone)|prasowac na lewej stronie/,
  'like-colours':
    /(?:like|similar) colou?rs|couleurs similaires|ahnlichen farben|colores similares|colori simili|podobn\w+ kolor|kolor\w+ podobn/,
  alone:
    /wash (?:\w+ ){0,3}separately|laver separement|separat waschen|lavar por separado|lavare separatamente|prac (?:osobno|oddzielnie)/,
  'dye-runs':
    /colou?rs? (?:may|might|can|could|will) (?:rub|run|bleed|transfer|fade)|dye (?:may|can) (?:run|transfer)|peut deteindre|kann abfarben|puede destenir|moze (?:farbowac|puszczac)|kolor\w* mo(?:ze|ga) (?:farbowac|puszczac|blaknac)/,
  fasten:
    /(?:close|fasten|zip|do) (?:up )?(?:all )?(?:zips?|zippers?|fasteners?|fastenings?|buttons?)|fermer les fermetures|reissverschlusse? schliessen|cerrar (?:las )?cremalleras|chiudere le cerniere|zapiac (?:wszystkie )?(?:zamki|guziki|suwaki|zapiecia)|z zapietym/,
  'wash-bag':
    /(?:laundry|wash|washing|mesh) (?:bag|net)|filet de lavage|waschenetz|waschebeutel|(?:worku|woreczku|siatce) do prania/,
  'no-softener':
    /(?:no|not use|without) (?:fabric )?(?:softener|conditioner)|sans adoucissant|keinen? weichspuler|no usar suavizante|non usare ammorbidente|nie (?:uzywac|stosowac) (?:plynow?|plynu|srodkow) (?:do plukania|zmiekczajac)/,
  'dry-flat':
    /dry flat|flat dry|dry on a flat|secher a plat|liegend trocknen|secar en plano|asciugare in piano|suszyc (?:na )?plasko|suszyc (?:poziomo|w pozycji poziomej)/,
  'line-dry':
    /(?:line|hang|drip)(?: to)? dry|hang[- ]drying|secher sur fil|secher suspendu|auf der leine trocknen|asciugare appeso|suszyc (?:w pozycji pionowej|(?:w stanie )?rozwieszon|na (?:sznurze|wieszaku))/,
  'dry-inside-out': /dry(?:ing)? inside out|suszyc na lewej stronie/,
  shade:
    /dry (?:in (?:the )?shade|away from (?:direct )?(?:sun|heat))|out of direct sun|secher a l'ombre|im schatten trocknen|secar a la sombra|(?:suszyc|susz) w cieniu|nie suszyc na sloncu/,
  reshape:
    /reshape|remettre en forme|in form ziehen|dar forma|rimettere in forma|uformowac|(?:nadac|przywrocic) (?:pierwotny )?ksztalt/,
};
export function rulesOf(text: string): CareRule[] {
  const words = plain(text).replace(/\s+/g, ' ');
  return CARE_RULE_NAMES.filter(rule => RULE_WORDS[rule].test(words));
}
/** "Made in Bangladesh". Text recognition invents letters, so only two plain words after it count. */
export function originOf(text: string): string | undefined {
  const country =
    /\bmade in ((?:the )?[a-z]{3,}(?: (?!and |by |for |of |rn |ca )[a-z]{4,})?)/i.exec(
      text.replace(/[^\S\n]+/g, ' '),
    )?.[1];
  return country
    ?.toLowerCase()
    .replace(/(^| )([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase());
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
    `(?:^|[\\s:/(])(?:SIZE|TAILLE|GROSSE|GR\\.|TALLA|TAGLIA|TAMANHO|TAM\\.|MAAT|ROZMIAR|ROZM\\.)\\s?[:.]?\\s?(?:EUR?|INT|UK|US)?\\s?(${LETTER}|\\d{2,3}(?:[.,]5)?|ONE SIZE)(?![A-Z0-9%°/])`,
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
  careRules: CareRule[];
  origin?: string;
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
  const origin = originOf(text);
  return {
    parts: composition(text),
    ...careOf(text),
    careRules: rulesOf(text),
    ...(origin && { origin }),
    ...(size && { size: size.size, sizeSure: size.sure }),
    ...(code && { code: code.code }),
    ...(brand && { brand }),
    text: lines.join('\n').slice(0, 4000),
  };
}
