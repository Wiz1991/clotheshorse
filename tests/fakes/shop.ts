// Invented shop pages in the shapes real shops use, and a small web server that serves them.
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';

const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const page = (head: string, body: string) =>
  `<!doctype html><html><head>${head}</head><body><header><a>Basket £0.00</a></header><main>${body}</main><footer>Free delivery over £50</footer></body></html>`;
const offer = (price: number, stock = 'InStock') => ({
  '@type': 'Offer',
  price: String(price),
  priceCurrency: 'GBP',
  availability: `https://schema.org/${stock}`,
});
/** Colours and sizes as variants, in the style of H&M and Arket. */
export const GROUP = page(
  `<title>Regular Fit Oxford shirt - Light blue - Men | H&amp;M GB</title><link rel="canonical" href="/en_gb/productpage.1023456002.html">${ld(
    {
      '@context': 'https://schema.org',
      '@type': 'ProductGroup',
      name: 'Regular Fit Oxford shirt',
      brand: { '@type': 'Brand', name: 'H&amp;M' },
      productGroupID: '1023456',
      variesBy: ['size', 'color'],
      hasVariant: [
        {
          '@type': 'Product',
          sku: '1023456001004',
          name: 'Regular Fit Oxford shirt',
          color: 'White',
          size: 'M',
          image: '/img/white.jpg',
          url: '/en_gb/productpage.1023456001.html',
          offers: offer(17.99),
        },
        {
          '@type': 'Product',
          sku: '1023456002003',
          name: 'Regular Fit Oxford shirt',
          color: 'Light blue',
          size: 'S',
          image: '/img/blue.jpg',
          url: '/en_gb/productpage.1023456002.html',
          offers: offer(19.99, 'OutOfStock'),
        },
        {
          '@type': 'Product',
          sku: '1023456002004',
          name: 'Regular Fit Oxford shirt',
          color: 'Light blue',
          size: 'M',
          image: '/img/blue.jpg',
          url: '/en_gb/productpage.1023456002.html',
          offers: offer(19.99),
        },
      ],
    },
  )}`,
  '<h1>Regular Fit Oxford shirt</h1><p class="price">£19.99</p><dl><dt>Composition</dt><dd>Cotton 100%</dd><dt>Care</dt><dd>Machine wash at 40°. Medium iron. Do not tumble dry. Only non-chlorine bleach when needed</dd></dl><section>Others also bought <a>Slim jeans £24.99</a> 98% cotton, 2% elastane</section>',
);
/** Open Graph plus page data with prices in cents, in the style of Zara. */
export const STATE = page(
  `<title>SLIM FIT JEANS - Black | ZARA United Kingdom</title><meta property="og:type" content="product"><meta property="og:title" content="SLIM FIT JEANS - Black | ZARA United Kingdom"><meta property="og:image" content="https://static.zara.net/photos/slim/w/563/a.jpg">
<script type="text/javascript">window.zara = window.zara || {}; window.zara.viewPayload = {"product":{"id":1234,"name":"SLIM FIT JEANS","reference":"05575350","detail":{"colors":[{"name":"Black","price":3599}]},"price":3599,"colorName":"BLACK","sizes":[{"name":"30","availability":"in_stock"},{"name":"32","availability":"out_of_stock"}],"composition":"98% cotton · 2% elastane"}};</script>`,
  '<h1>SLIM FIT JEANS</h1><span class="money-amount price">35.99 GBP</span><p>BLACK | 5575/350</p>',
);
export const MICRO = page(
  '<title>Chelsea boots</title>',
  `<div itemscope itemtype="https://schema.org/Product"><h1 itemprop="name">Leather Chelsea boots</h1><span itemprop="brand" itemscope itemtype="https://schema.org/Brand"><meta itemprop="name" content="Northcote"></span><img itemprop="image" src="/img/boot.jpg"><span itemprop="color">Dark brown</span><div itemprop="offers" itemscope itemtype="https://schema.org/Offer"><del>€220,00</del> <span itemprop="price" content="165.00">€165,00</span><meta itemprop="priceCurrency" content="EUR"><link itemprop="availability" href="https://schema.org/InStock"></div></div><p>Upper: 100% leather. Lining: 80% polyester, 20% cotton</p>`,
);
export const SHOPIFY = page(
  '<title>Field Jumper – Hollin Knit</title><meta property="og:type" content="product"><meta property="og:title" content="Field Jumper"><meta property="og:site_name" content="Hollin Knit"><meta property="og:price:amount" content="95.00"><meta property="og:price:currency" content="GBP"><script src="https://cdn.shopify.com/x.js"></script>',
  '<h1>Field Jumper</h1><p>100% lambswool. Hand wash cold, dry flat.</p>',
);
export const SHOPIFY_JS = JSON.stringify({
  title: 'Field Jumper',
  options: [{ name: 'Colour' }, { name: 'Size' }],
  variants: [
    { id: 1, options: ['Moss', 'M'], available: false, price: 9500, compare_at_price: 12000 },
    { id: 2, options: ['Moss', 'L'], available: true, price: 9500, compare_at_price: 12000 },
    { id: 3, options: ['Ink', 'M'], available: true, price: 9500 },
  ],
});
export const LISTING = page(
  '<title>Men\'s shirts</title><meta property="og:type" content="website">',
  '<h1>Shirts</h1><a>Oxford shirt £20</a><a>Linen shirt £30</a>',
);
export const WALLED =
  "<html><head><title>Access Denied</title></head><body><h1>Access Denied</h1>You don't have permission to access this page on this server. Reference #18.abc</body></html>";
