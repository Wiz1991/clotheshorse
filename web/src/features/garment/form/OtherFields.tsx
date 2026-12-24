import { lookOf } from '../../../../../shared/logic.ts';
import { Input } from '../../../components/ui/input.tsx';
import { cn } from '../../../lib/cn.ts';
import { FIELD_GRID, FormField } from './FormField.tsx';
import { INPUT_SIZE, TextInput } from './TextInput.tsx';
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

export interface OtherFieldsProps {
  form: GarmentFormState;
  /** The tags and the notes are on that page already. */
  hasOwnPage?: boolean;
}

/** Everything that may stay empty: where it came from and what the person wants to remember. */
export const OtherFields = ({ form, hasOwnPage }: OtherFieldsProps) => (
  <div className={cn(FIELD_GRID, 'border-t pt-5')}>
    <PurchaseFields form={form} />
    <FormField label="Description" isWide>
      {tie => (
        <TextInput
          {...tie}
          isMultiline
          value={form.item.look ?? ''}
          onChange={look => form.change({ look })}
          maxLength={300}
          placeholder={lookOf({ ...form.item, look: undefined })}
        />
      )}
    </FormField>
    <FormField label="You call it" isWide>
      {tie => (
        <TextInput
          {...tie}
          value={(form.item.calls ?? []).join(', ')}
          onChange={text => form.change({ calls: readList(text, MOST_NAMES, LONGEST_NAME) })}
          autoCapitalize="none"
          placeholder="my Berlin shirt"
        />
      )}
    </FormField>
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
      <FormField label="Bought">
        {tie => (
          <Input
            {...tie}
            type="date"
            className={`${INPUT_SIZE} appearance-none max-[359px]:px-2 max-[359px]:text-sm`}
            max={toDateValue(new Date())}
            value={item.bought ? toDateValue(new Date(item.bought)) : ''}
            onChange={({ target }) =>
              change({ bought: target.value ? readDate(target.value) : undefined })
            }
          />
        )}
      </FormField>
      <FormField label="Shop">
        {tie => (
          <TextInput
            {...tie}
            value={item.store ?? ''}
            onChange={store => change({ store })}
            maxLength={80}
          />
        )}
      </FormField>
      <FormField label="Code" needsCheck={needsCheck('code')}>
        {tie => (
          <TextInput
            {...tie}
            value={item.code ?? ''}
            onChange={code => change({ code })}
            maxLength={60}
            autoCapitalize="characters"
          />
        )}
      </FormField>
      <FormField label="Link">
        {tie => (
          <TextInput
            {...tie}
            type="url"
            inputMode="url"
            value={item.url ?? ''}
            onChange={setLink}
            placeholder="https://"
          />
        )}
      </FormField>
    </>
  );
}

const TagAndNoteFields = ({ form: { item, change } }: { form: GarmentFormState }) => (
  <>
    <FormField label="Tags" isWide>
      {tie => (
        <TextInput
          {...tie}
          value={item.tags.join(', ')}
          onChange={text => change({ tags: readList(text, MOST_TAGS, LONGEST_TAG) })}
          autoCapitalize="none"
          placeholder="work, summer"
        />
      )}
    </FormField>
    <FormField label="Notes" isWide>
      {tie => (
        <TextInput
          {...tie}
          isMultiline
          value={item.notes ?? ''}
          onChange={notes => change({ notes })}
          maxLength={2000}
        />
      )}
    </FormField>
  </>
);
