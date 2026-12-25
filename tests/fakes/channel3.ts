// A stand-in for the product lookup of Channel3, in the shape of its real answers (seen on 25 December 2026).
import http from 'node:http';
import type { AddressInfo } from 'node:net';

export interface FakeChannel3 {
  url: string;
  env: Record<string, string>;
  /** What it knows, by the address of the product. A number is the status it answers with. */
  products: Record<string, object | number>;
  calls: { url: string; key?: string }[];
  close: () => Promise<void>;
}

/** One product as Channel3 describes it. */
export const lookedUp = (domain: string, details: object = {}, price: object = {}) => ({
  id: 'w9PX7AF',
  title: 'SPODNIE Z PLISAMI',
  description: null,
  brands: [{ id: 'pjbn', name: 'Zara' }],
  images: [],
  materials: null,
  offers: [
    {
      url: 'https://buy.example/another-shop',
      domain: 'elsewhere.example',
      price: { price: 1, compare_at_price: null, currency: 'USD' },
      availability: 'InStock',
    },
    {
      url: 'https://buy.example/8886bfc3',
      domain,
      price: { price: 199, compare_at_price: null, currency: 'PLN', ...price },
      availability: 'InStock',
    },
  ],
  variants: {
    options: [
      {
        name: 'Rozmiar',
        values: [
          { label: 'M', exists: true, available: 'InStock' },
          { label: 'L', exists: true, available: 'OutOfStock' },
          { label: 'XL', exists: false, available: null },
        ],
      },
    ],
    selected: [],
  },
  ...details,
});

export async function startFakeChannel3(): Promise<FakeChannel3> {
  const products: FakeChannel3['products'] = {};
  const calls: FakeChannel3['calls'] = [];
  const server = http.createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
    }
    const send = (status: number, answer: object) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(answer));
    };
    if (request.method !== 'POST' || request.url !== '/v1/lookup') {
      return send(404, { detail: 'Not Found' });
    }
    const { url } = JSON.parse(body);
    calls.push({ url, key: request.headers['x-api-key'] as string | undefined });
    const known = products[url] ?? 404;
    return typeof known === 'number'
      ? send(known, { detail: 'made to fail' })
      : send(200, { product: known });
  });
  await new Promise<void>(ok => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    url,
    env: { CHANNEL3_BASE_URL: url, CHANNEL3_API_KEY: 'fake' },
    products,
    calls,
    close: () =>
      new Promise(ok => {
        server.closeAllConnections();
        server.close(() => ok());
      }),
  };
}
