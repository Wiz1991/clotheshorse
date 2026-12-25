import { lookOf } from '../../../../../shared/logic.ts';
import { TextInput } from '../../../components/TextInput.tsx';
import { Field } from '../../../components/ui/field.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { cn } from '../../../lib/cn.ts';
import { FIELD_GRID } from './FormField.tsx';
import type { GarmentFormState } from './use-garment-form.ts';

const MOST_TAGS = 30;
const LONGEST_TAG = 40;
const MOST_NAMES = 12;
const LONGEST_NAME = 60;

/** Year, month and day as a date input wants them. Swedish writes a date that way. */
const toDateValue = (time: Date) => time.toLocaleDateString('sv');
/** Noon, so that it is the same day in every time zone nearby. */
const readDate = (value: string) => new Date(`${value}T12:00`).getTime();

/** The address in what was typed. Null while it is not a whole one yet. */
function readLink(text: string) {
  const typed = text.trim();
  const url = !typed || /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  return !url || /^https?:\/\/[^\s.]+\.[^\s.]\S+$/i.test(url) ? url : null;
}

/** What stands between the commas, every word once. */
function readList(text: string, most: number, longest: number) {
  const words = text.split(',').map(word => word.trim().slice(0, longest));
  return [...new Set(words.filter(Boolean))].slice(0, most);
}

interface OtherFieldsProps {
  form: GarmentFormState;
  /** The tags and the notes are on that page already. */
  hasOwnPage?: boolean;
}

/** Everything that may stay empty: where it came from and what the person wants to remember. */
export const OtherFields = ({ form, hasOwnPage }: OtherFieldsProps) => (
  <div className={cn(FIELD_GRID, 'border-t pt-5')}>
    <PurchaseFields form={form} />
    <Field label="Description" className="col-span-full">
      <TextInput
        isMultiline
        value={form.item.look ?? ''}
        onChange={look => form.change({ look })}
        maxLength={300}
        placeholder={lookOf({ ...form.item, look: undefined })}
      />
    </Field>
    <Field label="You call it" className="col-span-full">
      <TextInput
        value={(form.item.calls ?? []).join(', ')}
        onChange={text => form.change({ calls: readList(text, MOST_NAMES, LONGEST_NAME) })}
        autoCapitalize="none"
        placeholder="my Berlin shirt"
      />
    </Field>
    {!hasOwnPage && <TagAndNoteFields form={form} />}
  </div>
);

function PurchaseFields({ form: { item, change, needsCheck } }: { form: GarmentFormState }) {
  const setLink = (text: string) => {
    const url = readLink(text);
    if (url !== null) {
      change({ url });
    }
  };
  return (
    <>
      <Field label="Bought">
        <Input
          type="date"
          className="appearance-none max-[359px]:px-2 max-[359px]:text-sm"
          max={toDateValue(new Date())}
          value={item.bought ? toDateValue(new Date(item.bought)) : ''}
          onChange={({ target }) =>
            change({ bought: target.value ? readDate(target.value) : undefined })
          }
        />
      </Field>
      <Field label="Shop">
        <TextInput value={item.store ?? ''} onChange={store => change({ store })} maxLength={80} />
      </Field>
      <Field label="Code" isUnsure={needsCheck('code')}>
        <TextInput
          value={item.code ?? ''}
          onChange={code => change({ code })}
          maxLength={60}
          autoCapitalize="characters"
        />
      </Field>
      <Field label="Link">
        <TextInput
          type="url"
          inputMode="url"
          value={item.url ?? ''}
          onChange={setLink}
          placeholder="https://"
        />
      </Field>
    </>
  );
}

const TagAndNoteFields = ({ form: { item, change } }: { form: GarmentFormState }) => (
  <>
    <Field label="Tags" className="col-span-full">
      <TextInput
        value={item.tags.join(', ')}
        onChange={text => change({ tags: readList(text, MOST_TAGS, LONGEST_TAG) })}
        autoCapitalize="none"
        placeholder="work, summer"
      />
    </Field>
    <Field label="Notes" className="col-span-full">
      <TextInput
        isMultiline
        value={item.notes ?? ''}
        onChange={notes => change({ notes })}
        maxLength={2000}
      />
    </Field>
  </>
);
