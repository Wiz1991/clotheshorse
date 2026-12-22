// Before everything: check the image is there and start the stand-ins for outside services. After everything: remove what the tests made.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { passage } from '../fakes/all.ts';
import { docker, LABEL, RATES } from './horse.ts';
const sweep = async () => { const ids = (await docker('ps', '-aq', '--filter', `label=${LABEL}`)).split('\n').filter(Boolean); if (ids.length) await docker('rm', '-f', ...ids); const v = (await docker('volume', 'ls', '-q', '--filter', 'name=clotheshorse-e2e-')).split('\n').filter(Boolean); if (v.length) await docker('volume', 'rm', '-f', ...v).catch(() => ''); };
export default async function setup() {
  await docker('image', 'inspect', process.env.CLOTHESHORSE_IMAGE ?? 'clotheshorse:dev').catch(() => { throw new Error('Build the image first: scripts/e2e.sh does it for you.'); });
  await sweep(); const slots = process.env.E2E_SLOTS = mkdtempSync(join(tmpdir(), 'clotheshorse-e2e-'));
  const p = spawn(process.execPath, [join(import.meta.dirname, '../fakes/all.ts')], { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, FAKES_HOST: 'host.docker.internal' } }), lines = createInterface(p.stdout);
  const first = await Promise.race([once(lines, 'line'), once(p, 'exit').then(() => { throw new Error('The fakes did not start.'); })]);
  // exchange rates, written the way the European Central Bank writes them
  const bank = createServer((_req, res) => { res.setHeader('content-type', 'text/xml'); res.end(`<Cube time="2026-12-22">${Object.entries(RATES).map(([c, v]) => `<Cube currency='${c}' rate='${v}'/>`).join('')}</Cube>`); }).listen(0, '127.0.0.1'); await once(bank, 'listening');
  const way = await passage(`http://127.0.0.1:${(bank.address() as AddressInfo).port}`), all = JSON.parse(String(first[0])); all.env.RATES_URL = way.url; process.env.E2E_FAKES = JSON.stringify(all);
  return async () => { way.close(); bank.close(); p.stdin.end(); rmSync(slots, { recursive: true, force: true }); await sweep(); };
}
