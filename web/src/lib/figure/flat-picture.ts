import type { Body, GarmentFit, GarmentType, Item } from '../../../../shared/types.ts';
import { completeBody } from './body.ts';
import { FONT } from './figure-notes.ts';
import { type FlatKey, listFlatParts } from './flat-parts.ts';
import { type FlatShape, shapeFlatGarment } from './flat-shape.ts';
import { cleanHex, format, mix } from './paths.ts';
import { type FullFit, guessFit } from './typical-fit.ts';

interface FlatPictureOptions {
  /** laid over the garment as a dashed line */
  ref?: Pick<Item, 'type' | 'fit' | 'art'>;
  /** the measurement that is marked */
  active?: FlatKey | null;
  guide?: boolean;
  body?: Body;
}

/** One garment laid flat at true proportions. */
export function drawFlatPicture(
  item: Pick<Item, 'type' | 'fit' | 'hex' | 'art'>,
  options: FlatPictureOptions,
): string {
  const { type } = item;
  const { ref: reference, guide } = options;
  const fit = completeFit(item, options);
  const garment = shapeFlatGarment(type, fit);
  const overlay = reference
    ? shapeFlatGarment(type, { ...fit, ...reference.fit } as FullFit)
    : null;
  const half = Math.max(garment.half, overlay?.half ?? 0) + 6;
  const height = Math.max(garment.height, overlay?.height ?? 0) + 9;
  const label = reference
    ? 'Outline laid over your best-fitting one'
    : 'Where to measure the garment, laid flat';
  const cloth = `<path d="${garment.path}" fill="${guide ? '#d9d9d9' : cleanHex(item.hex)}" stroke="#000" stroke-opacity=".35" stroke-width=".5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${format(-half)} -6 ${format(half * 2)} ${format(height + 2)}" role="img" aria-label="${label}">${cloth}${overlay ? drawOverlay(overlay) : ''}${guide ? drawGuide(type, garment, options.active) : ''}</svg>`;
}

/** What has not been measured comes from the reference, then from what is typical. */
function completeFit(
  item: Pick<Item, 'type' | 'fit' | 'art'>,
  { ref: reference, body }: FlatPictureOptions,
): FullFit {
  const typical = guessFit(item, completeBody(body));
  const isLong = (fit?: GarmentFit) => (fit?.sleeve ?? 0) > 40;
  // a long-sleeved reference says nothing about the sleeves of a tee
  const ownSleeve = isLong(typical) !== isLong(reference?.fit) && { sleeve: typical.sleeve };
  return { ...typical, ...reference?.fit, ...ownSleeve, ...item.fit } as FullFit;
}

/** Dark dashes on white, to be seen on any colour. */
const drawOverlay = ({ path }: FlatShape) =>
  `<path d="${path}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.9"/><path d="${path}" fill="none" stroke="#111" stroke-width="1.1" stroke-dasharray="3 1.900"/>`;

/** How far along its line the number stands, so that numbers do not cover each other. */
const NUMBER_PLACES: Partial<Record<FlatKey, number>> = {
  waist: 0.24,
  hip: 0.8,
  length: 0.72,
  rise: 0.5,
};

const drawGuide = (type: GarmentType, garment: FlatShape, active?: FlatKey | null) =>
  listFlatParts(type)
    .map((part, index) => drawDimension(garment, part.k, index + 1, active))
    .join('');

function drawDimension(
  { dimensions }: FlatShape,
  key: FlatKey,
  number: number,
  active?: FlatKey | null,
): string {
  const ends = dimensions[key];
  if (!ends) {
    return '';
  }
  const [from, to] = ends;
  const isActive = active === key;
  const colour = isActive || !active ? '#111' : '#8a8a8a';
  const place = NUMBER_PLACES[key] ?? 0.5;
  const x = mix(from[0], to[0], place);
  const y = mix(from[1], to[1], place);
  const line = `<path d="M${format(from[0])} ${format(from[1])}L${format(to[0])} ${format(to[1])}" stroke="${colour}" stroke-width="${isActive ? 1.3 : 0.6}" stroke-dasharray="${isActive ? 'none' : '1.6 1.2'}"/>`;
  const dots = ends
    .map(
      point =>
        `<circle cx="${format(point[0])}" cy="${format(point[1])}" r="${isActive ? 1.6 : 1}" fill="${colour}"/>`,
    )
    .join('');
  const tag = `<circle cx="${format(x)}" cy="${format(y)}" r="${isActive ? 4.4 : 3.7}" fill="${colour}"/><text x="${format(x)}" y="${format(y + 1.6)}" font-size="4.8" font-weight="600" fill="#fff" text-anchor="middle" font-family="${FONT}">${number}</text>`;
  return line + dots + tag;
}
