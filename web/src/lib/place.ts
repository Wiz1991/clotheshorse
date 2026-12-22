// Looking up towns.
import { api } from './api.ts';
export interface Place { name: string; lat: number; lon: number; country?: string; region?: string; /** two letters */ code?: string }
export const findPlaces = async (q: string, signal?: AbortSignal) => (await api<{ data: Place[] }>('GET', '/api/places?q=' + encodeURIComponent(q.trim()), undefined, signal)).data;
