import { where } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';

function describeObstacle(item: Item): string {
  switch (where(item).k) {
    case 'basket':
      return 'Laundry';
    case 'washing':
      return 'Washing';
    case 'drying':
      return 'Drying';
    case 'away':
      return describeAbsence(item);
    default:
      return '';
  }
}

function describeAbsence(item: Item): string {
  if (item.status === 'packed') {
    return 'Packed';
  }
  return item.status === 'repair' ? 'Repair' : 'Away';
}

/** Only what gets in the way of wearing it. Clean and ready needs no label. */
export function GarmentFlag({ item }: { item: Item }) {
  const text = describeObstacle(item);
  if (!text) {
    return null;
  }
  return (
    <span className="absolute top-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">
      {text}
    </span>
  );
}
