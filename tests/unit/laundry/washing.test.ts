// What washes together, and on which programme.
import { describe, expect, it } from 'vitest';
import type { Item, Machine, Programme } from '../../../shared/types.ts';
import { actionOf, safeFor, washes } from '../../../shared/washing.ts';
import { MACHINE } from '../../fakes/machine.ts';
import {
  inBasket,
  machineWithout,
  madeOf,
  namedSettings,
  settingOf,
  several,
  WHITE,
} from '../../fixtures/laundry.ts';
import { aCareLabel } from '../../fixtures/wardrobe.ts';

/** A tub without a bar under it: a normal programme is allowed. */
const NORMAL_40 = aCareLabel({ temp: 40, mild: false });
const NORMAL_30 = aCareLabel({ temp: 30, mild: false });
const GENTLE_30 = aCareLabel({ temp: 30, mild: true });

describe('which programme', () => {
  it('cottons go by shade, each on what the machine has for it', () => {
    const darks = ['#1b1f2a', '#22252b', '#30343c'].map(hex => inBasket({ hex, care: NORMAL_40 }));
    const lights = [WHITE, '#f4f2ec'].map(hex =>
      inBasket({ hex, care: aCareLabel({ temp: 60, mild: false }) }),
    );

    const sorted = washes([...darks, ...lights], MACHINE);

    expect(namedSettings(sorted)).toEqual([
      'Darks: Dark Wash, 30°, 1200 rpm',
      'Lights: Cottons, 40°, 1200 rpm',
    ]);
  });

  describe('wool', () => {
    const jumper = inBasket({
      type: 'knit',
      hex: '#44474d',
      comp: madeOf('merino wool'),
      care: aCareLabel({ wash: 'wool', temp: 30 }),
    });

    it('goes on the programme that is made for it, and dries flat', () => {
      const [wash] = washes([jumper], MACHINE);

      expect(settingOf(wash)).toBe('Wool, 30°, 800 rpm');
      expect(wash.detergent).toBe('Wool and silk detergent');
      expect(wash.tips.map(tip => tip.text)).toEqual(['Inside out', 'No softener']);
      expect(wash.flat).toHaveLength(1);
    });

    it('is washed by hand when the machine has none', () => {
      const [wash] = washes([jumper], machineWithout('Wool'));

      expect(wash.set).toBeUndefined();
      expect(wash.none).toBe('No wool programme on this machine');
      expect(settingOf(wash)).toBe('By hand, up to 30°');
    });
  });

  describe('silk and viscose', () => {
    const silkShirt = inBasket({
      type: 'shirt',
      hex: '#24304d',
      comp: madeOf('silk'),
      care: GENTLE_30,
    });

    it('go on a gentle one in a mesh bag, and never with jeans', () => {
      const dress = inBasket({
        type: 'dress',
        hex: '#33211f',
        comp: madeOf('viscose'),
        care: aCareLabel({ temp: 30 }),
      });
      const jeans = inBasket({ type: 'jeans', hex: '#27344f', care: aCareLabel() });

      const sorted = washes([silkShirt, dress, jeans], MACHINE);

      expect(namedSettings(sorted)).toEqual([
        'Delicates: Delicates, 30°, 600 rpm',
        'Darks: Dark Wash, 30°, 1200 rpm',
      ]);
      expect(sorted[0].tips.find(tip => tip.text === 'Mesh bag')!.ids).toHaveLength(2);
    });

    it('may go on a mild one that names silk', () => {
      const delicates = MACHINE.programmes.find(programme => programme.name === 'Delicates')!;
      const machine: Machine = {
        ...MACHINE,
        programmes: [{ ...delicates, name: 'Delicate/Silk', action: 'mild' }],
      };

      const [wash] = washes([silkShirt], machine);

      expect(settingOf(wash)).toBe('Delicate/Silk, 30°, 600 rpm');
    });

    it('stay out of a machine without one', () => {
      const [wash] = washes([silkShirt], machineWithout('Delicates'));

      expect(wash.none).toBe('No silk programme on this machine');
    });
  });

  describe('a label that says to wash by hand', () => {
    const byHand = (type: Item['type'], fibre: string) =>
      inBasket({
        type,
        hex: '#666666',
        comp: madeOf(fibre),
        care: aCareLabel({ wash: 'hand', temp: 30 }),
      });

    it('keeps wool out of the drum, and names the programme that may do as well', () => {
      const [wash] = washes([byHand('knit', 'wool')], MACHINE);

      expect(wash.k).toBe('hand');
      expect(wash.set).toBeUndefined();
      expect(settingOf(wash)).toBe('By hand, up to 30°');
      expect(wash.also!.programme.name).toBe('Wool');
    });

    it('names no programme for viscose', () => {
      const [wash] = washes([byHand('dress', 'viscose')], MACHINE);

      expect(wash.also).toBeUndefined();
    });
  });

  it('one bar under the tub rules out a normal programme', () => {
    const shirt = inBasket({ type: 'shirt', hex: WHITE, care: aCareLabel({ mild: true }) });

    const allowed = safeFor(MACHINE, [shirt]).map(setting => setting.programme.name);
    const [wash] = washes([shirt], MACHINE);

    expect(allowed).not.toContain('Cottons');
    expect(settingOf(wash)).toBe('Easy Care, 40°, 800 rpm');
  });

  it('one that starts too hot is not used', () => {
    const onlyEco: Machine = {
      ...MACHINE,
      programmes: MACHINE.programmes.filter(programme => programme.name === 'Eco 40-60'),
    };

    const [tooHot] = washes([inBasket({ hex: WHITE, care: NORMAL_30 })], onlyEco);
    const [fine] = washes([inBasket({ hex: WHITE, care: NORMAL_40 })], onlyEco);

    expect(tooHot.none).toBe('No programme this gentle at 30° or cooler');
    expect(settingOf(fine)).toBe('Eco 40-60, 40°, 1200 rpm');
  });

  it('without a label and a fabric it is the careful way, and says so', () => {
    const unknown = inBasket({ hex: '#111111', comp: madeOf(null) });

    const [wash] = washes([unknown], MACHINE);

    expect(actionOf(unknown)).toBe('mild');
    expect(wash.blind).toEqual([unknown]);
    expect(wash.temp).toBe(30);
    expect(wash.set!.programme.action).not.toBe('normal');
  });

  it('without a machine it keeps to what the labels say', () => {
    const sorted = washes([
      inBasket({ hex: '#111111', care: NORMAL_40 }),
      inBasket({ type: 'knit', hex: '#eeeeee', comp: madeOf('wool') }),
      inBasket({ type: 'blazer', hex: '#222222', comp: madeOf('wool') }),
    ]);

    expect(namedSettings(sorted)).toEqual([
      'Darks: Cotton cycle, 30°, up to 1200 rpm',
      'Wool: Wool cycle, 30°, up to 800 rpm',
      'Dry cleaner: Drop off, allow 4 days',
    ]);
  });

  it('a figure that still has to be checked is passed on', () => {
    const jumper = inBasket({ type: 'knit', hex: '#333333', comp: madeOf('wool') });
    const unsure: Machine = {
      ...MACHINE,
      programmes: MACHINE.programmes.map(programme =>
        programme.name === 'Wool' ? { ...programme, unsure: ['spin'] } : programme,
      ),
    };

    expect(washes([jumper], unsure)[0].check).toBe(true);
    expect(washes([jumper], MACHINE)[0].check).toBe(false);
  });
});

