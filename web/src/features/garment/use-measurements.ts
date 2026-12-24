import { useState } from 'react';
import type { GarmentFit, Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import type { Measure } from './garment-outlines.ts';
import { keepFilledIn } from './measurements.ts';

/** The same brand, kind and size, already measured. */
const findMeasuredTwin = (item: Item, items: Item[]) =>
  items.find(
    other =>
      other.id !== item.id &&
      other.type === item.type &&
      other.fit &&
      !!item.size &&
      other.size === item.size &&
      other.brand.toLowerCase() === item.brand.toLowerCase(),
  );

/** The measurements while they are being filled in: by hand, from a twin, or from the size chart of the shop. */
export function useMeasurements(item: Item, onSaved: () => void) {
  const { s: state, act } = useApp();
  const [fit, setFit] = useState<GarmentFit>(item.fit ?? {});
  const [source, setSource] = useState<'you' | 'shop'>('you');
  const [isReading, setIsReading] = useState(false);
  const [note, setNote] = useState('');
  const twin = findMeasuredTwin(item, state.items);

  const setMeasure = (measure: Measure, size: number | undefined) =>
    setFit({ ...fit, [measure]: size });
  const typeMeasure = (measure: Measure, size: number | undefined) => {
    setSource('you');
    setMeasure(measure, size);
  };
  const copyTwin = () => {
    setFit({ ...twin?.fit });
    setSource('you');
  };
  const readSizeChart = async () => {
    setIsReading(true);
    const { url, type, size } = item;
    const answer = await act<{ fit: GarmentFit; note?: string }>('POST', '/api/fit/sizechart', {
      url,
      type,
      size,
    });
    setIsReading(false);
    if (!answer?.data) {
      return;
    }
    const found = keepFilledIn(answer.data.fit);
    setFit({ ...fit, ...found });
    if (Object.keys(found).length) {
      setSource('shop');
    }
    setNote(answer.data.note ?? '');
  };
  const save = async () => {
    const filledIn = keepFilledIn(fit);
    const change = { fit: Object.keys(filledIn).length ? filledIn : null, src: { fit: source } };
    if (await act('PATCH', `/api/items/${item.id}`, change, 'Measurements saved')) {
      onSaved();
    }
  };
  return { fit, note, twin, isReading, setMeasure, typeMeasure, copyTwin, readSizeChart, save };
}
