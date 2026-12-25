// The drawings of the chest of drawers on empty pages. The app shows the pictures that scripts/draw.ts makes of them.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { drawAll } from '../../../scripts/drawings/index.ts';

const pictures = join(import.meta.dirname, '../../../web/src/components/drawings');

test('every drawing has its picture', () => {
  const names = drawAll().map(({ name }) => `${name}.webp`);

  expect(readdirSync(pictures).sort()).toEqual(names.sort());
});
