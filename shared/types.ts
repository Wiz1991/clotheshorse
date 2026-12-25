// The one description of the data that server and web both use. Times are epoch milliseconds, lengths are centimetres, temperatures are °C.
import type { Language } from './languages.ts';

export type GarmentType =
  | 'tee'
  | 'shirt'
  | 'polo'
  | 'roll'
  | 'knit'
  | 'cardigan'
  | 'hoodie'
  | 'overshirt'
  | 'blazer'
  | 'coat'
  | 'jacket'
  | 'shell'
  | 'gilet'
  | 'jeans'
  | 'chinos'
  | 'trousers'
  | 'sweats'
  | 'leggings'
  | 'shorts'
  | 'skirt'
  | 'dress'
  | 'jumpsuit'
  | 'sneaker'
  | 'boot'
  | 'loafer'
  | 'sandal'
  | 'heel'
  | 'beanie'
  | 'cap'
  | 'scarf'
  | 'gloves'
  | 'belt'
  | 'bag'
  | 'sleepwear'
  | 'swimwear';
export type Slot = 'outer' | 'mid' | 'top' | 'bottom' | 'full' | 'shoes' | 'extra' | 'base';
/** The style of an outfit. The name is from the time when people chose an occasion. */
export type Occasion = 'casual' | 'street' | 'smartcasual' | 'smart' | 'sporty';
export type Texture =
  | 'jersey'
  | 'rib'
  | 'cable'
  | 'waffle'
  | 'cord'
  | 'twill'
  | 'denim'
  | 'oxford'
  | 'knit'
  | 'melange'
  | 'fleece'
  | 'leather'
  | 'satin'
  | 'linen';
export type Pattern = 'plain' | 'stripe' | 'check' | 'print' | 'colourblock';

export interface Fibre {
  fibre: string;
  pct: number;
}
export interface Care {
  wash: 'machine' | 'wool' | 'hand' | 'dryclean' | 'wipe';
  temp?: number /** one bar under the tub: a gentle programme. Not set when the label was not checked for it. */;
  mild?: boolean /** the circle in a square: may go in a dryer. false: crossed out or not allowed. Not set: nobody looked, so the cloth decides, on the careful side */;
  tumble?: boolean /** the dots in that circle: 1 low heat, 2 normal heat. Not set: low */;
  heat?: 1 | 2;
  iron: 0 | 1 | 2;
  bleach: boolean;
}
/** What a care label says in words, beside its symbols. The words for each are in care-rules.ts. */
export type CareRule =
  | 'inside-out'
  | 'like-colours'
  | 'alone'
  | 'dye-runs'
  | 'fasten'
  | 'wash-bag'
  | 'no-softener'
  | 'dry-flat'
  | 'line-dry'
  | 'dry-inside-out'
  | 'shade'
  | 'reshape';
/** What somebody could say to point at a garment, sorted by what it is about. Written from its pictures, for finding it again. Never what it is made of: that is comp. */
export interface GarmentLabels {
  /** lettering that can be read in full, as printed */
  says?: { text: string; where?: string }[];
  /** marks of brands and companies, by name */
  logos?: string[];
  /** pictures and prints: "smiley face" */
  shows?: string[];
  /** how the colour is said aloud: "washed black" */
  shade?: string[];
  /** what the surface looks like: "ribbed" */
  surface?: string[];
  /** signs of use: "cracked print" */
  wear?: string[];
  /** cut and parts: "crew neck" */
  details?: string[];
  /** other everyday words for it: "band tee" */
  kinds?: string[];
}
/** Garment measured flat. chest, shoulder, length, sleeve, hem are flat widths or lengths. waist and hip are full circumferences. */
export interface GarmentFit {
  chest?: number;
  shoulder?: number;
  length?: number;
  sleeve?: number;
  waist?: number;
  hip?: number;
  rise?: number;
  inseam?: number;
  hem?: number;
}
export interface Art {
  type: string;
  color: string;
  color2?: string;
  accent?: string;
  sole?: string;
  lace?: string;
  tex?: string;
  cut?: 'straight' | 'slim' | 'wide';
}
/** Where a fact came from. 'guess' is always shown to the person as unconfirmed. */
export type Source = 'label' | 'shop' | 'order' | 'receipt' | 'photo' | 'you' | 'guess';
export type ItemStatus = 'ready' | 'basket' | 'washing' | 'away' | 'packed' | 'repair';

