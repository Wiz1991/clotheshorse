// What is written beside the figure: the ruler on the left and the fit of each part on the right.
import type { FitRow } from '../../../../shared/logic.ts';
import type { Landmarks } from './body.ts';
import type { DrawnGarment } from './garment.ts';
import { format } from './paths.ts';
import { formatDifference, type Unit } from './units.ts';

export const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
/** Room above the head and below the feet. */
export const SPACE_ABOVE = 6;
const SPACE_BELOW = 5;
/** Two notes closer together than this would overlap. */
const NOTE_SPACING = 15;
const LOWEST_NOTE = 10;

export interface Page {
  /** half the width of the picture */
  half: number;
  height: number;
  /** where the floor is, from the top */
  floor: number;
  /** where the notes start, right of the hand */
  notesX: number;
  /** from a height above the floor to a place in the picture */
  toScreen: (y: number) => string;
}

export function layOutPage(marks: Landmarks): Page {
  const notesX = marks.armAt(marks.armLength, 5)[0] + 3;
  return {
    half: Math.max(62, notesX + 22),
    height: marks.height + SPACE_ABOVE + SPACE_BELOW,
    floor: SPACE_ABOVE + marks.height,
    notesX,
    toScreen: y => format(SPACE_ABOVE + marks.height - y),
  };
}

interface Text {
  x: number;
  y: number;
  text: string;
  size: number;
  colour: string;
  weight?: number;
}
const drawText = ({ x, y, text, size, colour, weight = 500 }: Text, page: Page) =>
  `<text x="${format(x)}" y="${page.toScreen(y)}" font-size="${size}" font-weight="${weight}" fill="${colour}" text-anchor="start" font-family="${FONT}">${text}</text>`;

/** A mark every 50 cm, or every 20 inches. */
export function drawRuler(marks: Landmarks, page: Page, unit: Unit): string {
  const spacing = unit === 'in' ? 50.8 : 50;
  const nameOf = (step: number) => {
    if (!step) {
      return 'Floor';
    }
    return unit === 'in' ? `${step * 20} in` : `${step * 50} cm`;
  };
  return [0, 1, 2, 3]
    .filter(step => step * spacing < marks.height - 6)
    .map(step => {
      const y = step * spacing;
      const tick = `<path d="M${format(-page.half + 1)} ${page.toScreen(y)}h4" stroke="#111" stroke-opacity=".45" stroke-width=".4"/>`;
      const name = { x: -page.half + 6, y: y - 1.5, text: nameOf(step), size: 4.4 };
      return tick + drawText({ ...name, colour: '#6b6b6b' }, page);
    })
    .join('');
}

interface Note {
  row: FitRow;
  /** the spot on the garment that the note is about */
  target: [number, number];
  y: number;
}

export function drawNotes(
  rows: FitRow[],
  targets: DrawnGarment['notes'],
  page: Page,
  unit: Unit,
): string {
  const notes: Note[] = rows
    .filter(row => row.k !== 'good')
    .flatMap(row => {
      const target = targets[row.part as keyof DrawnGarment['notes']];
      return target ? [{ row, target, y: target[1] }] : [];
    })
    .sort((a, b) => b.y - a.y);
  spreadNotes(notes);
  return notes.map(note => drawNote(note, page, unit)).join('');
}

/** Moves notes apart: first down, then up again from the bottom of the picture. They come sorted from high to low. */
function spreadNotes(notes: Note[]) {
  for (let index = 1; index < notes.length; index++) {
    const above = notes[index - 1].y;
    if (above - notes[index].y < NOTE_SPACING) {
      notes[index].y = above - NOTE_SPACING;
    }
  }
  for (let index = notes.length - 1; index >= 0; index--) {
    const lowest = LOWEST_NOTE + (notes.length - 1 - index) * NOTE_SPACING;
    if (notes[index].y < lowest) {
      notes[index].y = lowest;
    }
  }
}

function drawNote({ row, target, y }: Note, page: Page, unit: Unit): string {
  const isBad = row.k === 'tight' || row.k === 'loose';
  const colour = isBad ? '#c81e1e' : '#111';
  const [targetX, targetY] = target;
  const textX = page.notesX + 1.6;
  const pointer = `<path d="M${format(targetX)} ${page.toScreen(targetY)}L${format(page.notesX - 1.5)} ${page.toScreen(y)}h1.8" fill="none" stroke="${colour}" stroke-width=".5"/>`;
  const dot = `<circle cx="${format(targetX)}" cy="${page.toScreen(targetY)}" r="1.5" fill="${colour}" stroke="#fff" stroke-width=".5"/>`;
  const part = { x: textX, y: y + 0.5, text: row.part, size: 4.7, colour, weight: 600 };
  const difference = formatDifference(row.diff, unit);
  return (
    pointer +
    dot +
    drawText(part, page) +
    drawText({ x: textX, y: y - 4.7, text: difference, size: 4.7, colour }, page)
  );
}
