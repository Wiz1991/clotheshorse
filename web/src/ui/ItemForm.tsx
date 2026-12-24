// A shim: all of this moved to features/garment/form, with words for names. New code imports it from there.
import { GarmentForm, type GarmentFormProps } from '../features/garment/form/GarmentForm.tsx';
import {
  NumberInput as NewNumberInput,
  type NumberInputProps,
} from '../features/garment/form/NumberInput.tsx';

export { clearEmptyFields as forServer } from '../features/garment/form/clear-empty-fields.ts';
export { readNumber } from '../features/garment/form/read-number.ts';

// These have the old, short names of the properties too.
export const NumberInput = ({
  set,
  ...rest
}: Omit<NumberInputProps, 'onChange'> & { set: (value: number | undefined) => void }) => (
  <NewNumberInput onChange={set} {...rest} />
);
export const ItemForm = ({
  owned,
  ...rest
}: Omit<GarmentFormProps, 'hasOwnPage'> & { owned?: boolean }) => (
  <GarmentForm hasOwnPage={owned} {...rest} />
);