export interface ItemPhotos {
  front?: string;
  back?: string;
  texture?: string;
  label?: string;
  labelMore?: string[]; // the other pages of the same label
  more?: string[]; // originals, never altered
  cut?: string; // real pixels, background removed; never shown, only to measure the colour and to draw from
  flat?: string; // product picture made by AI
  shop?: string; // picture from the shop page
  worn?: 'busy' | 'later' | 'done'; // the shop only has pictures of somebody wearing it. shop is then cut to the garment, more has the shop's other pictures, and flat the garment taken off that person by AI. busy: that is being made; later: once it is in the wardrobe
  shown?: 'flat' | 'cut' | 'shop' | 'front'; // which one the wardrobe shows; default: flat, else shop, else front. 'cut' is from before and counts as none
}
export type After = 'laundry' | 'worn' | 'wardrobe';
/** `from`: as the shop wrote it. Counts only while the garment still says `to`. */
export interface Worded {
  from: string;
  to: string;
  lang: Language;
}
export interface Item {
  id: string;
  type: GarmentType;
  name: string;
  brand: string;
  colour: string;
  hex: string;
  pattern: Pattern;
  texture: Texture;
  size: string;
  comp: Fibre[];
  care?: Care;
  careRules?: CareRule[];
  origin?: string; // the country it was made in
  fit?: GarmentFit;
  code?: string;
  price?: number;
  currency?: string;
  store?: string;
  url?: string;
  bought?: number;
  f?: number; // dressiness 1 (sofa) to 5 (black tie)
  warm?: number; // clo, overrides the type default
  look?: string; // what it looks like in one plain sentence, so that it can be found by talking about it
  labels?: GarmentLabels; // {} when there was nothing to say
  words?: { name?: Worded; colour?: Worded }; // the name and colour that Komoda put into the language of the person
  calls?: string[]; // what the person calls it: "my Berlin shirt". Only ever from the person
  styles?: Occasion[]; // the styles it belongs to, overrides the rule for its type
  after?: After; // where it goes after wearing, overrides the rule for its type
  swing?: number; // times in a row the person chose differently: + kept a piece meant for the laundry, - washed a piece after one wear
  rain?: boolean;
  home?: boolean;
  sport?: boolean;
  tags: string[];
  notes?: string;
  status: ItemStatus;
  washAt?: number;
  load?: string;
  washMin?: number; // washMin: how long the programme runs, when the machine's manual says so
  wears: number; // since the last wash
  total: number;
  last?: number;
  photos: ItemPhotos;
  art?: Art; // art: drawing used when there is no photo
  src: Partial<
    Record<
      | 'name'
      | 'brand'
      | 'type'
      | 'colour'
      | 'comp'
      | 'care'
      | 'careRules'
      | 'origin'
      | 'size'
      | 'price'
      | 'fit'
      | 'code'
      | 'look'
      | 'styles',
      Source
    >
  >;
  sample?: boolean;
  created: number;
  updated: number;
}

/* ---------- the washing machine ---------- */
/** What a programme is made for, in the words of Dresser. 'hand': the manual says it is safe for things labelled hand wash. */
export type Fabric =
  | 'cotton'
  | 'synthetic'
  | 'mixed'
  | 'delicate'
  | 'wool'
  | 'silk'
  | 'denim'
  | 'dark'
  | 'shirts'
  | 'sport'
  | 'outdoor'
  | 'down'
  | 'towels'
  | 'hand';
