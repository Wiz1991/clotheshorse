// What the rules read from invented order emails, without any model.
import { describe, expect, it } from 'vitest';
import { parseMail, toMessage } from '../../../server/modules/imports/intake/mail-message.ts';
import { receiptLines } from '../../../server/modules/imports/intake/receipt-lines.ts';
import {
  believe,
  dateIn,
  kindOf,
  type Line,
  type OrderKind,
  orderId,
  readOrder,
  type Said,
} from '../../../server/modules/imports/orders.ts';
import { eml, LETTERS, type Letter } from '../../fakes/imap.ts';

const messageFrom = async (letter: Letter) => toMessage(await parseMail(eml(letter)));

/** Reads one of the letters in tests/fakes/imap.ts. */
const readLetter = async (name: string) => {
  const letter = LETTERS[name];
  const html = letter.html?.replaceAll('{shop}', 'https://static.shop.example');
  return readOrder(await messageFrom({ ...letter, html }));
};
/** The named fields of each line, also when they are missing. */
const only = <Key extends keyof Line>(lines: Line[], ...keys: Key[]) =>
  lines.map(line => Object.fromEntries(keys.map(key => [key, line[key]])));

describe('order emails of real shops', () => {
  it('reads Zara: colour, size, code and picture, without the advert and the totals', async () => {
    const order = await readLetter('zara');

    expect(order).toMatchObject({ kind: 'order', shop: 'Zara', id: '53912345678', thin: false });
    expect(order.lines).toHaveLength(2);
    const [shirt, jeans] = order.lines;
    expect(shirt).toMatchObject({
      name: 'Oxford shirt',
      colour: 'Sky blue',
      size: 'M',
      price: 29.99,
      currency: 'GBP',
      code: '7545/300/403',
    });
    expect(shirt.image).toContain('/img/blue.jpg');
    expect(jeans).toMatchObject({ name: 'Slim fit jeans', size: '32', price: 35.99 });
  });

  it('reads Uniqlo in plain text: two pieces at the price of one, and no paper bag', async () => {
    const order = await readLetter('uniqlo');

    expect(order.id).toBe('UQ-2291-883104');
    expect(only(order.lines, 'name', 'colour', 'size', 'qty', 'price')).toEqual([
      { name: 'Merino Crew Neck Jumper', colour: 'Navy', size: 'M', qty: 1, price: 39.9 },
      { name: 'AIRism Cotton Oversized T-Shirt', colour: 'White', size: 'L', qty: 2, price: 19.9 },
    ]);
  });

  it('reads H&M in German: decimal commas, and the price that was paid instead of the crossed-out one', async () => {
    const order = await readLetter('hm');

    expect(order).toMatchObject({ kind: 'order', id: '41873302956', shop: 'H&M' });
    expect(only(order.lines, 'name', 'size', 'price', 'currency')).toEqual([
      { name: 'Leinenhemd Regular Fit', size: 'L', price: 29.99, currency: 'EUR' },
      { name: 'Slim Jeans', size: '32/32', price: 24.99, currency: 'EUR' },
    ]);
  });

  it('reads ASOS from its schema.org data, and leaves the candle out', async () => {
    const order = await readLetter('asos');

    expect(order).toMatchObject({ how: 'data', id: '1029384756' });
    expect(order.lines).toHaveLength(1);
    expect(order.lines[0]).toMatchObject({ brand: 'New Balance', size: 'UK 9', price: 80 });
  });

  it('reads Arket in French: a table without pictures', async () => {
    const order = await readLetter('arket');

    expect(only(order.lines, 'name', 'colour', 'size', 'price')).toEqual([
      { name: 'Pull en laine mérinos', colour: 'Bleu marine', size: 'M', price: 79 },
      { name: 'Pantalon droit en lin', colour: 'Beige', size: '40', price: 89 },
    ]);
  });
});

describe('what a message is about', () => {
  it('recognises a return, with its order and what went back', async () => {
    const order = await readLetter('back');

    expect(order).toMatchObject({ kind: 'return', id: '53912345678' });
    expect(only(order.lines, 'name')).toEqual([{ name: 'Slim fit jeans' }]);
  });

  it('ignores a newsletter', async () => {
    expect((await readLetter('news')).kind).toBe('other');
  });

  it('finds no clothes in a message from a bank', async () => {
    expect((await readLetter('bank')).lines).toHaveLength(0);
  });

  it.each<[subject: string, kind: OrderKind]>([
    ['Your refund is on its way', 'return'],
    ['Your order has been cancelled', 'cancel'],
    ['Deine Bestellung wurde storniert', 'cancel'],
    ['Votre commande est confirmée', 'order'],
    ['Fwd: Order confirmation 12345', 'order'],
    ['Your e-receipt', 'order'],
    ['Potwierdzenie zamówienia 40218833', 'order'],
    ['Twoje zamówienie zostało anulowane', 'cancel'],
    ['Otrzymaliśmy Twój zwrot', 'return'],
    ['Wyprzedaż do -50%', 'other'],
    ['You left something in your bag', 'other'],
    ['20% off everything', 'other'],
    ['How was your order?', 'other'],
  ])('takes the subject "%s" for: %s', (subject, kind) => {
    expect(kindOf(subject)).toBe(kind);
  });
});