describe('a special programme', () => {
  const [cottons, , easyCare] = MACHINE.programmes;
  /** A machine with cottons, and this one made from Easy Care. */
  const machineWith = (special: Pick<Programme, 'name' | 'special' | 'fabrics'>): Machine => ({
    ...MACHINE,
    programmes: [{ ...easyCare, ...special }, cottons],
  });
  const whiteTee = inBasket({ hex: WHITE, care: NORMAL_40 });
  const whiteShirt = inBasket({ type: 'shirt', hex: WHITE, care: NORMAL_40 });

  it.each<[string, Item[], Pick<Programme, 'name' | 'special' | 'fabrics'>]>([
    [
      'white things on one for darks',
      [whiteTee],
      { name: 'Darks', special: 'dark', fabrics: ['dark', 'cotton'] },
    ],
    [
      'a tee on one for shirts',
      [whiteTee, whiteShirt],
      { name: 'Shirts', special: 'shirts', fabrics: ['shirts', 'cotton'] },
    ],
    [
      'a tee on one for towels',
      [whiteTee],
      { name: 'Towels', special: 'towels', fabrics: ['towels', 'cotton'] },
    ],
  ])('takes nothing else: not %s', (_, items, special) => {
    const [wash] = washes(items, machineWith(special));

    expect(settingOf(wash)).toMatch(/^Cottons/);
  });

  it('takes what it is made for', () => {
    const machine = machineWith({
      name: 'Shirts',
      special: 'shirts',
      fabrics: ['shirts', 'cotton'],
    });

    const [wash] = washes([whiteShirt], machine);

    expect(settingOf(wash)).toMatch(/^Shirts/);
  });

  it('for sportswear takes rainwear only when its label allows the machine', () => {
    const machine = machineWith({ name: 'Sport', special: 'sport', fabrics: ['sport'] });
    const raincoat = inBasket({ type: 'shell', hex: '#223344', comp: madeOf('polyester') });

    const [withoutLabel] = washes([raincoat], machine);
    const [withLabel] = washes([{ ...raincoat, care: GENTLE_30 }], machine);

    expect(withoutLabel.none).toBe('No programme for rainwear on this machine');
    expect(settingOf(withLabel)).toBe('Sport, 30°, 800 rpm');
  });
});

