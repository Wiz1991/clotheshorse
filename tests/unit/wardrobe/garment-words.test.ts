// What the words of shops, labels and receipts say about a garment.
import { describe, expect, it } from 'vitest';
import {
  careIn,
  colourIn,
  describe as describeGarment,
  fibresIn,
  hexOf,
  moneyIn,
  notClothes,
  sizeIn,
  typeOf,
} from '../../../server/modules/wardrobe/garment-words.ts';

describe('the name of a garment', () => {
  it.each([
    ['Slim-fit Oxford shirt', 'shirt'],
    ['Shirt dress with belt', 'dress'],
    ['Boot cut jeans', 'jeans'],
    ['T-shirt with bag print', 'tee'],
    ['Merino crew neck jumper', 'knit'],
    ['Ribbed roll neck jumper', 'roll'],
    ['Belt bag', 'bag'],
    ['Suit jacket', 'blazer'],
    ['Tailored suit trousers', 'trousers'],
    ['Samba OG shoes', 'sneaker'],
    ['Strickjacke mit Knöpfen', 'cardigan'],
    ['Leinenhemd', 'shirt'],
    ['Wollmantel', 'coat'],
    ['Veste en jean', 'jacket'],
    ['Pull en laine mérinos', 'knit'],
    ['Pantalon droit', 'trousers'],
    ['Camiseta básica', 'tee'],
    ['Ultra Light Down Gilet', 'gilet'],
    ['Padded jacket', 'jacket'],
    ['Shacket', 'overshirt'],
    ['Fig jumper', 'knit'],
  ])('"%s" says that it is: %s', (name, type) => {
    expect(typeOf(name)).toBe(type);
  });

  it.each([
    ['KOSZULKA Z NADRUKIEM', 'tee'],
    ['Czarna sukienka midi', 'dress'],
    ['Sweter z golfem', 'roll'],
    ['Golf z wełny', 'roll'],
    ['Golf polo', 'polo'],
    ['Żakiet z lnu', 'blazer'],
    ['Kurtka koszulowa w kratę', 'overshirt'],
    ['Kurtka jeansowa', 'jacket'],
    ['Spodnie jeansowe z paskiem', 'jeans'],
    ['Spodnie z lampasami', 'trousers'],
    ['Szerokie spodnie dresowe', 'sweats'],
    ['Skórzane buty sportowe', 'sneaker'],
    ['Buty na obcasie', 'heel'],
    ['Czapka z daszkiem', 'cap'],
    ['Czapka z dzianiny', 'beanie'],
    ['T-shirt z motywem jeansów', 'tee'],
    ['plaszcz-z-welny', 'coat'],
  ])('"%s" says in Polish that it is: %s', (name, type) => {
    expect(typeOf(name)).toBe(type);
  });

  it('says nothing for something else', () => {
    expect(typeOf('Gift card')).toBeNull();
    expect(typeOf('Kubek w paski')).toBeNull();
  });
});

describe('things that are not clothes', () => {
  it.each([
    'Gift card',
    'Paper bag',
    'Eau de parfum 50ml',
    'Standard delivery',
    'Scented candle',
    'Beach towel',
    'Poszewka na poduszkę',
    'Woda perfumowana 50 ml',
    'Skarpetki w paski',
  ])('include: %s', name => {
    expect(notClothes(name)).toBe(true);
  });

  it.each([
    'T-shirt with cat print',
    'Printed T-shirt with dog',
    'Leather belt',
    'Watch cap beanie',
    'Koszula z poduszkami na ramionach',
    'Spodnie z lampasami',
  ])('do not include: %s', name => {
    expect(notClothes(name)).toBe(false);
  });
});

describe('colours', () => {
  it('are found in a name, but not where a word only looks like one', () => {
    expect(colourIn('Slim jeans in dark blue')).toBe('Dark blue');
    expect(colourIn('Trench coat')).toBeNull();
    expect(colourIn('Jasnoszara bluza z kapturem')).toBe('Jasnoszara');
    expect(colourIn('Spodnie w różne wzory')).toBeNull();
  });

  it.each([
    ['09 Black', '#1c1d21'],
    ['Bleu marine', '#26304f'],
    ['CZARNY', '#1c1d21'],
    ['Granatowa', '#26304f'],
    ['Ciemnozielony', '#2f4a3b'],
    ['Złamana biel', '#f3f2ee'],
    ['Zebra', null],
  ])('"%s" has the swatch %s', (name, hex) => {
    expect(hexOf(name)).toBe(hex);
  });

  it('give a garment its swatch, and its name gives the type and the pattern', () => {
    expect(describeGarment('Breton stripe tee', 'Ecru and navy')).toMatchObject({
      type: 'tee',
      pattern: 'stripe',
      hex: '#f3f2ee',
    });
    expect(describeGarment('SPÓDNICA ZE SZTRUKSU W KRATĘ', 'Brązowy')).toMatchObject({
      type: 'skirt',
      pattern: 'check',
      texture: 'cord',
      hex: '#5a3f2d',
    });
  });
});

