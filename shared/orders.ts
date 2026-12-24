// "I'm wearing the grey sweatpants with the rock t-shirt", "I just ruined the green shirt", "wash the darks": what somebody wants done with their clothes, read by rules. For a deployment without AI, and it claims nothing it did not understand.
import { namesKind, namesUnkept } from './language/garment-words.ts';

/** What can be done to garments. The server carries it out (modules/assistant/deeds.ts), for a model and for the rules alike. */
export type Deed =
  | {
      do: 'wear' /** at home, or going out. Not set: nobody said */;
      home?: boolean;
      style?: string /** on top of what is on */;
      more?: boolean;
    }
  | { do: 'put'; to: 'again' | 'worn' | 'basket' | 'washing' | 'clean' }
  | { do: 'away'; to: 'away' | 'repair' | 'ready' }
  | { do: 'delete' }
  | { /** outfits that go with it. Changes nothing */ do: 'with'; style?: string }
  | {
      do: 'set' /** only for at home from now on */;
      home?: boolean;
      fits?: Fits;
      name?: string;
      size?: string;
      note?: string;
      tag?: string;
      untag?: string;
      /** what the person calls it, and a name they no longer use */
      call?: string;
      uncall?: string;
      look?: string /** the style it belongs to, in their words */;
      style?: string;
    };
export type Fits = 'good' | 'snug' | 'small' | 'loose' | 'big';
/** `pieces`: the words for each garment. `load`: a whole load, "the darks". `ask`: a question about today or about what goes with something. */
export interface Order {
  deed?: Deed;
  pieces: string[];
  load?: 'dark' | 'light' | 'delicate' | 'wool' | 'all';
  add?: string;
  ask?: 'worn' | 'weather' | 'with';
}

const HOME = /\b(?:(?:around|in) the house|at home|(?:for|to) home|home)\b/i;
const OUT = /\b(?:to work|to the office|outside|going out|for dinner|to a|to the|on a date)\b/i;
const LINK = /https?:\/\/\S+/i;
const LOADS: [RegExp, NonNullable<Order['load']>][] = [
  [
    /\b(darks?|dark (?:things|clothes|load|wash|laundry)|colou?rs|coloured (?:things|clothes))\b/i,
    'dark',
  ],
  [
    /\b(whites?|lights?|light (?:things|clothes|load|wash|laundry)|white (?:things|clothes|load|wash|laundry))$/i,
    'light',
  ],
  [/\b(delicates?)\b/i, 'delicate'],
  [/\b(wool(?:lens|ens)?|woollens|wool (?:things|clothes|load|wash))$/i, 'wool'],
  [
    /^(?:the |my |all (?:the |of the )?)?(laundry|washing|clothes|everything|basket|a load|a wash)$/i,
    'all',
  ],
];
/** "it", "this one": whatever is being talked about. */
export const POINTS =
  /^(?:it|this|that|them|these|those|(?:this|that) (?:one|thing|piece)|these ones)$/i;
/** Something to wear, also socks and underwear: whoever carries it out says that those are not kept here, or leaves them out. */
const names = (words: string) => namesKind(words) || namesUnkept(words);
/** One entry for each garment. "The grey t-shirt with a band on it" stays one, because the second half names no kind of garment. */
export function split(words: string): string[] {
  const out: string[] = [];
  for (const w of words
    .replace(/[.!?]+$/, '')
    .split(/\s*(?:,|&|\+|\band\b|\bwith\b|\bplus\b)\s*/i)) {
    const x = w.trim();
    if (!x) {
      continue;
    }
    if (out.length && !names(x)) {
      out[out.length - 1] += ' with ' + x;
    } else {
      out.push(x);
    }
  }
  return out
    .map(x => x.replace(/^(?:also|then|just|only|now|today|a|the|my)\s+(?=\S)/i, '').trim())
    .filter(Boolean);
}
const FIT: [RegExp, Fits][] = [
  [/small|tight|short/i, 'small'],
  [/snug|slim|close/i, 'snug'],
  [/loose|baggy|wide/i, 'loose'],
  [/big|large|long|huge/i, 'big'],
  [/well|perfect|good|fine|great/i, 'good'],
];
const FITS = '(?:small|tight|short|snug|slim|loose|baggy|wide|big|large|long|huge)';
const SOME =
  '(?:(?:a bit|a little|a little bit|too|very|now|slightly|quite|rather|really|kind of|getting|more of a)\\s+)*';