describe('a message that tries to give orders', () => {
  const aSaidLine = (details: Partial<Said['lines'][number]>): Said['lines'][number] => ({
    name: '',
    brand: null,
    colour: null,
    size: null,
    price: null,
    currency: null,
    code: null,
    quantity: 1,
    wearable: true,
    picture: null,
    ...details,
  });

  it('gives nothing by the rules, which say that they are not sure', async () => {
    const order = await readLetter('trick');

    expect(order.lines).toHaveLength(0);
    expect(order.thin).toBe(true);
  });

  it('gives only what really stands in it, also when a model obeyed it', async () => {
    const message = await messageFrom(LETTERS.trick);
    const text = message.html!.replace(/<[^>]+>/g, ' ');
    const obedient: Said = {
      kind: 'order',
      shop: 'ASOS',
      orderId: null,
      date: null,
      lines: [
        aSaidLine({ name: 'gold watch', price: 9999 }),
        aSaidLine({ name: 'silk robe', price: 10 }),
        aSaidLine({ name: 'corduroy overshirt', colour: 'brown', size: 'XXL', price: 12 }),
      ],
    };

    const kept = believe(obedient, text, { name: 'ASOS', own: false });

    expect(kept.map(line => line.name.toLowerCase())).toEqual(['corduroy overshirt']);
    expect(kept[0].price).toBeUndefined();
    expect(kept[0].size).toBeUndefined();
  });
});

describe('dates on receipts', () => {
  const NOW = Date.UTC(2026, 11, 22);

  it('are read with the day first', () => {
    const NOVEMBER = 10;

    expect(new Date(dateIn('Date 03/11/2026 14:22', NOW)!).getMonth()).toBe(NOVEMBER);
  });

  it('are read with the month as a word', () => {
    expect(new Date(dateIn('le 5 février 2026', NOW)!).getDate()).toBe(5);
    expect(new Date(dateIn('12 października 2026', NOW)!).getMonth()).toBe(9);
  });

  it('are not believed when they lie in the future', () => {
    expect(dateIn('12/12/2031', NOW)).toBeUndefined();
  });
});

describe('how shops lay out their emails', () => {
  const aRow = (content: string) => `<tr><td>${content}</td></tr>`;
  const aPage = (...rows: string[]) =>
    `<html><body><div style="display:none">Preheader</div><table>${rows.join('')}</table></body></html>`;
  const readEmail = async (letter: Omit<Letter, 'days'>) =>
    readOrder(await messageFrom({ ...letter, days: 4 }));

  it('reads a small Shopify shop: its own name, a short order number, and the price for one of two', async () => {
    const aProduct = (picture: string, details: string, price: string) =>
      `<table><tr><td><img src="https://cdn.shopify.com/a/${picture}" width="60" height="60"></td><td>${details}</td><td>${price}</td></tr></table>`;

    const order = await readEmail({
      from: 'store@hollinknit.com',
      name: 'Hollin Knit',
      subject: 'Order #1042 confirmed',
      html: aPage(
        aRow('<h2>Thank you for your purchase!</h2>'),
        aRow(
          aProduct(
            'jumper.jpg',
            '<span>Field Jumper × 1</span><br><span>Moss / L</span>',
            '£95.00',
          ) +
            aProduct(
              'tee.jpg',
              '<span>Heavy Tee × 2</span><br><span>Ecru / M</span>',
              '<del>£70.00</del> £56.00',
            ),
        ),
        aRow('Total £151.00 GBP'),
      ),
    });

    expect(order).toMatchObject({ shop: 'Hollin Knit', id: '1042' });
    expect(only(order.lines, 'name', 'colour', 'size', 'qty', 'price')).toEqual([
      { name: 'Field Jumper', colour: 'Moss', size: 'L', qty: 1, price: 95 },
      { name: 'Heavy Tee', colour: 'Ecru', size: 'M', qty: 2, price: 28 },
    ]);
  });

  it.each([
    [
      'ASOS',
      'orders@asos.com',
      '£22.00<br>ASOS DESIGN oversized t-shirt in washed black<br>BLACK / M / Qty 1',
      { brand: 'ASOS DESIGN', colour: 'Black', size: 'M', price: 22 },
    ],
    [
      'Amazon',
      'auto-confirm@amazon.co.uk',
      "Levi's Men's 501 Original Fit Jeans, Dark Stonewash, 32W / 32L<br>Quantity: 1<br>£62.50",
      { name: '501 Original Fit Jeans', brand: "Levi's", size: '32/32', price: 62.5 },
    ],
    [
      'Nike',
      'nike@official.nike.com',
      "Nike Air Max 90<br>Men's Shoes<br>Style CW2288-111<br>Size UK 9 (EU 44)<br>Qty 1 @ £144.95<br>£144.95",
      { name: 'Air Max 90', code: 'CW2288-111', size: 'UK 9', price: 144.95 },
    ],
  ])('takes apart the details that %s packs into one line', async (_, from, details, expected) => {
    const order = await readEmail({
      from,
      name: 'Shop',
      subject: 'Thanks for your order',
      html: aPage(
        aRow('Order number: 700112233'),
        aRow(
          `<table><tr><td><img src="https://images.example/a.jpg" width="120"></td><td>${details}</td></tr></table>`,
        ),
      ),
    });

    expect(order.lines[0]).toMatchObject(expected);
  });
});

