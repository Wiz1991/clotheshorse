import { OCC, styleIn } from '../../../../shared/logic.ts';
import type { Deed } from '../../../../shared/orders.ts';

type DeedOf<Kind extends Deed['do']> = Extract<Deed, { do: Kind }>;

const PUT: Record<DeedOf<'put'>['to'], string> = {
  again: 'Wear again',
  worn: 'Worn',
  basket: 'Laundry',
  washing: 'Washing',
  clean: 'Clean',
};
const AWAY: Record<DeedOf<'away'>['to'], string> = {
  away: 'Lent or stored',
  repair: 'In repair',
  ready: 'Back',
};
const FITS: Record<NonNullable<DeedOf<'set'>['fits']>, string> = {
  good: 'Fits',
  snug: 'Snug',
  small: 'Too small',
  loose: 'Loose',
  big: 'Too big',
};

/** What a card says under the garment. */
export function nameDeed(deed: Deed): string {
  switch (deed.do) {
    case 'wear':
      return deed.home ? 'At home' : 'Wearing';
    case 'put':
      return PUT[deed.to];
    case 'away':
      return AWAY[deed.to];
    case 'delete':
      return 'Deleted';
    case 'with':
      return 'Outfits';
    case 'set':
      return nameChange(deed);
  }
}
function nameChange({ home, fits, style }: DeedOf<'set'>): string {
  if (home) {
    return 'Only at home';
  }
  if (fits) {
    return FITS[fits];
  }
  const occasion = style && styleIn(style);
  return occasion ? OCC[occasion].label : 'Saved';
}