export type Action = 'normal' | 'mild' | 'verymild';
/** How dry a drying programme leaves things. time: it runs as long as one sets it. */
export type Dryness = 'iron' | 'cupboard' | 'extra' | 'time';
/** One programme of a washing machine, a washer-dryer or a dryer. `name` is what is printed on its panel. */
export interface Programme {
  id: string;
  name: string /** wash: cleans clothes with detergent. dry: dries them. washdry: both in one go. other: rinse, spin, drum care, steam only. */;
  use: 'wash' | 'dry' | 'washdry' | 'other';
  fabrics: Fabric[] /** made for one kind of thing only, such as a programme for shirts */;
  special?: Fabric /** for drying it is the heat: normal is full heat (two dots on a label), mild and verymild are low heat (one dot) */;
  action: Action;
  temps: number[] /** 0 is cold */;
  spin?: number /** highest rpm */;
  kg?: number /** kg: the most it takes. For dry and washdry the most it dries, which is less than the drum washes */;
  minutes?: number /** only for drying */;
  level?: Dryness;
  quick?: boolean /** false: the manual says no softener */;
  softener?: boolean;
  about?: string;
  page?: number /** figures that two readings of the manual gave differently, or that are not on the page */;
  unsure: ('name' | 'temps' | 'spin' | 'kg' | 'fabrics' | 'level')[];
  by: 'manual' | 'you' | 'example';
}
export interface MachineManual {
  title: string;
  url?: string;
  pages?: number /** the file is kept on this server */;
  file?: boolean /** the model number is not in it */;
  other?: boolean;
  at: number;
}
/** A washing machine, a washer-dryer, or a dryer that stands beside one. */
export interface Machine {
  brand: string;
  model: string;
  kg?: number /** the most it dries, when that is less than it washes */;
  dryKg?: number /** the invented one of the sample wardrobe, until somebody changes it */;
  sample?: boolean /** spin speeds to choose from */;
  spins: number[];
  drawer: { main?: string; softener?: string };
  programmes: Programme[];
  notes: { text: string; page?: number }[];
  manual?: MachineManual;
  state: 'working' | 'ready' | 'failed';
  step?: string;
  error?: string /** manuals to pick from */;
  found?: { title: string; url: string; exact: boolean }[];
  /** what was typed is a series: its models, to choose from */
  models?: string[];
  at: number;
}

export interface Weather {
  temp: number;
  rain: boolean;
}
export interface Plan {
  id: string;
  title: string;
  occ: Occasion;
  at: number;
  place?: string;
  temp?: number;
  rain?: boolean;
  ids?: string[];
  skip?: number;
  source: 'you' | 'calendar';
  uid?: string;
  hidden?: boolean;
}
/** Clothes somebody wants to find again as one outfit. */
export interface SavedOutfit {
  id: string;
  name: string;
  ids: string[];
  created: number;
}
export interface Trip {
  id: string;
  place: string;
  lat?: number;
  lon?: number;
  from: number;
  days: number;
  temp?: number;
  rain?: boolean;
  acts: Occasion[];
  packed: string[];
  swaps?: Record<number, string[]>;
  laundry?: boolean;
  state?: 'planned' | 'away' | 'done';
  weather?: {
    temp: number;
    min: number;
    max: number;
    rain: boolean;
    kind: 'forecast' | 'usual';
    key: string;
    at: number;
    set?: { temp?: boolean; rain?: boolean };
  };
  how?: TripHow;
} // weather: what the app looked up; set: which of temp and rain the person typed instead
/** What was said about a trip besides place and dates. Days count from 0. */
export interface TripHow {
  /** what happens on a day, in the words of the person: "Hiking" */ what?: Record<
    number,
    string
  > /** 1: some sweat, 2: a lot. Not set: what the occasion usually asks for */;
  sweat?: Record<number, 0 | 1 | 2> /** days on whose evening clothes can be washed there */;
  wash?: number[];
  bag?: 'hand' /** what stays at home: a kind of garment or the id of a piece */;
  not?: string[];
  /** the forecast day by day, where it reaches that far. temp is how a day outside feels; key: skyKey() of the trip it was made for */ sky?: {
    key: string;
    at: number;
    days: (TripSky | null)[];
  };
}
export interface TripSky extends Sky {
  temp: number;
  min: number;
  max: number;
  rain: boolean;
}
export interface Wearing {
  ids: string[];
  since: number;
  occ: Occasion;
  planId?: string;
}
/** What happened to a piece after wearing it: on again tomorrow, back with the worn ones, in the basket, or in the machine now. */
export type Did = 'again' | 'worn' | 'basket' | 'washing';
/** One outfit of today. There can be several: work, dinner, at home. The last one without `end` is on now. */
export interface Outing {
  id: string;
  at: number;
  occ: Occasion;
  planId?: string;
  home?: boolean;
  ids: string[];
  did: Record<string, Did> /** pieces that went straight into the next outfit */;
  moved?: string[] /** how pieces lay in the laundry before they were put on, in case that is taken back */;
  was?: Record<string, Partial<Item>>;
  end?: number;
}
export interface WearLog {
  id: string;
  at: number;
  ids: string[];
  occ: Occasion;
  photo?: string;
  feel?: 'cold' | 'right' | 'warm';
  like?: 1 | -1;
}
export interface Body {
  height?: number;
  chest?: number;
  waist?: number;
  hip?: number;
  shoulder?: number;
  arm?: number;
  inseam?: number;
  refs?: { top?: string; mid?: string; outer?: string; bottom?: string; full?: string };
}
/** Colour families, coarse enough to say aloud. */
export type Tone =
  | 'white'
  | 'cream'
  | 'beige'
  | 'brown'
  | 'grey'
  | 'charcoal'
  | 'black'
  | 'navy'
  | 'blue'
  | 'sky'
  | 'teal'
  | 'green'
  | 'olive'
  | 'yellow'
  | 'orange'
  | 'red'
  | 'burgundy'
  | 'pink'
  | 'purple';
