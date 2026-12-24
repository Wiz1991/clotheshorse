// The measurements of the person, as one compact form.
import { useMemo, useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion.tsx';
import { Button } from '../../components/ui/button.tsx';
import { FIELD_BOX } from '../../components/ui/field-classes.ts';
import { cn } from '../../lib/cn.ts';
import { BODY_PARTS, type BodyKey, drawBodyGuide } from '../../lib/figure/index.ts';
import { useApp } from '../../lib/store.tsx';
import { useUnit } from '../fit/use-unit.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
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
  const [isSaving, setIsSaving] = useState(false);
  const body = useMemo(() => applyChanges(saved, changes), [saved, changes]);
  const impossible = listImpossibleParts(body);
  const change = (next: BodyChanges) => setChanges(old => ({ ...old, ...next }));
  const save = async () => {
    setIsSaving(true);
    // the whole body, because the server replaces it
    const isSaved = await act('PATCH', '/api/settings', { body }, 'Saved');
    setIsSaving(false);
    if (isSaved) {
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
            <Button type="button" variant="outline" size="sm" onClick={form.convert}>
              Convert from inches
            </Button>
          )}
          {hasChanges && (
            <Button size="sm" disabled={form.isSaving}>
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
    <label className="grid content-start gap-1.5 text-sm">
      {name}
      <span className="relative">
        <NumberInput
          id={`fit-${part}`}
          key={unit}
          className={cn(FIELD_BOX, 'pr-9 aria-invalid:border-destructive')}
          value={toShownLength(body[part], unit)}
          onChange={length => setLength(part, length)}
          aria-label={`${name}, ${unit}`}
          aria-invalid={isImpossible}
          onFocusCapture={onFocus}
          onBlurCapture={onBlur}
        />
        <span
          className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground"
          aria-hidden="true"
        >
          {unit}
        </span>
      </span>
      {isImpossible && !isInInches && (
        <span className="text-[13px] text-destructive">Check this</span>
      )}
    </label>
  );
}

const HowToMeasure = ({ drawing }: { drawing: string }) => (
  <Accordion type="single" collapsible className="mt-5 border-t">
    <AccordionItem value="how" className="border-b!">
      <AccordionTrigger className="items-center py-3 font-normal hover:no-underline">
        How to measure
      </AccordionTrigger>
      <AccordionContent className="grid gap-4 sm:grid-cols-2">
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
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);
