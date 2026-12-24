import { Fail } from '../../../core/store.ts';
import { type Place, places } from '../../planning/weather.ts';
import type { Turn } from '../turn.ts';

/** A town by its name. The first one the service gives is the best known; a country or region decides between two. */
export async function findTown(
  name: string,
  country?: string | null,
): Promise<{ place: Place; exact: boolean } | null> {
  const [town, region] = name.split(/\s*,\s*/);
  const found = await places(town);
  const hint = (country || region || '').toLowerCase();
  const place = found.find(one => !hint || isIn(one, hint)) ?? found[0];
  return place ? { place, exact: place.name.toLowerCase() === town.toLowerCase() } : null;
}

/** Part of a name is enough when it is longer than a country code. */
const isIn = (place: Place, hint: string) =>
  [place.country, place.region ?? '', place.code ?? '']
    .map(name => name.toLowerCase())
    .some(name => name === hint || (hint.length > 3 && name.includes(hint)));

/** For the tools: a place by the id from find_place, or by its name. */
export async function lookUpPlace(
  turn: Turn,
  name: string,
  country?: string | null,
): Promise<Place> {
  const known = turn.found.get(name);
  if (known) {
    return known;
  }
  const shownName = name.slice(0, 40);
  turn.step(`Looking up ${shownName}`);
  const found = await findTown(name, country);
  if (!found) {
    throw new Fail(404, 'not_found', `No town called ${shownName} was found.`);
  }
  return found.place;
}
