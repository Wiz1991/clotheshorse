import { slot } from '../../../../shared/logic.ts';
import type { DrawnGarment, GarmentInput } from './garment.ts';
import { drawLegs } from './legs.ts';
import { drawLine, type Point } from './paths.ts';
import { drawShoes } from './shoes.ts';
import { drawSkirt } from './skirt.ts';
import { drawUpper } from './upper.ts';

export function drawGarment(input: GarmentInput): DrawnGarment {
  const { type } = input.item;
  const worn = slot(input.item);
  if (worn === 'shoes') {
    return drawShoes(input);
  }
  if (type === 'skirt') {
    return drawSkirt(input);
  }
  if (worn === 'bottom') {
    return drawLegs(input);
  }
  return type === 'jumpsuit' ? drawJumpsuit(input) : drawUpper(input);
}

function drawJumpsuit(input: GarmentInput): DrawnGarment {
  const { waist, waistHalf } = input.marks;
  const upper = drawUpper({ ...input, isOpen: false });
  const legs = drawLegs(input);
  const waistSeam: Point[] = [
    [-waistHalf - 1, waist - 1.4],
    [0, waist - 2.2],
    [waistHalf + 1, waist - 1.4],
  ];
  return {
    cloth: [...legs.cloth, ...upper.cloth],
    details: legs.details + upper.details + drawLine(waistSeam, 0.5, 0.5),
    notes: { ...upper.notes, ...legs.notes },
  };
}
