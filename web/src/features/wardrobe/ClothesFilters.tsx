import type { ReactNode } from 'react';
import { Chip } from '../../components/ui/SegmentedControl.tsx';
import { FAMILIES, type Family } from '../../lib/colour.ts';
import { cap } from '../../lib/words.ts';
import { type ClothesView, SORT_ORDERS, STATUS_FILTERS, toggleIn } from './clothes-view.ts';

interface ColourSwatchProps {
  name: string;
  hex: string;
  isOn: boolean;
  onClick: () => void;
}
const ColourSwatch = ({ name, hex, isOn, onClick }: ColourSwatchProps) => (
  <button
    type="button"
    aria-label={name}
    title={name}
    aria-pressed={isOn}
    onClick={onClick}
    className="group grid size-11 place-items-center pointer-fine:size-9"
  >
    <span
      className="size-7 rounded-full border border-input outline-offset-2 outline-foreground group-aria-pressed:outline-2"
      style={{ background: hex }}
    />
  </button>
);

const ChipGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
    {children}
  </div>
);

interface ClothesFiltersProps {
  view: ClothesView;
  change: (changes: Partial<ClothesView>) => void;
  /** Only colours that are in the wardrobe can be chosen. */
  colours: Set<Family>;
}

export const ClothesFilters = ({ view, change, colours }: ClothesFiltersProps) => (
  <div
    role="region"
    aria-label="Filters"
    className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2"
  >
    <ChipGroup label="Status">
      <Chip isOn={!view.statuses.length} onClick={() => change({ statuses: [] })}>
        All
      </Chip>
      {STATUS_FILTERS.map(([status, label]) => (
        <Chip
          key={status}
          isOn={view.statuses.includes(status)}
          onClick={() => change({ statuses: toggleIn(view.statuses, status) })}
        >
          {label}
        </Chip>
      ))}
    </ChipGroup>
    <div className="-mx-1 flex flex-wrap" role="group" aria-label="Colour">
      {FAMILIES.filter(([colour]) => colours.has(colour)).map(([colour, hex]) => (
        <ColourSwatch
          key={colour}
          name={cap(colour)}
          hex={hex}
          isOn={view.colours.includes(colour)}
          onClick={() => change({ colours: toggleIn(view.colours, colour) })}
        />
      ))}
    </div>
    <ChipGroup label="Sort">
      {SORT_ORDERS.map(([sort, label]) => (
        <Chip key={sort} isOn={view.sort === sort} onClick={() => change({ sort })}>
          {label}
        </Chip>
      ))}
    </ChipGroup>
  </div>
);
