import type { Care, Fibre } from '../../../../shared/types.ts';

export interface Size {
  size: string;
  inStock?: boolean;
  price?: number;
}
export interface Product {
  name: string;
  brand?: string;
  colour?: string;
  price?: number;
  /** price before the sale */
  was?: number;
  currency?: string;
  /** when the page sells several colours and does not say which one it shows */
  colours?: { name: string; image?: string }[];
  sizes: Size[];
  /** any size, or the one-size item itself; unknown when the shop does not say */
  inStock?: boolean;
  comp: Fibre[];
  care?: Care;
  images: string[];
  /** other pictures of it on the page, perhaps of another colour */
  more?: string[];
  code?: string;
  url: string;
  shop: string;
  /** page: read from the shop itself. lookup: what a product service read there just now. search: what a web search found, so prices may be old. text: pasted by the person */
  how: 'page' | 'lookup' | 'search' | 'text';
}
export type FoundPage = {
  state: 'ok';
  product: Product;
  /** what the page says, for size charts */
  html?: string;
  text: string;
};
export type MissedPage = {
  state: 'blocked' | 'gone' | 'other' | 'down';
  message: string;
  url: string;
};
export type Found = FoundPage | MissedPage;