describe('what goes together', () => {
  describe('cottons and one gentle thing', () => {
    const cottons = (count: number) => several(count, () => inBasket({ care: NORMAL_40 }));
    const sportsTee = inBasket({ comp: madeOf('polyester'), care: GENTLE_30, sport: true });
    const machine = machineWithout('Dark Wash');

    it('share one gentle wash when they are few', () => {
      const sorted = washes([...cottons(3), sportsTee], machine);

      expect(namedSettings(sorted)).toEqual(['Darks: Easy Care, 30°, 800 rpm']);
    });

    it('get their own when they are many', () => {
      const sorted = washes([...cottons(25), sportsTee], machine);

      expect(namedSettings(sorted)).toEqual([
        'Darks: Cottons, 30°, 1200 rpm',
        'Gentle darks: Easy Care, 30°, 800 rpm',
      ]);
    });
  });

  it('paler colours stay away from new jeans, but not from other darks', () => {
    const newJeans = inBasket({ type: 'jeans', hex: '#27344f', total: 1 });
    const greyTee = inBasket({ hex: '#adadad' });
    const darkTee = inBasket({ hex: '#333333' });

    const withJeans = washes([newJeans, greyTee], MACHINE);
    const withTee = washes([greyTee, darkTee], MACHINE);

    expect(withJeans).toHaveLength(2);
    expect(withJeans.flatMap(wash => wash.dye)).toEqual([]);
    expect(withTee).toHaveLength(1);
  });

  it('dark and light wool are kept apart, each with its name', () => {
    const jumpers = ['#222222', '#f2efe6'].map(hex =>
      inBasket({ type: 'knit', hex, comp: madeOf('wool') }),
    );

    const sorted = washes(jumpers, MACHINE);

    expect(sorted.map(wash => wash.name)).toEqual(['Dark wool', 'Light wool']);
  });

  it('a heavy load is split, the first pieces first', () => {
    const jeans = several(12, () => inBasket({ type: 'jeans', hex: '#27344f', care: NORMAL_40 }));

    const sorted = washes(jeans, MACHINE);

    expect(sorted.length).toBeGreaterThan(1);
    expect(sorted[0].name).toBe('Jeans 1');
    expect(sorted[0].items[0]).toBe(jeans[0]);
    expect(new Set(sorted.map(wash => wash.id)).size).toBe(sorted.length);
  });
});
