// A search through a small invented shop: Dresser with the sample clothes, a model that names its pages, and the shop itself.
import { vi } from 'vitest';
import type { Item } from '../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../fakes/ai.ts';
import { startFakePrices } from '../fakes/prices.ts';
import { garment } from '../fakes/shop.ts';
import { startDresser } from './dresser.ts';
import { withEnv } from './environment.ts';
import { NOW } from './wardrobe.ts';

export const DAY = 864e5;

/** What the search says about one page. The price is what the search claims, not what the shop asks. */
export interface FakeOffer {
  page: string;
  /** Words of the line it answers. */
  for: string;
  title?: string;
  price?: number | null;
  currency?: string;
}
const lineAbout = (text: string, words: string) =>
  +(
    text
      .split('\n')
      .find(line => new RegExp(`^\\d+\\. .*${words}`).test(line))
      ?.split('.')[0] ?? 99
  );

export type ShopSearch = Awaited<ReturnType<typeof startShopSearch>>;

/** Call inside beforeEach, and close() in afterEach. The clock stands at NOW. */
export async function startShopSearch() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  const shop = await startFakePrices();
  const ai: FakeAI = await startFakeAI();
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: 'fake', ...shop.env });
  const dresser = await startDresser({ modules: ['deals'], sample: true });
  const search = {
    shop,
    ai,
    dresser,
    /** The next searches name these pages. */
    offers: (...offers: FakeOffer[]) => {
      ai.answers['finds:search'] = ({ text }: { text: string }) => ({
        offers: offers.map(offer => ({
          want: lineAbout(text, offer.for),
          title: offer.title ?? 'What the search said',
          url: `${shop.page(offer.page)}?utm_source=x`,
          price: offer.price === undefined ? 50 : offer.price,
          currency: offer.currency ?? 'GBP',
        })),
      });
    },
    /** Presses Find and waits until the search is over. */
    find: async () => {
      const answer = await dresser.post('/api/deals/run');
      await dresser.jobsDone();
      return answer;
    },
    finds: async () => (await dresser.state()).deals,
    notices: async () => (await dresser.state()).notices.map(notice => notice.title),
    /** Gives every piece a photo, as if it had been photographed. */
    photographClothes: async () => {
      const { store, media } = dresser.server;
      const photo = await media.save(await garment('#4b4f3a'), 'cut');
      store.change(() =>
        store
          .all('item')
          .forEach(item => store.put('item', { ...item, photos: { cut: photo.id } } as Item)),
      );
    },
    questions: (what: string) => ai.calls.filter(call => call.what === what),
    daysLater: (days: number) => vi.setSystemTime(NOW + days * DAY),
    close: async () => {
      await dresser.close();
      await shop.close();
      await ai.close();
      vi.useRealTimers();
    },
  };
  return search;
}
