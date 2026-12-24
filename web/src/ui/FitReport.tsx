// A shim: all of this moved to features/fit, with words for names. New code imports it from there.
import { SizeOptions } from '../features/fit/SizeOptions.tsx';
import { Verdict as NewVerdict, type VerdictProps } from '../features/fit/Verdict.tsx';
import type { Judged } from '../lib/fitcheck/index.ts';

export { UnitSwitch } from '../features/fit/UnitSwitch.tsx';
export { useUnit } from '../features/fit/use-unit.ts';

// These have the old, short names of the properties too.
export const Verdict = ({ k, text }: { k: VerdictProps['verdict']; text: string }) => (
  <NewVerdict verdict={k} text={text} />
);
export const SizePick = ({
  sizes,
  on,
  pick,
}: {
  sizes: { size: string; j: Judged }[];
  on: number;
  pick: (index: number) => void;
}) => (
  <SizeOptions
    sizes={sizes.map(({ size, j: judged }) => ({ size, judged }))}
    chosenIndex={on}
    onChoose={pick}
  />
);
