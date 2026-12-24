// What the rules read from invented order emails, without any model.
import { expect, test } from 'vitest';
import { parseMail, receiptLines, toMessage } from '../../../server/modules/imports/intake.ts';
import { believe, dateIn, kindOf, readOrder } from '../../../server/modules/imports/orders.ts';
import { eml, LETTERS } from '../../fakes/imap.ts';

const read = async (k: string) => {
  const l = LETTERS[k];
  return readOrder(
    toMessage(
      await parseMail(
        eml({ ...l, html: l.html?.replaceAll('{shop}', 'https://static.shop.example') }),
      ),
    ),
  );
};

test('Zara: two lines with colour, size, code and picture; the advert and the totals are not clothes', async () => {
  const o = await read('zara');
  expect(o).toMatchObject({ kind: 'order', shop: 'Zara', id: '53912345678', thin: false });
  expect(o.lines).toHaveLength(2);
  expect(o.lines[0]).toMatchObject({
    name: 'Oxford shirt',
    colour: 'Sky blue',
    size: 'M',
    price: 29.99,
    currency: 'GBP',
    code: '7545/300/403',
  });
  expect(o.lines[0].image).toContain('/img/blue.jpg');
  expect(o.lines[1]).toMatchObject({ name: 'Slim fit jeans', size: '32', price: 35.99 });
});
test('Uniqlo in plain text: quantity two at the price of one, and no paper bag', async () => {
  const o = await read('uniqlo');
  expect(o.id).toBe('UQ-2291-883104');
  expect(o.lines.map(l => [l.name, l.colour, l.size, l.qty, l.price])).toEqual([
    ['Merino Crew Neck Jumper', 'Navy', 'M', 1, 39.9],
    ['AIRism Cotton Oversized T-Shirt', 'White', 'L', 2, 19.9],
  ]);
});
test('H&M in German: decimal commas, and the price that was paid instead of the crossed-out one', async () => {
  const o = await read('hm');
  expect(o).toMatchObject({ kind: 'order', id: '41873302956', shop: 'H&M' });
  expect(o.lines.map(l => [l.name, l.size, l.price, l.currency])).toEqual([
    ['Leinenhemd Regular Fit', 'L', 29.99, 'EUR'],
    ['Slim Jeans', '32/32', 24.99, 'EUR'],
  ]);
});
test('ASOS: schema.org data is used, and the candle is left out', async () => {
  const o = await read('asos');
  expect(o).toMatchObject({ how: 'data', id: '1029384756' });
  expect(o.lines).toHaveLength(1);
  expect(o.lines[0]).toMatchObject({ brand: 'New Balance', size: 'UK 9', price: 80 });
});
test('Arket in French: a table without pictures', async () => {
  const o = await read('arket');
  expect(o.lines.map(l => [l.name, l.colour, l.size, l.price])).toEqual([
    ['Pull en laine mérinos', 'Bleu marine', 'M', 79],
    ['Pantalon droit en lin', 'Beige', '40', 89],
  ]);
});
test('returns are returns, newsletters are nothing, a bank is not a shop', async () => {
  const o = await read('back');
  expect(o).toMatchObject({ kind: 'return', id: '53912345678' });
  expect(o.lines.map(l => l.name)).toEqual(['Slim fit jeans']);
  expect((await read('news')).kind).toBe('other');
  expect((await read('bank')).lines).toHaveLength(0);
  for (const [s, k] of [
    ['Your refund is on its way', 'return'],
    ['Your order has been cancelled', 'cancel'],
    ['Deine Bestellung wurde storniert', 'cancel'],
    ['Votre commande est confirmée', 'order'],
    ['Fwd: Order confirmation 12345', 'order'],
    ['Your e-receipt', 'order'],
    ['You left something in your bag', 'other'],
    ['20% off everything', 'other'],
    ['How was your order?', 'other'],
  ] as const) {
    expect([s, kindOf(s)]).toEqual([s, k]);
  }
});
test('a message that tries to give orders yields nothing by the rules, and a model that obeyed it is not believed', async () => {
  const o = await read('trick');
  expect(o.lines).toHaveLength(0);
  expect(o.thin).toBe(true);
  const m = toMessage(await parseMail(eml(LETTERS.trick)));
  const text = m.html!.replace(/<[^>]+>/g, ' ');
  const line = {
    brand: null,
    colour: null,
    size: null,
    price: null,
    currency: null,
    code: null,
    quantity: 1,
    wearable: true,
    picture: null,
  };
  const kept = believe(
    {
      kind: 'order',
      shop: 'ASOS',
      orderId: null,
      date: null,
      lines: [
        { ...line, name: 'gold watch', price: 9999 },
        { ...line, name: 'silk robe', price: 10 },
        { ...line, name: 'corduroy overshirt', colour: 'brown', size: 'XXL', price: 12 },
      ],
    } as any,
    text,
    { name: 'ASOS', own: false },
  );
  expect(kept.map(l => l.name.toLowerCase())).toEqual(['corduroy overshirt']);
  expect(kept[0].price).toBeUndefined();
  expect(kept[0].size).toBeUndefined();
});
test('dates on receipts are day first', () => {
  const now = Date.UTC(2026, 11, 22);
  expect(new Date(dateIn('Date 03/11/2026 14:22', now)!).getMonth()).toBe(10);
  expect(new Date(dateIn('le 5 février 2026', now)!).getDate()).toBe(5);
  expect(dateIn('12/12/2031', now)).toBeUndefined();
});

