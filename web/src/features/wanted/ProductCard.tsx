import { useState } from 'react';
import type { ShopPage } from '../../../../shared/types.ts';
import { ShopPicture } from '../../components/ShopPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { usePrice } from '../../lib/price.ts';
import { go } from '../../lib/route.ts';
import { getShopLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import { type CheckedPage, forgetDraft } from './check-draft.ts';

export interface ProductCardProps {
  page: CheckedPage;
  name: string;
  url: string;
  size?: string;
}

/** The product itself, and the two things that can be done about it. */
export function ProductCard({ page, name, url, size }: ProductCardProps) {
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
