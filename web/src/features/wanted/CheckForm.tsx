import { TYPES } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Input } from '../../components/ui/input.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx';
import { Textarea } from '../../components/ui/textarea.tsx';
import { dropFullStop } from '../../lib/drop-full-stop.ts';
import { type CheckDraft, TYPE_GROUPS } from './check-draft.ts';
import { listTypedSizes } from './judge-sizes.ts';
import { MeasurementTable } from './MeasurementTable.tsx';
import type { ShopCheckState } from './use-shop-check.ts';

const CHART_EXAMPLE = 'Size  S  M  L\nChest  51  54  57\nLength  69  71  73';

interface CheckFormProps {
  check: ShopCheckState;
}

export function CheckForm({ check }: CheckFormProps) {
  const { draft, change, page } = check;
  const isLink = draft.mode === 'link';
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={event => {
        event.preventDefault();
        check.check();
      }}
    >
      {isLink && <LinkField url={draft.url} onChange={change} />}
      {draft.mode === 'chart' && <ChartField chart={draft.chart} onChange={change} />}
      <div className="flex flex-wrap items-end gap-3">
        {(!isLink || page) && <ProductFields check={check} />}
        <FormButtons check={check} />
      </div>
      {draft.mode === 'numbers' && (
        <MeasurementTable
          type={draft.type}
          sizes={listTypedSizes(draft).map(({ size }) => size)}
          fits={draft.typedFits}
          onChange={typedFits => change({ typedFits })}
        />
      )}
      {check.error && <CheckErrorLine check={check} />}
    </form>
  );
}

type OnChange = (changes: Partial<CheckDraft>) => void;

const LinkField = ({ url, onChange }: { url: string; onChange: OnChange }) => (
  <Field label="Product link">
    <Input
      type="url"
      inputMode="url"
      autoComplete="off"
      className={FIELD_HEIGHT}
      value={url}
      placeholder="https://shop.com/product"
      maxLength={2000}
      onChange={event => onChange({ url: event.target.value, readFits: null, selectedIndex: null })}
    />
  </Field>
);

const ChartField = ({ chart, onChange }: { chart: string; onChange: OnChange }) => (
  <Field label="Size chart">
    <Textarea
      rows={5}
      className="min-h-32"
      value={chart}
      maxLength={20000}
      placeholder={CHART_EXAMPLE}
      onChange={event => onChange({ chart: event.target.value })}
    />
  </Field>
);

/** What it is, once there is something to say it about. */
function ProductFields({ check }: CheckFormProps) {
  const { draft, change, page } = check;
  return (
    <>
      {page && (
        <div className="flex-1 basis-60">
          <Field label="Name">
            <Input
              value={draft.name}
              autoComplete="off"
              maxLength={120}
              className={FIELD_HEIGHT}
              onChange={event => change({ name: event.target.value })}
            />
          </Field>
        </div>
      )}
      <TypeField value={check.isTypeKnown ? draft.type : ''} onChange={check.changeType} />
      <div className="w-32">
        <Field label="Sizes">
          <Input
            value={draft.sizes}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="M, L"
            maxLength={60}
            className={FIELD_HEIGHT}
            onChange={event => change({ sizes: event.target.value, selectedIndex: null })}
          />
        </Field>
      </div>
    </>
  );
}

interface TypeFieldProps {
  /** Empty while nobody knows what it is. */
  value: GarmentType | '';
  onChange: (type: GarmentType) => void;
}

const TypeField = ({ value, onChange }: TypeFieldProps) => (
  <div className="grid w-40 gap-1.5 text-sm">
    <span className="font-medium" aria-hidden="true">
      Type
    </span>
    <Select
      value={value}
      onValueChange={type => {
        if (type) {
          onChange(type as GarmentType);
        }
      }}
    >
      <SelectTrigger aria-label="Type" className="h-11! w-full pointer-fine:h-9!">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        {TYPE_GROUPS.map(([group, types]) => (
          <SelectGroup key={group}>
            <SelectLabel>{group}</SelectLabel>
            {types.map(type => (
              <SelectItem key={type} value={type}>
                {TYPES[type].label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  </div>
);

function FormButtons({ check }: CheckFormProps) {
  const { change, progress } = check;
  const { mode } = check.draft;
  const isTyping = mode === 'numbers';
  return (
    <>
      {!isTyping && (
        <Button size="sm" disabled={!!progress}>
          {progress ? <Spinner label={progress} /> : 'Check'}
        </Button>
      )}
      {mode !== 'link' && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => change({ mode: isTyping ? 'chart' : 'numbers' })}
        >
          {isTyping ? 'Paste chart' : 'Enter numbers'}
        </Button>
      )}
    </>
  );
}

/** What went wrong, and the other way when it is the shop that does not answer. */
function CheckErrorLine({ check }: CheckFormProps) {
  const { error, draft, change } = check;
  if (!error) {
    return null;
  }
  const isShopSilent = error.code && error.code !== 'offline' && draft.mode === 'link';
  return (
    <div className="flex flex-wrap items-center gap-3" role="alert">
      <p className="text-sm text-destructive">{dropFullStop(error.text)}</p>
      {isShopSilent && (
        <Button type="button" variant="outline" size="sm" onClick={() => change({ mode: 'chart' })}>
          Paste chart
        </Button>
      )}
    </div>
  );
}