export type Cut = 'slim' | 'straight' | 'wide';
export type Build = 'slim' | 'average' | 'athletic' | 'broad' | 'full';
/** One thing the person said about their own clothes. Every field that is set has to match. */
export interface StyleRule {
  id: string;
  say: 'never' | 'love';
  slot?: Slot;
  type?: GarmentType;
  tone?: Tone;
  cut?: Cut;
  pattern?: Pattern;
  at: number;
  /** Read from pictures of looks they like or from the board they follow, not said by them. */
  from?: 'pictures' | 'board';
}
/** What pictures of looks somebody likes say about their taste. The pictures themselves are not kept. */
export interface LikedLooks {
  at: number;
  /** How many pictures it was read from, all rounds together. */
  pictures: number;
  words: string;
  /** How to wear that with this build and colouring. */
  onYou: string[];
}
/** One garment in a picture of a look, as a model saw it. */
export interface LookPiece {
  type: GarmentType;
  /** as people say it: "washed black" */
  colour: string;
  hex: string;
  pattern: Pattern;
  cut?: Cut;
}
/** A picture somebody saved on their board, and what is worn in it. The picture itself stays with Pinterest. */
export interface SavedLook {
  id: string;
  style: Occasion;
  /** The whole look in a few words. */
  about: string;
  pieces: LookPiece[];
}
/** The public Pinterest board that is followed. What it says about their taste is in `look.board`. */
export interface LookBoard {
  url: string;
  name: string;
  /** New pictures are being read. */
  reading?: boolean;
  checked?: number;
  /** gone: not there any more, or private. away: it could not be read the last time. */
  problem?: 'gone' | 'away';
  /** Newest first. */
  looks: SavedLook[];
}
/** What a stylist would look at. Colours are hex. Everything is optional, set or confirmed by the person, and only used where it is known. */
export interface Look {
  skin?: string;
  hair?: string;
  eyes?: string;
  bald?: boolean;
  born?: number;
  seems?: 'younger' | 'same' | 'older'; // year; how old others think they are
  build?: Build; // overrides what the measurements say
  tones?: Partial<Record<Tone, number>>; // -1 to 1, from comparing colours next to their own face
  rules?: StyleRule[];
  note?: string;
  liked?: LikedLooks;
  board?: LikedLooks; // the same, read from the board they follow
  src?: Partial<Record<'skin' | 'hair' | 'eyes' | 'build', 'photo' | 'you'>>;
  derived?: {
    shape: {
      tall?: 'short' | 'average' | 'tall';
      build?: Build;
      line?: 'v' | 'straight' | 'hourglass' | 'hips';
      legs?: 'short' | 'average' | 'long';
    };
    age?: number;
  }; // only on tablets, in place of the measurements and the birth year, so they pick the same outfits
}
/** A round of advice by a model. The pieces go through the same rules as every other idea. */
export interface Advice {
  at: number;
  ideas: Item[];
  why: Record<string, string>;
  sum?: string;
  /** Shapes, cloth and colours that work on this person, and those that do not, in a few words each. */
  suits?: string[];
  avoid?: string[];
  /** What was said about single pieces they own. */
  pieces?: { id: string; works: boolean; text: string }[];
}
/** A side of the person that they photograph themselves. */
export type BodySide = 'front' | 'threequarter' | 'side' | 'back' | 'face';
export interface BodyPhoto {
  id: string;
  /** studio: made by AI from the others and chosen by the person. Try-ons start from it; nothing is read from it. */
  kind: BodySide | 'studio';
  at: number;
}

