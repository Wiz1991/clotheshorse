import { useMemo, useState } from 'react';
import { ctxOf, kindOf, outfits, pieces, slot, TYPES } from '../../../../shared/logic.ts';
import { sameColour } from '../../../../shared/stylist.ts';
import {
  type GarmentFit,
  type GarmentType,
  type Item,
  type ShopPage,
  type State,
} from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { ShopPicture } from '../../components/ShopPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { usePrice } from '../../lib/price.ts';
import { go } from '../../lib/route.ts';
import { getShopLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import { CheckForm } from './CheckForm.tsx';
import { CheckResult } from './CheckResult.tsx';
import { type CheckedPage, forgetDraft } from './check-draft.ts';
import { judgeSizes } from './judge-sizes.ts';
import { useShopCheck } from './use-shop-check.ts';

/** Colours to draw a kind of garment in, as long as its own is not known. */
const USUAL_COLOURS: Partial<Record<GarmentType, string>> = {
  jeans: '#2b3f66',
  shirt: '#dfe5ee',
  dress: '#3a3c42',
  chinos: '#b7a27f',
  trousers: '#4a4d55',
  coat: '#3b3d42',
};
const PLAIN_COLOUR = '#5f6f86';
const SMART_FORMALITY = 3.6;
const MOST_MATCHES = 5;

interface Product {
  type: GarmentType;
  name: string;
  size: string;
  fit?: GarmentFit;
  /** What the shop says about it. */
  about?: Partial<Item>;
}

/** A product, before anything is known of it, as a garment that rules and drawings can work with. */
const createProductItem = ({ type, name, size, fit, about }: Product): Item => ({
  brand: '',
  colour: '',
  hex: USUAL_COLOURS[type] ?? PLAIN_COLOUR,
  pattern: 'plain',
  texture: TYPES[type].slot === 'bottom' ? 'twill' : 'jersey',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...about,
  type,
  name: name || `The ${kindOf({ type })}`,
  size,
  fit,
  id: 'check',
});

/** Own pieces from the best outfits with it, the closest first. */
function listGoesWith(state: State, item: Item): Item[] {
  const own = state.items.filter(other => !other.home && !other.sport && other.status !== 'away');
  const formality = item.f ?? TYPES[item.type].f;
  const style = formality >= SMART_FORMALITY ? 'smart' : 'casual';
  const part = slot(item);
  const temp = part === 'outer' || part === 'mid' ? 9 : 17;
  const best = outfits(
    [...own, item],
    { ...ctxOf(state, style), temp, rain: false },
    { lock: { [part]: item }, n: 3 },
  );
  return [...new Set(best.flatMap(({ o: outfit }) => pieces(outfit)))]
    .filter(other => other.id !== item.id && slot(other) !== 'extra')
    .slice(0, MOST_MATCHES);
}

interface ProductCardProps {
  page: CheckedPage;
  name: string;
  url: string;
  size?: string;
}

/** The product itself, and the two things that can be done about it. */
function ProductCard({ page, name, url, size }: ProductCardProps) {
  const { act } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const { about } = page;
  const watchPrice = () => act('POST', '/api/watches', { url, ...(size && { size }) }, 'Added');
  const addBought = async () => {
    setIsAdding(true);
    if (await act('POST', '/api/lookup', { text: url }, 'Bought')) {
      forgetDraft();
      go('add');
    }
    setIsAdding(false);
  };
  return (
    <div className="flex gap-4">
      {about && (
        <span className="block h-32 w-24 shrink-0 overflow-hidden bg-tile">
          <ShopPicture id={about.image} alt="" width={480} />
        </span>
      )}
      <div className="grid min-w-0 flex-1 content-start gap-3">
        {about && <ProductFacts about={about} name={name} url={url} />}
        <div className="flex flex-wrap gap-2">
          {about && (
            <Button type="button" variant="outline" size="sm" onClick={watchPrice}>
              Price alert
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" disabled={isAdding} onClick={addBought}>
            {isAdding ? <Spinner label="Adding" /> : 'Bought it'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ProductFacts({ about, name, url }: { about: ShopPage; name: string; url: string }) {
  const formatPrice = usePrice();
  const link = getShopLink(url);
  return (
    <div className="text-sm">
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="hit line-clamp-2 no-underline hover:underline"
        >
          {name}
        </a>
      ) : (
        name
      )}
      <p className="text-[13px] text-muted-foreground">
        {[about.shop, about.item.colour].filter(Boolean).join(', ')}
      </p>
      {about.price !== undefined && (
        <p className="mt-1">{formatPrice(about.price, about.currency)}</p>
      )}
    </div>
  );
}

const MOST_ALIKE = 5;

/** What is owned already: the same kind in the same colour, and what it would be worn with. */
function ProductMatches({ product }: { product: Item }) {
  const { s: state } = useApp();
  const { items } = state;
  const { type, hex } = product;
  const alike = useMemo(
    () =>
      items.filter(item => item.type === type && sameColour(item.hex, hex)).slice(0, MOST_ALIKE),
    [items, type, hex],
  );
  const goesWith = useMemo(() => listGoesWith(state, product), [items, type, hex]);
  return (
    <>
      <OwnedRow title="You own" items={alike} />
      <OwnedRow title="Goes with" items={goesWith} />
    </>
  );
}

function OwnedRow({ title, items }: { title: string; items: Item[] }) {
  if (!items.length) {
    return null;
  }
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <ul className="grid max-w-md grid-cols-5 gap-2" aria-label={title}>
        {items.map(item => (
          <li key={item.id}>
            <a
              href={linkToGarment(item)}
              title={item.name}
              aria-label={item.name}
              className="relative block aspect-[4/5] bg-tile"
            >
              <GarmentPicture item={item} width={240} alt="" isTile />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Is it worth buying? From a product page; a pasted size chart or typed numbers say at least whether it fits. */
export function ShopCheck() {
  const { s: state } = useApp();
  const check = useShopCheck();
  const { draft, page } = check;
  const verdict = judgeSizes(draft, state);
  const selected = verdict?.selected;
  const name = page ? draft.name.trim() : '';
  const product = useMemo(
    () =>
      createProductItem({
        type: draft.type,
        name,
        size: selected?.size ?? '',
        fit: selected?.fit,
        about: page?.about?.item,
      }),
    [draft.type, name, selected?.size, selected?.fit, page?.about],
  );
  return (
    <section aria-label="Check" className="scroll-mt-20">
      <SectionHeading title="Check">
        <SegmentedControl
          label="What to check"
          value={draft.mode === 'link' ? 'link' : 'chart'}
          onChange={mode => check.change({ mode })}
          options={[
            ['link', 'Shop link'],
            ['chart', 'Size chart'],
          ]}
        />
      </SectionHeading>
      <div className="grid gap-6">
        <CheckForm check={check} />
        {page && <ProductCard page={page} name={name} url={check.url} size={selected?.size} />}
        <div ref={check.resultRef} className="grid gap-6 empty:hidden" aria-live="polite">
          {verdict && <CheckResult check={check} verdict={verdict} product={product} name={name} />}
        </div>
        {page?.about?.item.hex && check.isTypeKnown && <ProductMatches product={product} />}
      </div>
    </section>
  );
}
