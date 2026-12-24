import sharp from 'sharp';
import { expect, test } from 'vitest';
import { matchColour } from '../../../server/modules/pictures/cloth-colour.ts';
import { de2000 } from '../../../server/modules/pictures/fidelity/colour.ts';
import { plainCut } from '../../../server/modules/pictures/fidelity/plain-ground.ts';
import { alike } from '../../../server/modules/pictures/fidelity/words.ts';
import { compare } from '../../../server/modules/pictures/fidelity.ts';
import { reader } from '../../../server/modules/pictures/pictures.routes.ts';
import {
  drift,
  framePhoto,
  hemAt,
  photoProblems,
} from '../../../server/modules/pictures/try-on.ts';
import { figure, type Look, shirt } from '../../fakes/drawn.ts';

/** A home photo has shade, creases, grain and a slight tilt; the recreated picture is smooth and straight. */
const pair = async (real: Look, made: Look, pattern: any = 'plain') =>
  compare(
    await shirt({ noise: 9, shade: 0.12, turn: 5, creases: 0.3, ...real }),
    await shirt({ noise: 4, shade: 0.03, ...made }),
    { type: 'tee', pattern },
  );
const failed = (v: { checks: { name: string; ok: boolean }[] }) =>
  v.checks.filter(c => !c.ok).map(c => c.name);