export interface Settings {
  name?: string;
  place?: { name: string; lat: number; lon: number };
  country: string;
  currency: string;
  language: Language /** what names and colours of clothes are written in */;
  dept: 'men' | 'women' | 'any';
  dryer: boolean /** 0 is Sunday. Empty: any day */;
  washDays: number[] /** the drying programmes on file, worked out by the server from the machines and never stored */;
  dries?: Programme[];
  warm: number; // warm: personal clo offset, learned from feedback
  homeSet: string[];
  body: Body;
  look: Look;
  likes: Record<string, number>;
  sizes: Record<string, string>;
  budget?: number;
  shops: string[];
  dealsEvery: 'never' | 'daily' | 'weekly';
  mailEvery: 'never' | 'daily' | 'weekly';
  mailShops: string[];
  notifyAt: number;
  ntfy?: string;
  morning: boolean;
  calendars: string[];
  onboarded: boolean;
  adultConfirmed: boolean;
  flatAuto: boolean /** a picture of the person in every new shop find */;
  fitAuto: boolean;
}

/** Something found but not yet in the wardrobe. Everything that is added goes through a draft. */
export interface Draft {
  id: string;
  from: 'photos' | 'code' | 'link' | 'mail' | 'receipt';
  state: 'working' | 'ready' | 'failed';
  step?: string;
  error?: string;
  item: Partial<Item>;
  unsure: string[];
  notes?: string[];
  candidates?: ShopMatch[] /** sizes the shop sells, to pick from */;
  sizes?: string[] /** facts of the label that were read in two ways */;
  either?: Either[];
  orderId?: string;
  orderedAt?: number;
  created: number;
}
/** One fact with every reading of it, for the person to pick from. */
export interface Either {
  k: 'comp' | 'care' | 'size' | 'code' | 'brand';
  options: { text: string; item: Partial<Item> }[];
}
export interface ShopMatch {
  name: string;
  brand?: string;
  url: string /** a media id */;
  image?: string;
  price?: number;
  currency?: string;
  colour?: string;
  code?: string;
  why?: string;
}
export interface CheckResult {
  id: 'light' | 'sharp' | 'frame' | 'cast' | 'weave' | 'size' | 'read';
  state: 'ok' | 'warn' | 'bad';
  label: string;
  tip?: string;
}
export interface PhotoCheck {
  ok: boolean;
  results: CheckResult[];
  colour: string;
  metrics: Record<string, number>;
}

