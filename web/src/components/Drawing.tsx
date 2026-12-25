// The chest of drawers that the app is named after, in the state the page is in. scripts/draw.ts makes the pictures.
import { cn } from '../lib/cn.ts';

const urls = import.meta.glob<string>('./drawings/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export type DrawingName =
  /** All drawers open, nothing in them. */
  | 'empty'
  /** Clean clothes on top. */
  | 'folded'
  /** The drawers are empty, the laundry basket is full. */
  | 'all-worn'
  /** Two empty hangers above it. */
  | 'hangers'
  /** Everything was looked through. */
  | 'searched'
  /** One drawer is gone. */
  | 'missing'
  | 'suitcase'
  | 'parcels'
  | 'mirror'
  /** A knob has come off. */
  | 'broken'
  /** Full of clothes. */
  | 'full';

export interface DrawingProps {
  name: DrawingName;
  className?: string;
}

/** Says nothing to a screen reader, because the words beside it do. */
export const Drawing = ({ name, className }: DrawingProps) => (
  <img
    src={urls[`./drawings/${name}.webp`]}
    alt=""
    width={292}
    height={274}
    draggable={false}
    className={cn('h-auto w-56 max-w-full select-none', className)}
  />
);
