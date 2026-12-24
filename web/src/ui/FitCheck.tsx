// A shim: all of this moved to features/fit, with words for names. New code imports it from there.
import type { ReactNode } from 'react';
import type { Item } from '../../../shared/types.ts';
import { GarmentPicture } from '../components/GarmentPicture.tsx';
import { FitDetails } from '../features/fit/FitDetails.tsx';
import { OwnFit as NewOwnFit } from '../features/fit/OwnFit.tsx';
import type { Judged } from '../lib/fitcheck/index.ts';

export { BestFits as Best } from '../features/fit/BestFits.tsx';
export { FoldedSection as Fold } from '../features/fit/FitDetails.tsx';

// These have the old, short names of the properties too.
export const Report = ({ i, j }: { i: Item; j: Judged }) => <FitDetails item={i} judged={j} />;
export const OwnFit = ({ i, children }: { i: Item; children?: ReactNode }) => (
  <NewOwnFit item={i}>{children}</NewOwnFit>
);
/** Only Wanted uses it. */
export const Tile = ({ i }: { i: Item }) => (
  <span className="block h-14 w-11 shrink-0 bg-tile">
    <GarmentPicture item={i} width={160} alt="" className="size-full object-contain p-0.5" />
  </span>
);
