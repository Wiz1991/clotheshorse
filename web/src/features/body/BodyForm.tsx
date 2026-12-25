// The measurements of the person, as one compact form.

import { useMemo, useState } from 'react';
import { NumberInput } from '../../components/TextInput.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Folded } from '../../components/ui/collapsible.tsx';
import { Field } from '../../components/ui/field.tsx';
import { BODY_PARTS, type BodyKey, drawBodyGuide } from '../../lib/figure/index.ts';
import { useApp } from '../../lib/store.tsx';
import { useBusy } from '../../lib/use-busy.ts';
import { useUnit } from '../fit/use-unit.ts';
import {
  applyChanges,
  type BodyChanges,
  convertFromInches,
  listImpossibleParts,
  looksLikeInches,
  toCentimetres,
  toShownLength,
} from './body-measures.ts';

function useBodyForm(onSaved?: () => void) {
  const { s: state, act } = useApp();
  const unit = useUnit();
  const saved = state.settings.body;
  const [changes, setChanges] = useState<BodyChanges>({});
  const [isSaving, run] = useBusy();
  const body = useMemo(() => applyChanges(saved, changes), [saved, changes]);
  const impossible = listImpossibleParts(body);
  const change = (next: BodyChanges) => setChanges(old => ({ ...old, ...next }));
  const save = async () => {
    // the whole body, because the server replaces it
    if (await run(() => act('PATCH', '/api/settings', { body }, 'Saved'))) {
      setChanges({});
      onSaved?.();
    }
  };
  return {
    body,
    unit,
    impossible,
    isInInches: unit === 'cm' && looksLikeInches(body, impossible),
    hasChanges: Object.keys(changes).length > 0,
    isSaving,
    setLength: (part: BodyKey, length?: number) =>
      change({ [part]: length ? toCentimetres(length, unit) : null }),
    convert: () => change(convertFromInches(body, impossible)),
    save,
  };
}

type BodyFormState = ReturnType<typeof useBodyForm>;

export function BodyForm({ onSaved, label = 'Save' }: { onSaved?: () => void; label?: string }) {
  const { s: state } = useApp();
  const form = useBodyForm(onSaved);
  const [activePart, setActivePart] = useState<BodyKey | null>(null);
  const { body, isInInches, hasChanges } = form;
  const { dept } = state.settings;
  const guide = useMemo(() => drawBodyGuide(body, activePart, dept), [body, activePart, dept]);
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        form.save();
      }}
    >
      <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-4">
        {BODY_PARTS.map(([part, name]) => (
          <MeasureField
            key={part}
            part={part}
            name={name}
            form={form}
            onFocus={() => setActivePart(part)}
            onBlur={() => setActivePart(null)}
          />
        ))}
      </div>
      {(isInInches || hasChanges) && (
        <div className="mt-4 flex justify-end gap-2">
          {isInInches && (
            <Button variant="outline" size="sm" onClick={form.convert}>
              Convert from inches
            </Button>
          )}
          {hasChanges && (
            <Button type="submit" size="sm" disabled={form.isSaving}>
              {label}
            </Button>
          )}
        </div>
      )}
      <HowToMeasure drawing={guide} />
    </form>
  );
}

interface MeasureFieldProps {
  part: BodyKey;
  name: string;
  form: BodyFormState;
  onFocus: () => void;
  onBlur: () => void;
}

function MeasureField({ part, name, form, onFocus, onBlur }: MeasureFieldProps) {
  const { body, unit, impossible, isInInches, setLength } = form;
  const isImpossible = impossible.includes(part);
  return (
    <Field
      label={name}
      unit={unit}
      isWrong={isImpossible}
      error={isImpossible && !isInInches && 'Check this'}
    >
      <NumberInput
        id={`fit-${part}`}
        key={unit}
        unit={unit}
        value={toShownLength(body[part], unit)}
        onChange={length => setLength(part, length)}
        onFocusCapture={onFocus}
        onBlurCapture={onBlur}
      />
    </Field>
  );
}

const HowToMeasure = ({ drawing }: { drawing: string }) => (
  <div className="mt-5 border-t">
    <Folded title="How to measure" className="sm:grid-cols-2">
      <div
        className="grid place-items-center bg-tile py-3 [&>svg]:h-auto [&>svg]:max-h-[420px] [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: drawing }}
      />
      <ol className="grid content-start gap-2.5">
        {BODY_PARTS.map(([part, name, explanation], index) => (
          <li key={part} className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
            <span className="text-muted-foreground">{index + 1}</span>
            <span>
              {name}
              <span className="block text-[13px] text-muted-foreground">
                {explanation.replace(/\.$/, '')}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Folded>
  </div>
);
