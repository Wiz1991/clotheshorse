import { after, care as getCare } from '../../../../../shared/logic.ts';
import type { Care } from '../../../../../shared/types.ts';
import { type Choice, ChoiceSelect } from '../../../components/ui/ChoiceSelect.tsx';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { ToggleRow } from '../../../components/ui/ToggleRow.tsx';
import { AFTER_WEARING, findUsualPlace } from '../AfterWearing.tsx';
import { FIELD_GRID, FormField, FormLine } from './FormField.tsx';
import type { GarmentFormState } from './use-garment-form.ts';

const USUAL_TEMPERATURE = 30;
const TEMPERATURES = [20, 30, 40, 60, 90];
/** A gentle programme is machine washing with a bar under the tub, but one choice for the person. */
const GENTLE = 'gentle';
const WASHES: [Care['wash'] | typeof GENTLE, string][] = [
  ['machine', 'Machine'],
  [GENTLE, 'Machine, gentle'],
  ['wool', 'Wool cycle'],
  ['hand', 'By hand'],
  ['dryclean', 'Dry clean'],
  ['wipe', 'Wipe'],
];

const isWashedInWater = (wash: Care['wash']) => wash !== 'wipe' && wash !== 'dryclean';

/** What is not washed has no temperature and does not go in the dryer. */
function changeCare(care: Care, patch: Partial<Care>): Care {
  const { temp, ...changed } = { ...care, ...patch };
  if (!isWashedInWater(changed.wash)) {
    return { ...changed, tumble: false };
  }
  return { ...changed, temp: temp ?? USUAL_TEMPERATURE };
}

function readWash(choice: string): Partial<Care> {
  if (choice === GENTLE) {
    return { wash: 'machine', mild: true };
  }
  return { wash: choice as Care['wash'], mild: choice === 'machine' ? false : undefined };
}

function listTemperatures(current: number): Choice[] {
  const temperatures = [...new Set([...TEMPERATURES, current])].sort((a, b) => a - b);
  return temperatures.map(degrees => [String(degrees), `${degrees}°`]);
}

/** How to wash it. */
export function CareFields({ form }: { form: GarmentFormState }) {
  const care = getCare(form.item);
  const isWashed = isWashedInWater(care.wash);
  const temperature = care.temp ?? USUAL_TEMPERATURE;
  const setCare = (patch: Partial<Care>) => form.change({ care: changeCare(care, patch) });
  return (
    <>
      <div className={FIELD_GRID}>
        <FormField label="Wash" needsCheck={form.needsCheck('care')} isWide={!isWashed}>
          {tie => (
            <ChoiceSelect
              {...tie}
              value={care.wash === 'machine' && care.mild ? GENTLE : care.wash}
              onChange={choice => setCare(readWash(choice))}
              options={WASHES}
            />
          )}
        </FormField>
        {isWashed && (
          <FormField label="Temperature">
            {tie => (
              <ChoiceSelect
                {...tie}
                value={String(temperature)}
                onChange={degrees => setCare({ temp: Number(degrees) })}
                options={listTemperatures(temperature)}
              />
            )}
          </FormField>
        )}
      </div>
      {care.wash !== 'wipe' && (
        <FormLine label="Iron">
          <SegmentedControl
            label="Iron"
            value={String(care.iron) as '0' | '1' | '2'}
            onChange={heat => setCare({ iron: Number(heat) as Care['iron'] })}
            options={[
              ['0', 'No'],
              ['1', 'Cool'],
              ['2', 'Medium'],
            ]}
          />
        </FormLine>
      )}
      {isWashed && <TumbleDryLine care={care} onChange={setCare} />}
      {isWashed && (
        <div>
          <ToggleRow isOn={care.bleach} onChange={bleach => setCare({ bleach })}>
            <span className="text-sm font-normal">Bleach</span>
          </ToggleRow>
        </div>
      )}
    </>
  );
}

type DryerHeat = 'no' | 'low' | 'normal';

const DRYER_CARE: Record<DryerHeat, Pick<Care, 'tumble' | 'heat'>> = {
  no: { tumble: false, heat: undefined },
  low: { tumble: true, heat: 1 },
  normal: { tumble: true, heat: 2 },
};

function getDryerHeat({ tumble, heat }: Care): DryerHeat {
  if (!tumble) {
    return 'no';
  }
  return heat === 2 ? 'normal' : 'low';
}

interface TumbleDryLineProps {
  care: Care;
  onChange: (patch: Partial<Care>) => void;
}

const TumbleDryLine = ({ care, onChange }: TumbleDryLineProps) => (
  <FormLine label="Tumble dry">
    <SegmentedControl
      label="Tumble dry"
      value={getDryerHeat(care)}
      onChange={heat => onChange(DRYER_CARE[heat])}
      options={[
        ['no', 'No'],
        ['low', 'Low'],
        ['normal', 'Normal'],
      ]}
    />
  </FormLine>
);

export function AfterWearingLine({ form: { item, change } }: { form: GarmentFormState }) {
  const usual = findUsualPlace(item);
  return (
    <FormLine label="After wearing">
      <SegmentedControl
        label="After wearing"
        value={after(item)}
        onChange={place => change({ after: place === usual ? undefined : place })}
        options={AFTER_WEARING}
      />
    </FormLine>
  );
}
