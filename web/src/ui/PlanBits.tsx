// A shim: all of this moved to features/planning and lib/copy-text.ts, with words for names. New code imports it from there.
import type { Item } from '../../../shared/types.ts';
import type { Wash } from '../../../shared/washing.ts';
import { GarmentStrip } from '../features/planning/GarmentStrip.tsx';
import { LoadDeadline } from '../features/planning/LoadDeadline.tsx';
import { LoadSettings } from '../features/planning/LoadSettings.tsx';

export {
  EDGE_MENU_BUTTON as DOTS,
  getNoteClass as tone,
  MENU_ROW as ROW,
  SHEET_FOOTER as FOOT,
  TALL_FIELD as TALL,
  TICK_BOX as TICK,
} from '../features/planning/control-classes.ts';
export {
  getStartIcon as startIcon,
  getStartWord as startWord,
  keepTimesTogether as tight,
} from '../features/planning/load-words.ts';
export {
  describeAvailability as availWords,
  describeWashBy as washBy,
  formatDateSpan as span,
  formatWeather as skyText,
  isDueSoon as dueSoon,
  toTimeValue as timeValue,
} from '../features/planning/plan-words.ts';
export { useLiveState as useLive, useNow } from '../features/planning/use-live-state.ts';
export { copyText } from '../lib/copy-text.ts';

// These have the old, short names of the properties too.
export const Strip = ({
  big,
  row,
  ...rest
}: {
  items: Item[];
  big?: boolean;
  row?: boolean;
  max?: number;
  className?: string;
}) => <GarmentStrip isBig={big} isRow={row} {...rest} />;
export const Deadline = ({
  w,
  by,
  why,
  big,
}: {
  w: Pick<Wash, 'k'>;
  by?: number;
  why?: string;
  big?: boolean;
}) => <LoadDeadline load={w} by={by} reason={why} isBig={big} />;
export const LoadLines = ({ w }: { w: Wash }) => <LoadSettings load={w} />;
