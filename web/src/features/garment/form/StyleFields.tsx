import { OCC, OCCASIONS, stylesOf, warmth } from '../../../../../shared/logic.ts';
import type { Item, Occasion, Pattern, Texture } from '../../../../../shared/types.ts';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { ToggleRow } from '../../../components/ui/ToggleRow.tsx';
import { ChoiceSelect } from './ChoiceSelect.tsx';
import { FIELD_GRID, FormField, FormLine } from './FormField.tsx';
import { OptionButton } from './OptionButton.tsx';
import type { GarmentFormState } from './use-garment-form.ts';

const PATTERNS: [Pattern, string][] = [
  ['plain', 'Plain'],
  ['stripe', 'Stripe'],
  ['check', 'Check'],
  ['print', 'Print'],
  ['colourblock', 'Colour block'],
];
const TEXTURES: [Texture, string][] = [
  ['jersey', 'Jersey'],
  ['rib', 'Rib'],
  ['cable', 'Cable knit'],
  ['waffle', 'Waffle'],
  ['knit', 'Smooth knit'],
  ['cord', 'Corduroy'],
  ['twill', 'Twill'],
  ['denim', 'Denim'],
  ['oxford', 'Oxford'],
  ['melange', 'Marl or melange'],
  ['fleece', 'Fleece'],
  ['leather', 'Leather'],
  ['satin', 'Satin'],
  ['linen', 'Linen'],
];
const USES = [
  ['rain', 'Rainproof'],
  ['sport', 'Sport'],
  ['home', 'Home only'],
] as const;

/** How it looks, when it is worn and how warm it is. */
export const StyleFields = ({ form }: { form: GarmentFormState }) => (
  <div className="grid gap-2 border-t pt-5">
    <div className={FIELD_GRID}>
      <FormField label="Pattern">
        {tie => (
          <ChoiceSelect
            {...tie}
            value={form.item.pattern}
            onChange={pattern => form.change({ pattern: pattern as Pattern })}
            options={PATTERNS}
          />
        )}
      </FormField>
      <FormField label="Fabric">
        {tie => (
          <ChoiceSelect
            {...tie}
            value={form.item.texture}
            onChange={texture => form.change({ texture: texture as Texture })}
            options={TEXTURES}
          />
        )}
      </FormField>
    </div>
    <StylePicker form={form} />
    <WarmthLine form={form} />
    <div>
      {USES.map(([use, text]) => (
        <ToggleRow
          key={use}
          isOn={!!form.item[use]}
          onChange={isOn => form.change({ [use]: isOn })}
        >
          <span className="text-sm font-normal">{text}</span>
        </ToggleRow>
      ))}
    </div>
  </div>
);

/** Any number of them. Until the person chose, the ones that go with the garment are on. */
function StylePicker({ form: { item, change } }: { form: GarmentFormState }) {
  const styles = item.styles?.length ? item.styles : stylesOf(item);
  const toggle = (style: Occasion) => {
    const isOn = (other: Occasion) =>
      other === style ? !styles.includes(style) : styles.includes(other);
    change({ styles: OCCASIONS.filter(isOn) });
  };
  return (
    <div className="grid gap-1.5" role="group" aria-label="Styles">
      <span className="text-sm font-medium">Styles</span>
      <div className="flex flex-wrap gap-2">
        {OCCASIONS.map(style => (
          <OptionButton key={style} isOn={styles.includes(style)} onClick={() => toggle(style)}>
            {OCC[style].label}
          </OptionButton>
        ))}
      </div>
    </div>
  );
}

type WarmthChoice = 'light' | 'usual' | 'warm';

/** Kept as a number, asked as lighter or warmer than such a garment usually is. */
const WARMTH_FACTORS = { light: 0.7, warm: 1.35 };

const getUsualWarmth = (item: Item) => warmth({ ...item, warm: undefined });

function compareWarmth(item: Item): WarmthChoice {
  const usual = getUsualWarmth(item);
  if (item.warm === undefined) {
    return 'usual';
  }
  if (item.warm < usual * 0.9) {
    return 'light';
  }
  return item.warm > usual * 1.1 ? 'warm' : 'usual';
}

function WarmthLine({ form: { item, change } }: { form: GarmentFormState }) {
  const save = (choice: WarmthChoice) => {
    if (choice === 'usual') {
      change({ warm: undefined });
      return;
    }
    const warm = Math.round(getUsualWarmth(item) * WARMTH_FACTORS[choice] * 100) / 100;
    change({ warm });
  };
  return (
    <FormLine label="Warmth">
      <SegmentedControl
        label="Warmth"
        value={compareWarmth(item)}
        onChange={save}
        options={[
          ['light', 'Lighter'],
          ['usual', 'Usual'],
          ['warm', 'Warmer'],
        ]}
      />
    </FormLine>
  );
}
