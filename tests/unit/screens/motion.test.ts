import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { describeSpring, SPRINGS, solveSpring } from '../../../web/src/lib/motion/spring.ts';

const theme = readFileSync(new URL('../../../web/src/theme.css', import.meta.url), 'utf8');

test('theme.css has the same springs as the code', () => {
  for (const [name, spring] of Object.entries(SPRINGS)) {
    const { easing, duration } = describeSpring(spring);

    expect(theme, name).toContain(`--${name}: ${easing}; --${name}-time: ${duration}ms;`);
  }
});

test('a spring without bounce never passes its place', () => {
  const positionAt = solveSpring({ seconds: 0.4, bounce: 0 });

  const positions = Array.from({ length: 200 }, (_, index) => positionAt(index / 100));

  expect(positions[0]).toBe(0);
  expect(Math.max(...positions)).toBeLessThanOrEqual(1);
  expect(positions.at(-1)).toBeCloseTo(1);
});

test('a spring that is pushed gets there sooner', () => {
  const still = solveSpring(SPRINGS.sheet);
  const pushed = solveSpring(SPRINGS.sheet, 8);

  expect(pushed(0.05)).toBeGreaterThan(still(0.05));
  expect(describeSpring(SPRINGS.sheet, 8).duration).toBeLessThan(1500);
});
