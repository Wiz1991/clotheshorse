// Looks for the manual of a machine on the web. What it finds is only an address: fetch-manual.ts gets the PDF and checks that it names the model.

import { z } from 'zod';
import { ask, quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import type { Which } from '../machine.ts';
import { findingRules } from './manual-finder.prompt.ts';

const Manuals = z.object({
  manuals: z
    .array(
      z.object({
        title: z.string().max(200),
        url: z.string().max(2000),
        exact: z.boolean(),
        language: z.string().max(40).nullable(),
      }),
    )
    .max(8),
  series: z.boolean(),
  models: z.array(z.string().max(60)).max(60),
});

const MOST_MODELS = 8;
interface FoundManuals {
  manuals: { title: string; url: string; exact: boolean }[];
  /** Exact models to choose from, when what was typed is a whole series: "PerfectCare 600". Empty when it is one model. */
  models: string[];
}

/** An address without what differs between two ways to write it. */
function keyOf(url: string): string {
  if (!URL.canParse(url)) {
    return url;
  }
  const { hostname, pathname, search } = new URL(url);
  return hostname.replace(/^www\./, '') + pathname.replace(/\/$/, '') + search;
}

/** Looks for the manual on the web. Only addresses the search really returned come back. Some services search without saying what they found: then an address counts as a guess, and the PDF behind it has to name the model (see machine-job.ts). */
export async function findManuals(
  r: Dresser,
  brand: string,
  model: string,
  of: Which = 'machine',
): Promise<FoundManuals> {
  const listed = new Set<string>();
  const a = await ask(r, {
    what: 'find-manual',
    job: 'think',
    system: findingRules(of),
    text: quoted('machine', `${brand} ${model}`),
    schema: Manuals,
    web: {
      maxUses: 6,
      country: r.store.settings().country,
      listed: url => {
        listed.add(keyOf(url));
      },
    },
  });
  const isSilent = !listed.size;
  const manuals = a.manuals
    .filter(m => /^https?:\/\//i.test(m.url) && (isSilent || listed.has(keyOf(m.url))))
    .map(({ title, url, exact }) => ({ title, url, exact: exact && !isSilent }))
    .sort((a, b) => +b.exact - +a.exact);
  return { manuals, models: a.series ? [...new Set(a.models)].slice(0, MOST_MODELS) : [] };
}