const html = (rows: string) =>
  `<html><body><div style="display:none">Preheader</div><table>${rows}</table></body></html>`;
const row = (s: string) => `<tr><td>${s}</td></tr>`;
const of = async (l: Omit<Parameters<typeof eml>[0], 'days'>) =>
  readOrder(toMessage(await parseMail(eml({ ...l, days: 4 }))));
test('a small Shopify shop: its own name, a short order number, and the price for one of two', async () => {
  const o = await of({
    from: 'store@hollinknit.com',
    name: 'Hollin Knit',
    subject: 'Order #1042 confirmed',
    html: html(
      row('<h2>Thank you for your purchase!</h2>') +
        row(
          '<table><tr><td><img src="https://cdn.shopify.com/a/jumper.jpg" width="60" height="60"></td><td><span>Field Jumper × 1</span><br><span>Moss / L</span></td><td>£95.00</td></tr></table><table><tr><td><img src="https://cdn.shopify.com/a/tee.jpg" width="60" height="60"></td><td><span>Heavy Tee × 2</span><br><span>Ecru / M</span></td><td><del>£70.00</del> £56.00</td></tr></table>',
        ) +
        row('Total £151.00 GBP'),
    ),
  });
  expect(o).toMatchObject({ shop: 'Hollin Knit', id: '1042' });
  expect(o.lines.map(l => [l.name, l.colour, l.size, l.qty, l.price])).toEqual([
    ['Field Jumper', 'Moss', 'L', 1, 95],
    ['Heavy Tee', 'Ecru', 'M', 2, 28],
  ]);
});
test('details packed into one line, in the style of ASOS, Amazon and Nike', async () => {
  const one = async (from: string, body: string) =>
    (
      await of({
        from,
        name: 'Shop',
        subject: 'Thanks for your order',
        html: html(
          row('Order number: 700112233') +
            row(
              `<table><tr><td><img src="https://images.example/a.jpg" width="120"></td><td>${body}</td></tr></table>`,
            ),
        ),
      })
    ).lines[0];
  expect(
    await one(
      'orders@asos.com',
      '£22.00<br>ASOS DESIGN oversized t-shirt in washed black<br>BLACK / M / Qty 1',
    ),
  ).toMatchObject({ brand: 'ASOS DESIGN', colour: 'Black', size: 'M', price: 22 });
  expect(
    await one(
      'auto-confirm@amazon.co.uk',
      "Levi's Men's 501 Original Fit Jeans, Dark Stonewash, 32W / 32L<br>Quantity: 1<br>£62.50",
    ),
  ).toMatchObject({ name: '501 Original Fit Jeans', brand: "Levi's", size: '32/32', price: 62.5 });
  expect(
    await one(
      'nike@official.nike.com',
      "Nike Air Max 90<br>Men's Shoes<br>Style CW2288-111<br>Size UK 9 (EU 44)<br>Qty 1 @ £144.95<br>£144.95",
    ),
  ).toMatchObject({ name: 'Air Max 90', code: 'CW2288-111', size: 'UK 9', price: 144.95 });
});
test('till receipts of several shops', () => {
  const t = (s: string) =>
    receiptLines(s, 'GBP').map(l => [l.name, l.code, l.size, l.qty, l.price]);
  expect(
    t(
      'ZARA UK LTD\nCAMISA OXFORD\n0 7545/300 403 M\n1  29.99\nJEANS SLIM\n5575/350/800 32\n1  35.99\nTOTAL GBP 65.98',
    ),
  ).toEqual([
    ['Camisa oxford', '7545/300/403', 'M', 1, 29.99],
    ['Jeans slim', '5575/350/800', '32', 1, 35.99],
  ]);
  expect(
    t('Hemd          24,99\nT-Shirt 2 x 9,99  19,98\nTragetasche       0,20\nSUMME EUR 45,17'),
  ).toEqual([
    ['Hemd', undefined, undefined, 1, 24.99],
    ['T-Shirt', undefined, undefined, 2, 9.99],
  ]);
  expect(
    t(
      'Pure Cotton Shirt   T25/1234   £35.00\nCashmere Jumper £79.00\n20% off  -£15.80\nTotal £98.20',
    ),
  ).toEqual([
    ['Pure Cotton Shirt', 'T25/1234', undefined, 1, 35],
    ['Cashmere Jumper', undefined, undefined, 1, 79],
  ]);
  expect(t('Black Slim Trousers 34R 28.00\nLeather Belt 32in 16.00')).toEqual([
    ['Black Slim Trousers', undefined, '34R', 1, 28],
    ['Leather Belt', undefined, '32in', 1, 16],
  ]);
});
