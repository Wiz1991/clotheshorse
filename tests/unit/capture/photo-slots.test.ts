// The places of the photos of one garment, several of a kind.
import { describe, expect, it } from 'vitest';
import {
  findFreeSlot,
  listSlots,
  MOST_OF_A_KIND,
  type QueuedGarment,
  type ShotSlot,
  withoutShot,
} from '../../../web/src/features/add/photo-queue/queue-types.ts';

const garmentWith = (...slots: ShotSlot[]): QueuedGarment => ({
  id: 'g',
  created: 0,
  closed: false,
  shots: Object.fromEntries(slots.map(slot => [slot, { id: slot, state: 'ready' }])),
});

describe('photos of one kind', () => {
  it('are listed by kind, in the order they were taken', () => {
    const garment = garmentWith('label-2', 'back', 'label', 'front');

    expect(listSlots(garment)).toEqual(['front', 'label', 'label-2', 'back']);
  });
  it('move up when one before them is removed', () => {
    const shots = withoutShot(garmentWith('front', 'label', 'label-2', 'label-3'), 'label');

    expect(shots.label?.id).toBe('label-2');
    expect(shots['label-2']?.id).toBe('label-3');
    expect(Object.keys(shots)).toHaveLength(3);
  });
  it('go to the next free place until there are enough', () => {
    expect(findFreeSlot(undefined, 'label')).toBe('label');
    expect(findFreeSlot(garmentWith('label'), 'label')).toBe('label-2');
    const all = Array.from(
      { length: MOST_OF_A_KIND },
      (_, i): ShotSlot => (i ? `label-${i + 1}` : 'label'),
    );
    expect(findFreeSlot(garmentWith(...all), 'label')).toBeUndefined();
  });
});
