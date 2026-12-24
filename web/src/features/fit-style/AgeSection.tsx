import { useState } from 'react';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { FIELD_BOX } from '../../components/ui/field-classes.ts';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { cn } from '../../lib/cn.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { useLook } from './use-look.ts';

const FIRST_YEAR = 1920;
const YOUNGEST = 13;

export function AgeSection() {
  const { look, save } = useLook();
  return (
    <section>
      <SectionHeading title="Age" />
      <div className="grid grid-cols-2 gap-4">
        <BirthYear
          key={look.born}
          saved={look.born}
          onSave={born => save({ born: born ?? null })}
        />
        <div className="col-span-full grid justify-items-start gap-1.5 text-sm">
          <span className="font-medium">People think I am</span>
          <SegmentedControl
            label="People think I am"
            value={look.seems ?? 'same'}
            onChange={seems => save({ seems: seems === 'same' ? null : seems })}
            options={[
              ['younger', 'Younger'],
              ['same', 'My age'],
              ['older', 'Older'],
            ]}
          />
        </div>
      </div>
    </section>
  );
}

interface BirthYearProps {
  saved?: number;
  onSave: (year?: number) => void;
}

function BirthYear({ saved, onSave }: BirthYearProps) {
  const [year, setYear] = useState(saved);
  const lastYear = new Date().getFullYear() - YOUNGEST;
  const isImpossible = year !== undefined && (year < FIRST_YEAR || year > lastYear);
  const finish = () => {
    if (year !== saved && !isImpossible) {
      onSave(year);
    }
  };
  return (
    <label className="grid content-start gap-1.5 text-sm">
      Birth year
      <NumberInput
        className={cn(FIELD_BOX, 'aria-invalid:border-destructive')}
        inputMode="numeric"
        value={year}
        onChange={setYear}
        onBlurCapture={finish}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            finish();
          }
        }}
        aria-invalid={isImpossible}
        placeholder="1999"
      />
    </label>
  );
}
