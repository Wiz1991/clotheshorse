// Every table, once. Change it here, then run `npm run db:generate`: that writes the migration into server/migrations, and Dresser runs it at the next start.
// One database for everybody. Whatever belongs to a person has their user id in its key, and core/user.ts says who that is.
// The columns of a thing have the names of its fields in shared/types.ts; what is itself a list or an object is kept as JSON.
import {
  index,
  integer,
  primaryKey,
  real,
  type SQLiteTableWithColumns,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';
import type {
  Art,
  BodyPhoto,
  Care,
  CareRule,
  Deal,
  Draft,
  Fibre,
  FlatLay,
  GarmentFit,
  GarmentLabels,
  Integration,
  Item,
  ItemPhotos,
  Notice,
  Plan,
  SavedOutfit,
  Tablet,
  Trip,
  TryOn,
  Watch,
  WearLog,
} from '../../shared/types.ts';

const json = <T>(name: string) => text(name, { mode: 'json' }).$type<T>();
const flag = (name: string) => integer(name, { mode: 'boolean' });
const time = (name: string) => integer(name);
const stamp = (name: string) => integer(name, { mode: 'timestamp_ms' });
/** One of the words of a type, such as a status. */
const word = <T extends string>(name: string) => text(name).$type<T>();

/* ---------- people (the four tables of Better Auth) ---------- */
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: flag('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: stamp('created_at').notNull(),
  updatedAt: stamp('updated_at').notNull(),
});
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: stamp('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  t => [index('sessions_user').on(t.userId)],
);
/** Signing in with Google, and with the same row the permission to read order emails. The tokens are encrypted. */
export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: stamp('access_token_expires_at'),
    refreshTokenExpiresAt: stamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  t => [index('accounts_user').on(t.userId)],
);
export const verifications = sqliteTable(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: stamp('expires_at').notNull(),
    createdAt: stamp('created_at').notNull(),
    updatedAt: stamp('updated_at').notNull(),
  },
  t => [index('verifications_identifier').on(t.identifier)],
);
/** A tablet on a wall. It has no account: a code from somebody's settings lets it in, and it can hang there for several people. `userId`: whose wall it shows now. */
export const walls = sqliteTable('walls', {
  hash: text('hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  created: time('created').notNull(),
  seen: time('seen').notNull(),
  expires: time('expires').notNull(),
});
export const wallUsers = sqliteTable(
  'wall_users',
  {
    hash: text('hash')
      .notNull()
      .references(() => walls.hash, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tablet: text('tablet').notNull(),
  },
  t => [primaryKey({ columns: [t.hash, t.userId] })],
);

/* ---------- the wardrobe ---------- */
const own = () => ({
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  id: text('id').notNull(),
});
const key = (t: { userId: any; id: any }) => [primaryKey({ columns: [t.userId, t.id] })];
export const items = sqliteTable(
  'items',
  {
    ...own(),
    type: word<Item['type']>('type').notNull(),
    name: text('name').notNull(),
    brand: text('brand').notNull(),
    colour: text('colour').notNull(),
    hex: text('hex').notNull(),
    pattern: word<Item['pattern']>('pattern').notNull(),
    texture: word<Item['texture']>('texture').notNull(),
    size: text('size').notNull(),
    comp: json<Fibre[]>('comp').notNull(),
    care: json<Care>('care'),
    careRules: json<CareRule[]>('care_rules'),
    origin: text('origin'),
    fit: json<GarmentFit>('fit'),
    code: text('code'),
    price: real('price'),
    currency: text('currency'),
    store: text('store'),
    url: text('url'),
    bought: time('bought'),
    f: real('f'),
    warm: real('warm'),
    after: word<NonNullable<Item['after']>>('after'),
    swing: integer('swing'),
    rain: flag('rain'),
    home: flag('home'),
    sport: flag('sport'),
    tags: json<string[]>('tags').notNull(),
    look: text('look'),
    labels: json<GarmentLabels>('labels'),
    calls: json<string[]>('calls'),
    styles: json<NonNullable<Item['styles']>>('styles'),
    notes: text('notes'),
    status: word<Item['status']>('status').notNull(),
    washAt: time('wash_at'),
    load: text('load'),
    washMin: integer('wash_min'),
    wears: integer('wears').notNull(),
    total: integer('total').notNull(),
    last: time('last'),
    photos: json<ItemPhotos>('photos').notNull(),
    art: json<Art>('art'),
    src: json<Item['src']>('src').notNull(),
    sample: flag('sample'),
    created: time('created').notNull(),
    updated: time('updated').notNull(),
  },
  key,
);
export const plans = sqliteTable(
  'plans',
  {
    ...own(),
    title: text('title').notNull(),
    occ: word<Plan['occ']>('occ').notNull(),
    at: time('at').notNull(),
    place: text('place'),
    temp: real('temp'),
    rain: flag('rain'),
    ids: json<string[]>('ids'),
    skip: integer('skip'),
    source: word<Plan['source']>('source').notNull(),
    uid: text('uid'),
    hidden: flag('hidden'),
  },
  key,
);
export const outfits = sqliteTable(
  'outfits',
  {
    ...own(),
    name: text('name').notNull(),
    ids: json<string[]>('ids').notNull(),
    created: time('created').notNull(),
  },
  key,
);
export const trips = sqliteTable(
  'trips',
  {
    ...own(),
    place: text('place').notNull(),
    lat: real('lat'),
    lon: real('lon'),
    from: time('from').notNull(),
    days: integer('days').notNull(),
    temp: real('temp'),
    rain: flag('rain'),
    acts: json<Trip['acts']>('acts').notNull(),
    packed: json<string[]>('packed').notNull(),
    swaps: json<NonNullable<Trip['swaps']>>('swaps'),
    laundry: flag('laundry'),
    state: word<NonNullable<Trip['state']>>('state'),
    weather: json<NonNullable<Trip['weather']>>('weather'),
    how: json<NonNullable<Trip['how']>>('how'),
  },
  key,
);
export const drafts = sqliteTable(
  'drafts',
  {
    ...own(),
    from: word<Draft['from']>('from').notNull(),
    state: word<Draft['state']>('state').notNull(),
    step: text('step'),
    error: text('error'),
    item: json<Draft['item']>('item').notNull(),
    unsure: json<string[]>('unsure').notNull(),
    notes: json<string[]>('notes'),
    candidates: json<NonNullable<Draft['candidates']>>('candidates'),
    sizes: json<string[]>('sizes'),
    either: json<NonNullable<Draft['either']>>('either'),
    orderId: text('order_id'),
    orderedAt: time('ordered_at'),
    created: time('created').notNull(),
  },
  key,
);
export const flatLays = sqliteTable(
  'flat_lays',
  {
    ...own(),
    itemId: text('item_id').notNull(),
    state: word<FlatLay['state']>('state').notNull(),
    step: text('step'),
    parts: json<string[]>('parts'),
    calls: json<NonNullable<FlatLay['calls']>>('calls'),
    error: text('error'),
    candidates: json<FlatLay['candidates']>('candidates').notNull(),
    created: time('created').notNull(),
    cost: real('cost'),
  },
  key,
);
export const tryOns = sqliteTable(
  'try_ons',
  {
    ...own(),
    ids: json<string[]>('ids').notNull(),
    photo: text('photo').notNull(),
    state: word<TryOn['state']>('state').notNull(),
    error: text('error'),
    media: text('media'),
    model: text('model'),
    created: time('created').notNull(),
    cost: real('cost'),
    keep: flag('keep'),
    step: text('step'),
    checks: json<NonNullable<TryOn['checks']>>('checks'),
    calls: json<NonNullable<TryOn['calls']>>('calls'),
    deal: text('deal'),
  },
  key,
);
export const deals = sqliteTable(
  'deals',
  {
    ...own(),
    title: text('title').notNull(),
    shop: text('shop').notNull(),
    url: text('url').notNull(),
    image: text('image'),
    price: real('price').notNull(),
    was: real('was'),
    currency: text('currency').notNull(),
    size: text('size'),
    inStock: flag('in_stock'),
    checked: time('checked').notNull(),
    why: text('why').notNull(),
    forGap: text('for_gap'),
    watchId: text('watch_id'),
    state: word<Deal['state']>('state').notNull(),
    verified: flag('verified').notNull(),
    found: time('found'),
    item: json<NonNullable<Deal['item']>>('item'),
    reasons: json<string[]>('reasons'),
    with: json<string[]>('with'),
    tryon: text('tryon'),
    discarded: time('discarded'),
    refused: word<NonNullable<Deal['refused']>>('refused'),
    priceConfirmed: flag('price_confirmed'),
  },
  key,
);
export const watches = sqliteTable(
  'watches',
  {
    ...own(),
    url: text('url').notNull(),
    title: text('title').notNull(),
    image: text('image'),
    size: text('size'),
    target: real('target'),
    price: real('price'),
    currency: text('currency'),
    low: real('low'),
    last: time('last'),
    state: word<Watch['state']>('state').notNull(),
    error: text('error'),
    inStock: flag('in_stock'),
    fails: integer('fails'),
    next: time('next'),
    created: time('created'),
    prices: json<NonNullable<Watch['prices']>>('prices'),
  },
  key,
);
export const notices = sqliteTable(
  'notices',
  {
    ...own(),
    key: text('key').notNull(),
    kind: word<Notice['kind']>('kind').notNull(),
    title: text('title').notNull(),
    body: text('body'),
    link: text('link'),
    at: time('at').notNull(),
    due: time('due'),
  },
  key,
);
export const tablets = sqliteTable(
  'tablets',
  {
    ...own(),
    name: text('name').notNull(),
    created: time('created').notNull(),
    seen: time('seen'),
  },
  key,
);
export const bodyPhotos = sqliteTable(
  'body_photos',
  { ...own(), kind: word<BodyPhoto['kind']>('kind').notNull(), at: time('at').notNull() },
  key,
);
export const integrations = sqliteTable(
  'integrations',
  {
    ...own(),
    state: word<Integration['state']>('state').notNull(),
    detail: text('detail'),
    checked: time('checked'),
  },
  key,
);
export const wearLog = sqliteTable(
  'wear_log',
  {
    ...own(),
    at: time('at').notNull(),
    ids: json<string[]>('ids').notNull(),
    occ: word<WearLog['occ']>('occ').notNull(),
    photo: text('photo'),
    feel: word<NonNullable<WearLog['feel']>>('feel'),
    like: integer('like').$type<1 | -1>(),
  },
  t => [...key(t), index('wear_log_at').on(t.userId, t.at)],
);

/* ---------- what keeps it running ---------- */
/** Single values: settings, today's outfits, the washing machine, the forecast, encrypted keys (secret:…). */
export const values = sqliteTable(
  'user_values',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: text('value').notNull(),
  },
  t => [primaryKey({ columns: [t.userId, t.key] })],
);
/** Pictures. The files themselves are in the bucket (storage/storage.ts). */
export const media = sqliteTable(
  'media',
  {
    ...own(),
    kind: text('kind').notNull(),
    mime: text('mime').notNull(),
    w: integer('w').notNull(),
    h: integer('h').notNull(),
    bytes: integer('bytes').notNull(),
    created: time('created').notNull(),
  },
  t => [...key(t), index('media_created').on(t.created)],
);
export const jobs = sqliteTable(
  'jobs',
  {
    ...own(),
    kind: text('kind').notNull(),
    payload: json<unknown>('payload').notNull(),
    state: word<'queued' | 'running' | 'done' | 'failed'>('state').notNull().default('queued'),
    tries: integer('tries').notNull().default(0),
    runAt: time('run_at').notNull(),
    error: text('error'),
    created: time('created').notNull(),
    done: time('done'),
  },
  t => [...key(t), index('jobs_next').on(t.state, t.runAt)],
);
/** What was there before a change, for ten minutes. */
export const undo = sqliteTable(
  'undo',
  {
    token: text('token').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    at: time('at').notNull(),
    label: text('label').notNull(),
    data: text('data').notNull(),
  },
  t => [index('undo_at').on(t.at)],
);
/** Things that were handled once: an email, an alert, a find. */
export const seen = sqliteTable(
  'seen',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    at: time('at').notNull(),
  },
  t => [primaryKey({ columns: [t.userId, t.key] })],
);
/** Money, for the one monthly limit. Stays when a user goes. */
export const spend = sqliteTable(
  'spend',
  {
    n: integer('n').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull(),
    at: time('at').notNull(),
    what: text('what').notNull(),
    usd: real('usd').notNull(),
  },
  t => [index('spend_at').on(t.at)],
);