/** One paid order at a picture service. Kept so that a restart picks the order up again instead of paying twice. */
export interface PictureCall {
  key: string;
  model: string;
  at: number;
  state: 'sending' | 'sent' | 'done' | 'failed';
  id?: string;
  media?: string[];
  usd?: number;
  /** All pictures ordered together with this one are here or lost. None of them is ordered again. */
  closed?: boolean;
  /** What checking each picture found. It is paid for too, so it is kept for a job that runs again. Null: it could not be checked. */
  checked?: Record<string, CheckedVersion | null>;
}
/** A made picture with what a next version should do better. */
export type CheckedVersion = FlatLay['candidates'][number] & { mistakes: string[] };
export interface FlatLay {
  id: string;
  itemId: string;
  state: 'working' | 'ready' | 'failed' /** what is happening now, while working */;
  step?: string;
  parts?: string[];
  calls?: PictureCall[];
  error?: string;
  candidates: {
    media: string;
    model?: string;
    score: number;
    checks: { name: string; ok: boolean; note?: string }[];
  }[];
  created: number;
  cost?: number;
}
export interface TryOn {
  id: string;
  /** empty: a studio photo of the person, not clothes (shared/studio.ts) */
  ids: string[];
  photo: string;
  state: 'working' | 'ready' | 'failed';
  error?: string;
  media?: string;
  model?: string;
  created: number;
  cost?: number;
  keep?: boolean /** what is happening now, while working */;
  step?: string /** what changed besides the clothes */;
  checks?: { name: string; ok: boolean; note?: string }[];
  calls?: PictureCall[] /** made for this shop find; ids then holds only the own pieces around it */;
  deal?: string;
}
/** Why somebody did not want a find. */
export type Refusal = 'style' | 'colour' | 'fit' | 'price' | 'have';
/** Something found in a shop that would go with what is owned. */
export interface Deal {
  id: string;
  title: string;
  shop: string;
  url: string;
  image?: string; // a media id
  price: number;
  was?: number;
  currency: string;
  size?: string;
  inStock?: boolean; // the wanted size; unknown when the shop does not say
  checked: number;
  why: string;
  forGap?: string;
  watchId?: string;
  state: 'new' | 'saved' | 'hidden' | 'bought';
  verified: boolean; // the shop's own page confirmed both the price and the size
  priceConfirmed?: boolean; // the price comes from the shop's own page
  found?: number; // when it turned up
  item?: Partial<Item>; // what it is, enough to try it on; stays with a discarded one, to learn from
  reasons?: string[]; // why it suits this person
  with?: string[]; // own pieces it is shown with
  tryon?: string; // the picture of the person wearing it
  discarded?: number;
  refused?: Refusal;
}
/** What a search for clothes knows about somebody's style, for the screens Wanted and You. */
export interface FindsInfo {
  style?: { words: string; at: number; pieces: number; isCorrected: boolean };
  lessons: { key: string; words: string }[];
  last?: { at: number; found?: number }; // found: missing when it was stopped or failed
}
/** What the page of a shop says about one product, before it is owned. */
export interface ShopPage {
  shop: string /** a small copy of its picture */;
  image?: string;
  price?: number;
  currency?: string;
  item: Partial<Item>;
}
export interface Watch {
  id: string;
  url: string;
  title: string;
  image?: string;
  size?: string;
  target?: number;
  price?: number;
  currency?: string;
  low?: number;
  last?: number;
  state: 'on' | 'off' | 'broken';
  error?: string;
  inStock?: boolean;
  fails?: number;
  next?: number;
  created?: number;
  prices?: { at: number; price: number }[];
} // image: a media id; inStock: the wanted size, unknown when the shop does not say; prices: one entry each time the price changed, oldest first, for the line on the Gaps screen
/** How much of each currency one euro buys. */
export interface Rates {
  at: number;
  of: Record<string, number>;
}
export interface Notice {
  id: string;
  key: string;
  kind: 'wash' | 'plan' | 'trip' | 'deal' | 'mail' | 'job' | 'setup';
  title: string;
  body?: string;
  link?: string;
  at: number;
  due?: number;
}
export interface Tablet {
  id: string;
  name: string;
  created: number;
  seen?: number;
}
export interface Integration {
  id: 'mail' | 'calendar' | 'weather' | 'push' | 'ntfy';
  state: 'on' | 'off' | 'error';
  detail?: string;
  checked?: number;
}

/** What the sky does besides temperature. Missing in forecasts from before this was kept. code: WMO weather code; chance: of rain, in percent; wind: km/h. */
export interface Sky {
  code?: number;
  chance?: number;
  wind?: number;
  night?: boolean;
}
export interface Hour extends Sky {
  at: number;
  temp: number;
  feels: number;
  rain: number;
}
export interface Forecast {
  place: string;
  fetched: number;
  now: Weather & Sky & { feels: number; humidity?: number };
  days: (Sky & {
    date: string;
    min: number;
    max: number;
    rain: number /** ms */;
    sunrise?: number;
    sunset?: number;
  })[];
  hours: Hour[];
}