export const garment = (color: string, w = 600, h = 750) =>
  sharp({ create: { width: w, height: h, channels: 3, background: '#f4f4f2' } })
    .composite([
      {
        input: Buffer.from(
          `<svg width="${w}" height="${h}"><path d="M${w * 0.2} ${h * 0.2}h${w * 0.6}v${h * 0.65}h-${w * 0.6}z" fill="${color}"/></svg>`,
        ),
      },
    ])
    .jpeg()
    .toBuffer();
export interface FakeShop {
  url: string;
  seen: string[];
  pages: Record<string, [status: number, type: string, body: string | Buffer]>;
  close: () => Promise<void>;
}
export async function startFakeShop(): Promise<FakeShop> {
  const seen: string[] = [];
  const blue = await garment('#a9c0dc');
  const html = 'text/html; charset=utf-8';
  const pixel = await sharp({ create: { width: 1, height: 1, channels: 3, background: '#fff' } })
    .png()
    .toBuffer();
  const blank = await sharp({
    create: { width: 600, height: 700, channels: 3, background: '#fff' },
  })
    .png()
    .toBuffer();
  const pages: FakeShop['pages'] = {
    '/en_gb/productpage.1023456002.html': [200, html, GROUP],
    '/boots': [200, html, MICRO],
    '/products/field-jumper': [200, html, SHOPIFY],
    '/products/field-jumper.js': [200, 'application/json', SHOPIFY_JS],
    '/shirts': [200, html, LISTING],
    '/walled': [403, html, WALLED],
    '/quiet-wall': [200, html, WALLED],
    '/broken': [503, html, 'no'],
    '/img/blue.jpg': [200, 'image/jpeg', blue],
    '/img/white.jpg': [200, 'image/jpeg', await garment('#e8e8e8')],
    '/img/boot.jpg': [200, 'image/jpeg', await garment('#5a3521')],
    '/img/jeans.jpg': [200, 'image/jpeg', await garment('#1b1c20')],
    '/o.png': [200, 'image/png', pixel],
    '/img/blank.png': [200, 'image/png', blank],
  };
  const s = http.createServer((q, a) => {
    const p = q.url!.split('?')[0];
    seen.push(q.url!);
    const [st, type, body] = pages[p] ?? [404, html, 'Not here'];
    a.writeHead(st, { 'content-type': type });
    a.end(body);
  });
  await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok));
  return {
    url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`,
    seen,
    pages,
    close: () =>
      new Promise(ok => {
        s.closeAllConnections();
        s.close(() => ok());
      }),
  };
}
