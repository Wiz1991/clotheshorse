import type { Judged } from '../../lib/fitcheck/index.ts';
import { VerdictIcon } from './Verdict.tsx';

export interface SizeOptionsProps {
  sizes: { size: string; judged: Judged }[];
  chosenIndex: number;
  onChoose: (index: number) => void;
}

/** Sizes next to each other, as on a product page. */
export const SizeOptions = ({ sizes, chosenIndex, onChoose }: SizeOptionsProps) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label="Size">
    {sizes.map(({ size, judged }, index) => (
      <button
        type="button"
        key={index}
        aria-pressed={index === chosenIndex}
        onClick={() => onChoose(index)}
        title={judged.text}
        className="inline-flex h-11 min-w-14 items-center justify-center gap-1.5 rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:outline-1 aria-pressed:outline-foreground pointer-fine:h-9"
      >
        {size}
        <VerdictIcon verdict={judged.k} />
        <span className="sr-only">{judged.text}</span>
      </button>
    ))}
  </div>
);