export const TABLES = {
  item: items,
  plan: plans,
  outfit: outfits,
  trip: trips,
  draft: drafts,
  flatlay: flatLays,
  tryon: tryOns,
  deal: deals,
  watch: watches,
  notice: notices,
  tablet: tablets,
  bodyphoto: bodyPhotos,
  integration: integrations,
};
export interface Kinds {
  item: Item;
  plan: Plan;
  outfit: SavedOutfit;
  trip: Trip;
  draft: Draft;
  flatlay: FlatLay;
  tryon: TryOn;
  deal: Deal;
  watch: Watch;
  notice: Notice;
  tablet: Tablet;
  bodyphoto: BodyPhoto;
  integration: Integration;
}
export type Kind = keyof Kinds;
// The compiler checks that no field of a thing is missing from its table: a new field without a column is an error here, not a value that quietly gets lost.
type Missing = {
  [K in Kind]: Exclude<keyof Kinds[K], keyof (typeof TABLES)[K]['$inferSelect']>;
}[Kind];
const whole: [Missing] extends [never] ? true : Missing = true;
void whole;
const wholeLog: [Exclude<keyof WearLog, keyof (typeof wearLog)['$inferSelect']>] extends [never]
  ? true
  : false = true;
void wholeLog;
export type AnyTable = SQLiteTableWithColumns<any>;
