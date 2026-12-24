// Looking up towns.
import { api } from './api.ts';

export interface Place {
  name: string;
  lat: number;
  lon: number;
  country?: string;
  region?: string;
  /** Two letters. */
  code?: string;
}

export async function findPlaces(query: string, signal?: AbortSignal) {
  const url = `/api/places?q=${encodeURIComponent(query.trim())}`;
  const { data } = await api<{ data: Place[] }>('GET', url, undefined, signal);
  return data;
}