export interface State {
  rev: number;
  now: number;
  role: 'owner' | 'tablet';
  stale?: boolean; // stale: set by the service worker when this is the last known copy
  items: Item[];
  plans: Plan[];
  trips: Trip[];
  day: Outing[];
  again: string[] /** runs somebody has taken out of the machine */;
  emptied?: string[];
  wearing: Wearing | null;
  homeAt: number | null;
  log: WearLog[];
  rates?: Rates; // day: today's outfits; again: to wear again next; wearing: what is on now, out of `day`; log: last 60 days
  outfits: SavedOutfit[] /** when an outfit was passed over, by `look()` */;
  skips?: Record<string, number[]>;
  settings: Settings;
  forecast: Forecast | null;
  drafts: Draft[];
  notices: Notice[];
  deals: Deal[];
  watches: Watch[];
  /** whose state this is; when it changes, everything on the screen belongs to somebody else */ who?: string /** who is signed in; admin: runs this server and keeps the list of people */;
  me?: {
    name: string;
    email: string;
    admin: boolean;
    /** how people get in, when it is not with Google */ way?: 'password' | 'none';
  } /** on a tablet of a server with several people: whose walls it can show */;
  wall?: { id: string; name: string; on: boolean }[];
  advice?: Advice;
  board?: LookBoard;
  machine?: Machine /** a dryer of its own beside the washing machine */;
  dryer?: Machine;
  flatlays: FlatLay[];
  tryons: TryOn[];
  bodyPhotos: BodyPhoto[];
  integrations: Integration[];
  tablets: Tablet[];
  /** what this deployment can do with AI; a screen leaves out what is not there */ can?: {
    /** read photos, receipts and labels, and give advice */ read: boolean /** search the web */;
    search: boolean /** flat lays */;
    pictures: boolean;
    tryon: boolean /** turn speech into words */;
    hear?: boolean;
  };
}
/* ---------- the conversation about plans ---------- */
/** What stands under an answer, drawn from the state as it is now: a trip, an event, garments, outfits, or something new that is being looked up. */
export type ChatCard =
  | { kind: 'trip' | 'plan' | 'draft'; id: string }
  | { kind: 'items'; id: string; ids: string[] }
  | { kind: 'looks'; id: string; looks: { style: Occasion; ids: string[] }[] }
  /** how to wash these together or apart, on the machine that is on file */
  | { kind: 'wash'; id: string; ids: string[] }
  /** buttons to answer with. `item`: the garment a choice is about */
  | {
      kind: 'choices';
      id: string;
      questions: { question: string; choices: { label: string; item?: string }[] }[];
    };
/** Something that was done, with the way back. `was`: garments that are gone, as they were. */
export interface ChatDone {
  id: string /** "At home", "Laundry", "Deleted" */;
  text: string;
  title?: string;
  ids?: string[];
  was?: Item[];
  undo?: string;
  undone?: boolean;
  at: number;
}
/** "Which one?": nothing happens before somebody has tapped a picture in every group. The server knows what is to be done then. */
export interface ChatAsk {
  id: string /** what it is for */;
  text: string;
  groups: { /** as they said it */ words: string; ids: string[]; chosen?: string }[];
  state: 'open' | 'done' | 'none';
}
/** One message as it is kept and shown. `step` only travels while an answer is made: what is being done right now. */
export type ChatPart =
  | { type: 'text'; text: string }
  | { type: 'data-card'; id?: string; data: ChatCard }
  | { type: 'data-done'; id?: string; data: ChatDone }
  | { type: 'data-ask'; id?: string; data: ChatAsk };
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  parts: ChatPart[];
  metadata?: { /** the trip, event or garment it was written about */ about?: string };
}

export interface ApiError {
  error: string;
  code: string;
}
/** Every change returns this. `undo` can be posted to /api/undo/:token for ten minutes. */
export interface Changed<T = unknown> {
  ok: true;
  rev: number;
  undo?: string;
  data?: T;
}
