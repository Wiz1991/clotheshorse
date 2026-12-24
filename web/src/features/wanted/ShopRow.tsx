// The parts of a row for something in a shop: a price alert, or a find that was saved.
import type { ReactNode } from 'react';
import { ShopPicture } from '../../components/ShopPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { usePrice } from '../../lib/price.ts';
import { getShopLink } from '../../lib/shop-link.ts';

export const ShopRowPicture = ({ id, alt }: { id?: string; alt?: string }) => (
  <span className="block h-14 w-11 shrink-0 overflow-hidden bg-tile">
    <ShopPicture id={id} alt={alt} isSmall />
  </span>
);

/** A link to the shop, unless the address is not one. */
export function ShopRowTitle({ title, url }: { title: string; url: string }) {
  const link = getShopLink(url);
  if (!link) {
    return title;
  }
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="-my-3 block py-3 no-underline hover:underline"
    >
      <span className="line-clamp-2">{title}</span>
    </a>
  );
}

export interface ShopRowPriceProps {
  price: number;
  /** Only shown when it was more. */
  before?: number;
  currency?: string;
}

export function ShopRowPrice({ price, before, currency }: ShopRowPriceProps) {
  const formatPrice = usePrice();
  return (
    <>
      {formatPrice(price, currency)}
      {before !== undefined && before > price && (
        <s className="block text-[13px] text-muted-foreground">
          <span className="sr-only">Before </span>
          {formatPrice(before, currency)}
        </s>
      )}
    </>
  );
}

export const ShopRowMenu = ({ title, children }: { title: string; children: ReactNode }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-2"
        aria-label={`More for ${title}`}
        title="More"
      >
        <Icon name="more" size={18} />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">{children}</DropdownMenuContent>
  </DropdownMenu>
);