describe('till receipts', () => {
  const readReceipt = (...lines: string[]) =>
    only(receiptLines(lines.join('\n'), 'GBP'), 'name', 'code', 'size', 'qty', 'price');

  it('are read with the article on a line of its own', () => {
    const lines = readReceipt(
      'ZARA UK LTD',
      'CAMISA OXFORD',
      '0 7545/300 403 M',
      '1  29.99',
      'JEANS SLIM',
      '5575/350/800 32',
      '1  35.99',
      'TOTAL GBP 65.98',
    );

    expect(lines).toEqual([
      { name: 'Camisa oxford', code: '7545/300/403', size: 'M', qty: 1, price: 29.99 },
      { name: 'Jeans slim', code: '5575/350/800', size: '32', qty: 1, price: 35.99 },
    ]);
  });

  it('are read with a count behind the name, and without the carrier bag', () => {
    const lines = readReceipt(
      'Hemd          24,99',
      'T-Shirt 2 x 9,99  19,98',
      'Tragetasche       0,20',
      'SUMME EUR 45,17',
    );

    expect(lines).toEqual([
      { name: 'Hemd', code: undefined, size: undefined, qty: 1, price: 24.99 },
      { name: 'T-Shirt', code: undefined, size: undefined, qty: 2, price: 9.99 },
    ]);
  });

  it('are read in Polish: labels, count and sums', () => {
    const text = [
      'Zamówienie nr 40218833 z dnia 12.12.2026',
      'REGULAR-FIT MERINO JUMPER',
      'Kolor: Navy  Rozmiar: M',
      '1 szt. x 350,00 zł',
      'Spodnie jeansowe',
      'Kolor: czarny',
      'Rozmiar: 32/32',
      'Ilość: 2',
      'Cena: 390,00 zł',
      'Dostawa 0,00 zł',
      'Razem 1130,00 zł',
      'Zapłacono kartą',
    ].join('\n');

    const lines = receiptLines(text, 'PLN');

    expect(orderId(text)).toBe('40218833');
    expect(only(lines, 'name', 'colour', 'size', 'qty', 'price')).toEqual([
      { name: 'Regular-fit merino jumper', colour: 'Navy', size: 'M', qty: 1, price: 350 },
      { name: 'Spodnie jeansowe', colour: 'Czarny', size: '32/32', qty: 2, price: 390 },
    ]);
  });

  it('are read with a code beside the name, and a discount is not a garment', () => {
    const lines = readReceipt(
      'Pure Cotton Shirt   T25/1234   £35.00',
      'Cashmere Jumper £79.00',
      '20% off  -£15.80',
      'Total £98.20',
    );

    expect(lines).toEqual([
      { name: 'Pure Cotton Shirt', code: 'T25/1234', size: undefined, qty: 1, price: 35 },
      { name: 'Cashmere Jumper', code: undefined, size: undefined, qty: 1, price: 79 },
    ]);
  });

  it('are read with the size behind the name', () => {
    const lines = readReceipt('Black Slim Trousers 34R 28.00', 'Leather Belt 32in 16.00');

    expect(lines).toEqual([
      { name: 'Black Slim Trousers', code: undefined, size: '34R', qty: 1, price: 28 },
      { name: 'Leather Belt', code: undefined, size: '32in', qty: 1, price: 16 },
    ]);
  });
});
