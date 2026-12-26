import type { Stain } from '../../../../shared/washing.ts';

/** What can be done to garments. A tap on a picture carries out one that waited. */
export type Deed =
  | {
      do: 'wear';
      /** at home, or going out. Not set: nobody said */
      home?: boolean;
      style?: string;
      /** on top of what is on */
      more?: boolean;
    }
  | { do: 'put'; to: 'again' | 'worn' | 'basket' | 'washing' | 'clean' }
  | { do: 'away'; to: 'away' | 'repair' | 'ready' }
  | { do: 'delete' }
  /** outfits that go with it. Changes nothing */
  | { do: 'with'; style?: string }
  | {
      do: 'set';
      /** only for at home from now on */
      home?: boolean;
      fits?: Fits;
      name?: string;
      size?: string;
      note?: string;
      tag?: string;
      untag?: string;
      /** what made a stain. none: it is gone */
      stain?: Stain | 'none';
      /** what the person calls it, and a name they no longer use */
      call?: string;
      uncall?: string;
      look?: string;
      /** the style it belongs to, in their words */
      style?: string;
    };
export type Fits = 'good' | 'snug' | 'small' | 'loose' | 'big';
export type DeedOf<Kind extends Deed['do']> = Extract<Deed, { do: Kind }>;