export function order(text: string): Order | null {
  let t = text.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const link = LINK.exec(t)?.[0];
  if (link) {
    return { pieces: [], add: t.slice(0, 500) };
  }
  t = t
    .replace(
      /^(?:(?:hey|hi|hello|oh|ok|okay|so|well|um|uh|please|also|and|then|listen|dresser)\b[\s,!.]*)+/i,
      '',
    )
    .replace(/[\s.!]+$/, '');
  const m = (re: RegExp) => re.exec(t);
  const of = (deed: Deed, words: string): Order => ({ deed, pieces: split(words) });
  const named = (r: RegExpExecArray | null) => (r && names(r[1]) ? r : null);
  /* questions */
  if (
    /^what(?:'s| is| am i| do i have)\b.*\b(?:wearing|on|have on)\b/i.test(t) &&
    !/weather/i.test(t)
  ) {
    return { pieces: [], ask: 'worn' };
  }
  if (/\bweather\b|^(?:is it|will it) (?:going to )?(?:rain|cold|warm|snow)/i.test(t)) {
    return { pieces: [], ask: 'weather' };
  }
  let x = m(
    /^what (?:goes|looks good|works|can i wear|could i wear|should i wear|fits) with (.+?)\??$/i,
  );
  if (x) {
    return { pieces: [x[1]], ask: 'with' };
  }
  /* gone, ruined, lent */
  if (
    (x =
      m(/\b(?:threw|thrown|throw|throwing|tossed|binned)\s+(?:away|out)\s+(.+)/i) ??
      m(/\b(?:threw|thrown|throw|gave|give|given)\s+(.+?)\s+(?:away|out)\b/i) ??
      m(/\b(?:sold|donated|gave away|given away|got rid of|binned|lost)\s+(.+)/i) ??
      m(/^(?:delete|remove)\s+(.+)/i))
  ) {
    return of({ do: 'delete' }, x[1].replace(/\s+(?:from (?:my|the) wardrobe|away|out)$/i, ''));
  }
  if (
    (x =
      m(
        /(?:^|i (?:just |have |'ve )*|i've (?:just )?)(?:ruined|stained|ripped|tore|torn|destroyed|burnt|burned|shrunk|shrank|damaged)\s+(.+)/i,
      ) ??
      m(
        /^(.+?)\s+(?:is|are|got|has been|have been|has|have)\s+(?:now\s+|all\s+)?(?:ruined|stained|torn|ripped|destroyed|damaged|a hole|holes|a stain)\b/i,
      ))
  ) {
    return of(
      { do: 'set', home: true },
      x[1]
        .replace(/[.,;]\s*(?:i|so|now|only|it|they)\b.*$/i, '')
        .replace(/\s+(?:that )?(?:i|we) (?:had|have|own|own)$/i, ''),
    );
  }
  if (
    (x = m(
      /^(?:i (?:can |will |'ll )*|i'll |i'd )?(?:only |just )?(?:wear|keep|use)\s+(.+?)\s+(?:only |just )?(?:at|for) home(?: (?:only|now|from now on))*$/i,
    ))
  ) {
    return of({ do: 'set', home: true }, x[1]);
  }
  if ((x = m(/^(.+?)\s+(?:is|are)\s+(?:only |just )(?:for|at|worn at) home/i))) {
    return of({ do: 'set', home: true }, x[1]);
  }
  if (
    (x =
      m(/\b(?:lent|loaned|lend)\s+(.+?)(?:\s+to\s+.+)?$/i) ??
      m(/^(.+?)\s+(?:is|are)\s+(?:in storage|stored|away|at my \w+(?:'s)?)$/i) ??
      m(/^(?:store|put away)\s+(.+)/i))
  ) {
    return of({ do: 'away', to: 'away' }, x[1]);
  }
  if ((x = m(/^(.+?)\s+(?:is|are)\s+(?:at the tailor|being repaired|in repair|at the cobbler)/i))) {
    return of({ do: 'away', to: 'repair' }, x[1]);
  }
  if ((x = m(/^(?:i )?(?:got|have)\s+(.+?)\s+back\b/i) ?? m(/^(.+?)\s+(?:is|are)\s+back\b/i))) {
    return of({ do: 'away', to: 'ready' }, x[1]);
  }
  /* how it fits */
  if (
    (x = m(
      new RegExp(
        `^(.+?)\\s+(?:is|are|got|feels?|fits?|has become|have become)\\s+${SOME}(${FITS})(?:\\s+(?:on me|now|fit|fitting|these days))*$`,
        'i',
      ),
    ))
  ) {
    return of({ do: 'set', fits: FIT.find(f => f[0].test(x![2]))![1] }, x[1]);
  }
  if (
    (x = m(
      /^(.+?)\s+(?:is|are)\s+(?:(?:more|rather|really|actually|more of a|a bit|quite)\s+)*(casual|street(?:wear)?|smart casual|smart|sporty)(?:\s+(?:thing|piece|one|style|for me))*$/i,
    ))
  ) {
    return of({ do: 'set', style: x[2] }, x[1]);
  }
  /* what they call it */
  if ((x = named(m(/^i call (.+?),? ((?:my|the) .+)$/i)))) {
    return of({ do: 'set', call: x[2] }, x[1]);
  }
  /* laundry */
  if (
    (x =
      m(
        /\b(?:put|throw|chuck|threw)\s+(.+?)\s+(?:in|into|to)\s+(?:the\s+)?(?:laundry|wash|basket|hamper)\b/i,
      ) ??
      m(
        /^(.+?)\s+(?:is|are|goes|go|needs?|has to go)\s+(?:(?:in|into|to)\s+the\s+(?:laundry|wash|basket)|dirty|a wash|washing|to be washed)\b/i,
      ))
  ) {
    return of({ do: 'put', to: 'basket' }, x[1]);
  }
  if (
    (x = m(
      /^(?:i'm |i am |i |we're |we are )?(?:just |now )*(?:washing|wash|doing|started(?: washing)?|starting|start|put on|run|running|did)\s+(.+)$/i,
    ))
  ) {
    const w = x[1].replace(/\s+(?:now|load|right now)$/i, '');
    const load = LOADS.find(l => l[0].test(w));
    if (load && !namesKind(w.replace(/\bclothes\b/, ''))) {
      return { deed: { do: 'put', to: 'washing' }, pieces: [], load: load[1] };
    }
    if (/wash/i.test(x[0].slice(0, x[0].length - x[1].length))) {
      return of({ do: 'put', to: 'washing' }, x[1]);
    }
  }
  if ((x = m(/^(.+?)\s+(?:is|are)\s+(?:now\s+)?(?:clean|dry|washed)(?: again| now)*$/i))) {
    return of({ do: 'put', to: 'clean' }, x[1]);
  }
  if ((x = m(/^(?:i(?:'ll| will|'m going to)? )?wear(?:ing)?\s+(.+?)\s+again(?: tomorrow)?$/i))) {
    return of({ do: 'put', to: 'again' }, x[1]);
  }
  if ((x = m(/\b(?:took|take)\s+(.+?)\s+off$/i) ?? m(/\b(?:took|take)\s+off\s+(.+)/i))) {
    return of({ do: 'put', to: 'worn' }, x[1]);
  }
  /* on */
  if (
    (x =
      m(
        /(?:^|\b(?:i'm|i am|im|we're)\s+)(?:(?:also|now|just|only|currently|today|(?:at )?home|still)\s+)*(?:and )?(?:wearing|dressed in)\s+(.+)/i,
      ) ??
      named(
        m(/^(?:i(?:'ve| have)? )?(?:just )?(?:put on|got on|took)\s+(.+)/i) ??
          m(/^(?:i(?:'ve| have)? )?(?:just )?(?:put|have|got)\s+(.+?)\s+on\b/i) ??
          m(/^(?:i'm|i am|im)\s+in\s+(.+)/i),
      ))
  ) {
    const at = HOME.test(x[1]) || HOME.test(t.slice(0, t.length - x[1].length));
    const more = /\b(?:also|too|as well|over it|on top)\b/i.test(t);
    const w = x[1]
      .replace(
        /\s*,?\s*(?:that )?i (?:always |usually |often )?wear (?:at|around) (?:home|the house)\b/i,
        '',
      )
      .replace(new RegExp(HOME.source, 'gi'), ' ')
      .replace(
        /\s+(?:to (?:work|dinner|the \w+|a \w+)|for (?:work|dinner)|on a date|outside)\b.*$/i,
        '',
      )
      .replace(/\b(?:also|too|as well|today|right now|now|over it|on top)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[\s,]+$/, '');
    return {
      deed: {
        do: 'wear',
        ...(at ? { home: true } : OUT.test(t) ? { home: false } : {}),
        ...(more && { more }),
      },
      pieces: split(w),
    };
  }
  /* new */
  if (
    (x =
      m(
        /^(?:i (?:just |have |'ve )*|i've (?:just )?)?(?:bought|ordered|purchased|got)\s+(?:myself\s+)?(?:a pair of |an? |some )?(?:new\s+)?(.+)/i,
      ) ?? m(/^add\s+(?:a pair of |an? |some )?(?:new\s+)?(.+)/i))
  ) {
    return names(x[1]) ? { pieces: [], add: x[1] } : null;
  }
  return null;
}
