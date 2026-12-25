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
import { docker, IMAGE, removeLeftovers } from './support/docker.ts';
import { RATES } from './support/fakes.ts';

async function checkImage() {
  await docker('image', 'inspect', IMAGE).catch(() => {
    throw new Error('Build the image first: scripts/e2e.sh does it for you.');
  });
}

/** Starts tests/fakes/all.ts, which says in its first line where everything is and runs until its input closes. */
async function startFakes() {
  const script = join(import.meta.dirname, '../fakes/all.ts');
  const fakes = spawn(process.execPath, [script], {
    stdio: ['pipe', 'pipe', 'inherit'],
    env: { ...process.env, FAKES_HOST: 'host.docker.internal' },
  });
  const firstLine = once(createInterface(fakes.stdout), 'line');
  const earlyEnd = once(fakes, 'exit').then(() => {
    throw new Error('The fakes did not start.');
  });
  const [line] = await Promise.race([firstLine, earlyEnd]);
  return {
    addresses: JSON.parse(String(line)) as { env: Record<string, string> },
    close: () => fakes.stdin.end(),
  };
}

/** Exchange rates, written the way the European Central Bank writes them. */
async function startBank() {
  const rates = Object.entries(RATES).map(
    ([currency, rate]) => `<Cube currency='${currency}' rate='${rate}'/>`,
  );
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/xml');
    response.end(`<Cube time="2026-12-22">${rates.join('')}</Cube>`);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const { port } = server.address() as AddressInfo;
  const { url, close } = await passage(`http://127.0.0.1:${port}`);
  return {
    url,
    close: () => {
      close();
      server.close();
    },
  };
}

export default async function setup() {
  await checkImage();
  await removeLeftovers();

  // where tests that need every processor wait for their turn
  const turns = mkdtempSync(join(tmpdir(), 'dresser-e2e-'));
  process.env.E2E_SLOTS = turns;

  const fakes = await startFakes();
  const bank = await startBank();
  fakes.addresses.env.RATES_URL = bank.url;
  process.env.E2E_FAKES = JSON.stringify(fakes.addresses);

  return async function tearDown() {
    bank.close();
    fakes.close();
    rmSync(turns, { recursive: true, force: true });
    await removeLeftovers();
  };
}