describe('fibres', () => {
  it('are those of the outer fabric', () => {
    expect(fibresIn('Outer shell: 80% wool, 20% polyamide. Lining: 100% polyester')).toEqual([
      { fibre: 'wool', pct: 80 },
      { fibre: 'polyamide', pct: 20 },
    ]);
  });

  it('are read in other languages, with the percentage before or after', () => {
    expect(fibresIn('95% coton biologique, 5% élasthanne')).toEqual([
      { fibre: 'organic cotton', pct: 95 },
      { fibre: 'elastane', pct: 5 },
    ]);
    expect(fibresIn('Baumwolle 100 %')).toEqual([{ fibre: 'cotton', pct: 100 }]);
  });

  it('are read in Polish, in any case and with or without Polish letters', () => {
    expect(fibresIn('80% bawełny organicznej, 15% wełny z merynosów, 5% elastanu')).toEqual([
      { fibre: 'organic cotton', pct: 80 },
      { fibre: 'merino wool', pct: 15 },
      { fibre: 'elastane', pct: 5 },
    ]);
    expect(fibresIn('50% WISKOZA, 26% POLIESTER, 24% POLIAMID').map(({ fibre }) => fibre)).toEqual([
      'viscose',
      'polyester',
      'polyamide',
    ]);
    expect(fibresIn('Skład: len 55%, bawelna 45%').map(({ fibre }) => fibre)).toEqual([
      'linen',
      'cotton',
    ]);
    expect(
      fibresIn('Podszewka: 100% poliester. Materiał zewnętrzny: 70% wełna, 30% kaszmir'),
    ).toEqual([
      { fibre: 'wool', pct: 70 },
      { fibre: 'cashmere', pct: 30 },
    ]);
  });

  it('are not used when they do not add up', () => {
    expect(fibresIn('30% off cotton')).toEqual([]);
  });
});

describe('care, money and sizes', () => {
  it('reads washing instructions', () => {
    expect(careIn('Machine wash at 30°C. Do not tumble dry. Iron at 110°C')).toEqual({
      wash: 'machine',
      temp: 30,
      tumble: false,
      iron: 1,
      bleach: false,
    });
    expect(careIn('Dry clean only')?.wash).toBe('dryclean');
  });

  it.each([
    [
      'Prać w pralce z max. temp.30° C - proces łagodny. Nie bielić. Nie suszyć w suszarce bębnowej. Prasować w max. temp. 110° C - bez pary. Nie czyścić chemicznie',
      { wash: 'machine', temp: 30, mild: true, tumble: false, iron: 1, bleach: false },
    ],
    [
      'PRAĆ W PRALCE Z MAX. TEMP.30° C - PROCES BARDZO ŁAGODNY. NIE PRASOWAĆ',
      { wash: 'wool', temp: 30, tumble: false, iron: 0 },
    ],
    [
      'Delikatne czyszczenie chemiczne w tetrachloroetylenie. Nie prać. Nie prasować',
      { wash: 'dryclean', tumble: false, iron: 0 },
    ],
    ['Pranie ręczne w temperaturze maks. 30°C', { wash: 'hand', temp: 30 }],
    ['Nie prać w pralce', { wash: 'hand' }],
    ['Nie prać w pralce w temperaturze powyżej 40°C', { wash: 'machine', temp: 40 }],
    ['Prać w 40 stopniach. Można suszyć w suszarce', { wash: 'machine', temp: 40, tumble: true }],
  ])('reads Polish instructions: %s', (text, care) => {
    expect(careIn(text)).toMatchObject(care);
  });

  it('does not take an ordinary Polish word for washing', () => {
    expect(careIn('Pracownia w Łodzi, praca i prasa')).toBeUndefined();
  });

  it('reads amounts with their currency, however they are written', () => {
    const amounts = moneyIn('Total 1.299,00 € or £29.99');

    expect(amounts.map(({ price, currency }) => [price, currency])).toEqual([
      [1299, 'EUR'],
      [29.99, 'GBP'],
    ]);
  });

  it.each([
    ['Größe 38', '38'],
    ['Size W32 L34', '32/34'],
    ['Taille : M', 'M'],
  ])('reads "%s" as size %s', (text, size) => {
    expect(sizeIn(text)).toBe(size);
  });
});