test('colour distance matches the published CIEDE2000 examples', () => {
  expect(de2000([50, 2.6772, -79.7751], [50, 0, -82.7485], 1)).toBeCloseTo(2.0425, 3);
  expect(de2000([50, 2.5, 0], [73, 25, -18], 1)).toBeCloseTo(27.1492, 3);
  expect(de2000([2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 1)).toBeCloseTo(0.9082, 3);
});
test('the same garment passes, whatever the light, creases and tilt', async () => {
  for (const [a, b, p] of [
    [{}, {}],
    [{ fill: '#e9e7e0' }, { fill: '#efeee9' }],
    [{ fill: '#1b1b1e' }, { fill: '#1c1c20' }],
    [{ stripes: 14 }, { stripes: 14 }, 'stripe'],
    [{ pocket: true }, { pocket: true }],
    [{ buttons: 7 }, { buttons: 7 }],
    [{ turn: 14 }, {}],
    [{ fill: '#e4e2da' }, { fill: '#e4e2da', ground: '#c9c9c6' }],
  ] as [Look, Look, string?][]) {
    const v = await pair(a, b, p);
    expect(failed(v), JSON.stringify([a, b])).toEqual([]);
    expect(v.score).toBeGreaterThan(0.95);
  }
});
test('a wrong garment is caught, and the note says what differs', async () => {
  const cases: [Look, Look, string, RegExp, string?][] = [
    [{}, { fill: '#5a2f6e' }, 'Colour', /colour/],
    [{}, { fill: '#17181b' }, 'Colour', /darker/],
    [{}, { w: 0.82 }, 'Shape', /narrower/],
    [{}, { pocket: true }, 'Details', /does not have/],
    [{ pocket: true }, {}, 'Details', /missing/],
    [{ print: 'NORTH' }, {}, 'Details', /missing/],
    [{ stripes: 14 }, { stripes: 11 }, 'Stripes', /14 .*became 11/, 'stripe'],
    [{ stripes: 14 }, {}, 'Stripes', /gone/, 'stripe'],
    [
      { stripes: 22, vertical: true },
      { stripes: 18, vertical: true },
      'Stripes',
      /22 vertical/,
      'stripe',
    ],
    [{ buttons: 7 }, { buttons: 5 }, 'Buttons', /7 buttons became 5/],
    [{ noise: 28 }, { noise: 0 }, 'Cloth', /smoother/],
  ];
  for (const [a, b, name, note, p] of cases) {
    const v = await pair(a, b, p);
    expect(failed(v), JSON.stringify([a, b])).toContain(name);
    expect(v.checks.find(c => c.name === name)!.note).toMatch(note);
    expect(v.score).toBeLessThan(0.75);
  }
});
test('words are compared when something can read them', async () => {
  const real = await shirt({ print: 'NORTH' });
  const made = await shirt({ print: 'NORHT' });
  let n = 0;
  const v = await compare(real, made, {
    type: 'tee',
    read: async () => (n++ ? ['NORHT'] : ['NORTH']),
  });
  expect(v.checks.find(c => c.name === 'Text')).toMatchObject({ ok: false });
  expect(v.score).toBeLessThan(0.4);
  expect(alike('North', 'NORTH')).toBe(1);
});
test('a mild cast is brought back to the real colour, a different colour is not', async () => {
  const real = await shirt({ noise: 5 });
  const warm = await shirt({ fill: '#47587a' });
  const fixed = await matchColour(real, warm);
  expect(fixed).not.toBeNull();
  const v = await compare(real, fixed!.image, { type: 'tee' });
  const was = await compare(real, warm, { type: 'tee' });
  expect(failed(v)).toEqual([]);
  expect(v.score).toBeGreaterThanOrEqual(was.score);
  expect(await matchColour(real, await shirt({ fill: '#8a2030' }))).toBeNull();
});
test('the simple cut-out finds a garment on plain ground', async () => {
  const { data, info } = await sharp(
    await plainCut(await shirt({ ground: '#f0f0ee', shade: 0.05 })),
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect([info.width, info.height]).toEqual([1000, 1200]);
  expect(data[3]).toBe(0);
  expect(data[(600 * 1000 + 500) * 4 + 3]).toBe(255);
});
test('a body photo is checked for what can be measured', async () => {
  const good = await figure();
  expect(await photoProblems(good, 'front')).toEqual([]);
  expect(
    (
      await photoProblems(
        await sharp(good).modulate({ brightness: 0.15 }).jpeg().toBuffer(),
        'front',
      )
    ).join(),
  ).toMatch(/dark/);
  expect(
    (await photoProblems(await sharp(good).blur(14).jpeg().toBuffer(), 'front')).join(),
  ).toMatch(/sharp/);
  expect(
    (await photoProblems(await sharp(good).resize(300).jpeg().toBuffer(), 'front')).join(),
  ).toMatch(/small/);
  expect(
    (
      await photoProblems(
        await sharp(good).resize(1600, 900, { fit: 'cover' }).jpeg().toBuffer(),
        'front',
      )
    ).join(),
  ).toMatch(/upright/);
  expect(
    (
      await photoProblems(
        await sharp(good)
          .resize(450, 800)
          .extend({ top: 700, left: 200, right: 200, background: '#d9d6cf' })
          .jpeg()
          .toBuffer(),
        'front',
      )
    ).join(),
  ).toMatch(/far away/);
});
test('a try-on that keeps the person passes; another face, room or height is named', async () => {
  const me = await figure();
  const names = async (o: Parameters<typeof figure>[0]) =>
    failed({ checks: await drift(me, await figure(o)) });
  expect(await names({ top: '#7a2230', legs: '#c9b48a' })).toEqual([]);
  expect(await names({ top: '#7a2230', face: 'b' })).toContain('Face');
  expect(await names({ top: '#7a2230', skin: '#e3bfa4' })).toEqual(['Face']);
  expect(await names({ top: '#7a2230', wall: '#7f9db5' })).toContain('Background');
  const short = await sharp(await sharp(me).resize(900, 1400, { fit: 'fill' }).toBuffer())
    .extend({ top: 200, background: '#d9d6cf' })
    .jpeg()
    .toBuffer();
  expect(failed({ checks: await drift(me, short) })).toContain('Body');
});
test('photos are trimmed at the sides only, and hems are put into words', async () => {
  const f = await framePhoto(await figure());
  const m = await sharp(f.image).metadata();
  expect(f.ratio).toBeCloseTo(9 / 16);
  expect(m.height).toBe(1600);
  expect(m.width! / m.height!).toBeCloseTo(9 / 16, 2);
  const i = (type: any, length: number) => ({ type, fit: { length } }) as any;
  expect(hemAt(i('coat', 105), { height: 180 })).toMatch(/knee|thigh/);
  expect(hemAt(i('tee', 70), { height: 180 })).toMatch(/hips|thigh/);
  expect(hemAt(i('tee', 48), { height: 180 })).toMatch(/hips|waist/);
  expect(hemAt(i('tee', 70), {})).toBeNull();
});
test('print is read from the picture itself, and plain or striped cloth is not taken for words', async ctx => {
  const read = await reader();
  if (!read) {
    return ctx.skip();
  }
  const real = await shirt({ print: 'NORTH', creases: 0.3, noise: 8, shade: 0.1 });
  const text = async (print: string) =>
    (await compare(real, await shirt({ print, noise: 4 }), { type: 'tee', read })).checks.find(
      c => c.name === 'Text',
    );
  expect(await text('NORTH')).toMatchObject({ ok: true });
  expect(await text('NORHT')).toMatchObject({ ok: false, note: expect.stringMatching(/NORTH/) });
  for (const o of [
    { noise: 12, creases: 0.35 },
    { stripes: 14, noise: 8 },
    { pocket: true, noise: 9 },
  ]) {
    expect(await read(await shirt(o), true)).toEqual([]);
  }
}, 40000);
