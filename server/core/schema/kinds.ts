// The things of the wardrobe that the store reads and writes by the name of their kind.
import type { SQLiteTableWithColumns } from 'drizzle-orm/sqlite-core';
import type {
  BodyPhoto,
  Deal,
  Draft,
  FlatLay,
  Integration,
  Item,
  Notice,
  Plan,
  SavedOutfit,
  Tablet,
  Trip,
  TryOn,
  Watch,
  WearLog,
} from '../../../shared/types.ts';
import { bodyPhotos, flatLays, tryOns } from './pictures.ts';
import { integrations, notices, tablets } from './running.ts';
import { deals, drafts, watches } from './shopping.ts';
import { items, outfits, plans, trips, wearLog } from './wardrobe.ts';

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
type MissingInLog = Exclude<keyof WearLog, keyof (typeof wearLog)['$inferSelect']>;
const isNothingMissing: [Missing | MissingInLog] extends [never] ? true : Missing | MissingInLog =
  true;
void isNothingMissing;

export type AnyTable = SQLiteTableWithColumns<any>;
