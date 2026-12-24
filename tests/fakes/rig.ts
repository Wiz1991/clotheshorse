// One signed-in app with the import routes and every outside service faked. Used by the import and mail tests.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Draft, State } from '../../shared/types.ts';
import { signIn } from '../fixtures/session.ts';
import { startFakeAI } from './ai.ts';
import { startFakeShop } from './shop.ts';
export async function rig() {
  const dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  const was = { ...process.env };
  const claude = await startFakeAI();
  const shop = await startFakeShop();
  Object.assign(process.env, {
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    ANTHROPIC_BASE_URL: claude.url,
    MODELS_DIR: join(dir, 'none'),
  });
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_AUTH_TOKEN;
  delete process.env.DRESSER_MONTHLY_BUDGET_USD;
  const { build } = await import('../../server/app.ts');
  const { core } = await import('../../server/modules/wardrobe/wardrobe.routes.ts');
  const { imports } = await import('../../server/modules/imports/imports.routes.ts');
  const { capture } = await import('../../server/modules/capture/capture.routes.ts');
  const r = await build({ db: ':memory:', dir, quiet: true, modules: [core, imports, capture] });
  let cookie = '';
  const call = async (
    method: any,
    url: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) => {
    const x = await r.app.inject({
      method,
      url,
      headers: { 'x-dresser': '1', ...(cookie && { cookie }), ...headers },
      ...(body !== undefined && { payload: body as any }),
    });
    return {
      status: x.statusCode,
      body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.body,
      headers: x.headers,
    };
  };
  cookie = await signIn(r);
  r.jobs.start();
  return {
    r,
    dir,
    claude,
    shop,
    call,
    key: () => {
      process.env.ANTHROPIC_API_KEY = 'fake';
    },
    state: async () => (await call('GET', '/api/state')).body as State,
    drafts: async () => {
      await r.jobs.idle(60_000);
      return ((await call('GET', '/api/state')).body as State).drafts as Draft[];
    },
    upload: (
      files: { name: string; type: string; data: Buffer }[],
      fields: Record<string, string> = {},
    ) => {
      const b = 'xx' + Date.now();
      const parts = [
        ...Object.entries(fields).map(([k, v]) =>
          Buffer.from(`--${b}\r\ncontent-disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`),
        ),
        ...files.flatMap(f => [
          Buffer.from(
            `--${b}\r\ncontent-disposition: form-data; name="files"; filename="${f.name}"\r\ncontent-type: ${f.type}\r\n\r\n`,
          ),
          f.data,
          Buffer.from('\r\n'),
        ]),
        Buffer.from(`--${b}--\r\n`),
      ];
      return call('POST', '/api/receipts', Buffer.concat(parts), {
        'content-type': `multipart/form-data; boundary=${b}`,
      });
    },
    close: async () => {
      await r.app.close();
      await claude.close();
      await shop.close();
      rmSync(dir, { recursive: true, force: true });
      for (const k of [
        'DRESSER_ALLOW_PRIVATE_FETCH',
        'ANTHROPIC_BASE_URL',
        'MODELS_DIR',
        'ANTHROPIC_API_KEY',
        'ANTHROPIC_AUTH_TOKEN',
        'DRESSER_MONTHLY_BUDGET_USD',
      ]) {
        if (was[k] === undefined) {
          delete process.env[k];
        } else {
          process.env[k] = was[k];
        }
      }
    },
  };
}
export type Rig = Awaited<ReturnType<typeof rig>>;
/** A one-page PDF with a real text layer. */
export function pdf(lines: string[]): Buffer {
  const body = `BT /F1 12 Tf 50 780 Td 16 TL ${lines.map(l => `(${l.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`;
  const objs = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${body.length}>>stream\n${body}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
  ];
  let s = '%PDF-1.4\n';
  const at = objs.map((o, i) => {
    const p = s.length;
    s += `${i + 1} 0 obj${o}endobj\n`;
    return p;
  });
  const x = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(s, 'latin1');
}
