// What the cloth of a garment looks like, in words for the picture model.
import type { Item } from '../../../../shared/types.ts';

const CLOTH: Partial<Record<Item['texture'], string>> = {
  rib: 'ribbed knit, every rib visible',
  cable: 'cable knit with raised cables',
  waffle: 'waffle knit with its small squares',
  cord: 'corduroy with its ridges',
  twill: 'twill with its fine diagonal lines',
  denim: 'denim with its weave and fading',
  oxford: 'oxford cloth with its fine basket weave',
  knit: 'knit with visible stitches',
  melange: 'marl, flecked with lighter and darker yarn',
  fleece: 'soft brushed fleece',
  leather: 'leather with its grain',
  satin: 'satin with a soft sheen',
  linen: 'linen with its uneven threads',
};
/** Nothing for jersey: it is also what stands there when nobody knows. */
export const clothWords = ({ texture }: Item): string => CLOTH[texture] ?? '';

/** Cloth whose surface is easily lost when the garment gets small. */
export const hasRelief = (item: Item): boolean =>
  !!clothWords(item) && item.texture !== 'leather' && item.texture !== 'satin';
