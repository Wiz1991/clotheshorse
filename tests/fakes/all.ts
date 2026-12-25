// Starts every stand-in for an outside service in this folder and prints the environment that points Dresser at them, as one line of JSON.
//   node tests/fakes/all.ts           (runs until its input closes or it is stopped; FAKES_HOST=host.docker.internal when Dresser runs in a container)
// A fake is a file that exports start…(), which returns { url, close } and may return env.
import { readdirSync } from 'node:fs';
import net from 'node:net';
import { basename, join } from 'node:path';

/** Variables per file name, for fakes that do not say themselves. */
const VARS: Record<string, string[]> = {
  fal: ['FAL_BASE_URL', 'FAL_KEY'],
  gemini: ['GEMINI_BASE_URL', 'GEMINI_API_KEY'],
  fashn: ['FASHN_BASE_URL', 'FASHN_API_KEY'],
  weather: ['OPEN_METEO_BASE_URL'],
  meteo: ['OPEN_METEO_BASE_URL'],
  'open-meteo': ['OPEN_METEO_BASE_URL'],
  geocode: ['GEOCODE_BASE_URL'],
  places: ['GEOCODE_BASE_URL'],
};
export interface Fake {
  name: string;
  url: string;
  env: Record<string, string>;
  close: () => unknown;
}
/** Fakes listen on this machine only. Docker Desktop can reach that, Docker on Linux needs a port on its bridge, so open a passage there. */
export async function passage(url: string) {
  if (process.platform !== 'linux') {
    return { url, close: () => {} };
  }
  const to = +new URL(url).port;
  const s = net.createServer(a => {
    const b = net.connect(to, '127.0.0.1');
    a.pipe(b).pipe(a);
    a.on('error', () => b.destroy());
    b.on('error', () => a.destroy());
  });
  await new Promise<void>(ok => s.listen(0, '0.0.0.0', ok));
  return {
    url: url.replace(`:${to}`, `:${(s.address() as net.AddressInfo).port}`),
    close: () => s.close(),
  };
}
export async function startAll(): Promise<{
  fakes: Fake[];
  env: Record<string, string>;
  close: () => Promise<void>;
}> {
  const fakes: Fake[] = [];
  let answers: Record<string, unknown> | undefined;
  let ai: { pictures: string } | undefined;
  let pinterest: { see: (call: { text: string }) => unknown } | undefined;
  for (const f of readdirSync(import.meta.dirname)
    .filter(
      f =>
        f.endsWith('.ts') &&
        f !== 'claude.ts' /* another name for ai.ts */ &&
        f !== basename(import.meta.filename),
    )
    .sort((a, b) => +(a === 'imap.ts') - +(b === 'imap.ts'))) {
    // the mailbox last: its letters point at the shop
    const m = await import(join(import.meta.dirname, f));
    const start = Object.entries(m).find(
      ([k, v]) => /^start/.test(k) && typeof v === 'function',
    )?.[1] as undefined | ((...a: unknown[]) => Promise<any>);
    if (!start) {
      continue;
    }
    const name = f.slice(0, -3);
    const x = await start(
      ...(m.LETTERS
        ? [
            Object.values(m.LETTERS),
            {
              shop: fakes
                .find(k => k.name === 'shop')
                ?.url.replace('127.0.0.1', process.env.FAKES_HOST ?? '127.0.0.1'),
            },
          ]
        : []),
    );
    if (name === 'ai') {
      answers = x.answers;
      ai = x;
      x.env.ANTHROPIC_API_KEY = 'fake';
    }
    if (name === 'pictures' && ai) {
      ai.pictures = x.url;
      for (const k of ['GEMINI', 'OPENAI', 'OPENROUTER']) {
        delete x.env[k + '_BASE_URL'];
      }
    } // both speak for these, so all of it goes through the first
    if (name === 'pinterest') {
      pinterest = x;
    }
    if (!x.url && !x.port) {
      fakes.push({ name, url: '', env: {}, close: () => x.close?.() });
      continue;
    } // Google: only its own tests know its addresses
    x.url ??= `imap://127.0.0.1:${x.port}`;
    const p = await passage(x.url);
    const env: Record<string, string> = {};
    if (x.env) {
      for (const [k, v] of Object.entries(x.env as Record<string, string>)) {
        env[k] = String(v).replaceAll(x.url, p.url);
      }
    } else {
      for (const k of VARS[name] ?? []) {
        env[k] = k.endsWith('_URL') ? p.url : 'fake';
      }
    }
    fakes.push({
      name,
      url: p.url,
      env,
      close: () => {
        p.close();
        return x.close?.();
      },
    });
  }
  // a search that finds the trousers and the jumper of the shop next door, for whichever numbered lines ask for such a thing
  const at = fakes
    .find(k => k.name === 'prices')
    ?.url.replace('127.0.0.1', process.env.FAKES_HOST ?? '127.0.0.1');
  const what = { trousers: /trouser|chino|jean/i, crew: /jumper|knit|polo|crew/i };
  if (answers && at) {
    answers['finds:search'] = (c: { text: string }) => ({
      offers: c.text.split('\n').flatMap(l => {
        const n = /^(\d+)\. /.exec(l);
        const hit = n && Object.entries(what).find(([, r]) => r.test(l));
        return hit
          ? [
              {
                want: +n![1],
                title: 'What the search said',
                url: `${at}/p/${hit[0]}?utm_source=x`,
                price: 50,
                currency: 'GBP',
              },
            ]
          : [];
      }),
    });
  }
  // the outfits on the board
  if (answers && pinterest) {
    answers['style:board'] = pinterest.see;
  }
  // the manual of a washing machine, on its maker's site
  const maker = fakes
    .find(k => k.name === 'machine')
    ?.url.replace('127.0.0.1', process.env.FAKES_HOST ?? '127.0.0.1');
  if (answers && maker) {
    Object.assign(answers, (await import('./machine.ts')).answersFor(maker));
  }
  if (answers) {
    answers.style = {
      sum: 'Clean straight shapes suit you, and mid blue next to your face.',
      ideas: [
        {
          type: 'overshirt',
          name: 'Navy twill overshirt',
          colour: 'Navy',
          hex: '#26324a',
          texture: 'twill',
          pattern: 'plain',
          cut: 'straight',
          dressiness: 2.8,
          fibre: 'Cotton',
          rain: false,
          why: 'Straight cut, goes with your chinos and jeans.',
        },
      ],
    };
  }
  return {
    fakes,
    env: Object.assign({}, ...fakes.map(f => f.env)),
    close: async () => {
      await Promise.all(fakes.map(f => f.close()));
    },
  };
}
if (import.meta.main) {
  const all = await startAll();
  console.log(
    JSON.stringify({ env: all.env, urls: Object.fromEntries(all.fakes.map(f => [f.name, f.url])) }),
  );
  const stop = async () => {
    await all.close();
    process.exit(0);
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  process.stdin.on('end', stop).resume();
}
