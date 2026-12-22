// One Clotheshorse container per test, started from the built image exactly as compose.yaml runs it, plus a small client for its API.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Changed, State } from '../../shared/types.ts';
const run = promisify(execFile), IMAGE = process.env.CLOTHESHORSE_IMAGE ?? 'clotheshorse:dev';
export const docker = async (...a: string[]) => (await run('docker', a, { maxBuffer: 64e6 })).stdout.trim();
export const LABEL = 'app.clotheshorse.e2e', OWNER = 'ann@example.com';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Fakes run on this machine; from inside a container it has another name. */
export const fakes = (): { env: Record<string, string>; urls: Record<string, string> } => JSON.parse(process.env.E2E_FAKES ?? '{"env":{},"urls":{}}');
/** What one euro is worth in the tests, so that a converted price can be worked out by hand. */
export const RATES = { GBP: .8, USD: 1.25, SEK: 11, CHF: .95, JPY: 160, PLN: 4.25 };
export const inside = (url: string) => url.replace(/127\.0\.0\.1|localhost/, 'host.docker.internal');
/** A time zone in which it is this hour now. The suites run at noon whenever they are started: in the evening and at night some screens show something else on purpose. */
export const zoneAt = (hour: number, utc = new Date().getUTCHours()) => { let k = hour - utc; if (k < -12) k += 24; if (k > 14) k -= 24; return k ? `Etc/GMT${k > 0 ? '-' : '+'}${Math.abs(k)}` : 'UTC'; }; // these names count the other way round
export interface Options { env?: Record<string, string>; /** start with the stand-ins and their keys (true), or as someone without any key (false) */ keys?: boolean; /** more for docker run, such as a memory limit */ args?: string[] }
export class Clotheshorse {
  name = `clotheshorse-e2e-${process.pid}-${Math.random().toString(36).slice(2, 8)}`; port = 0; cookie = ''; o: Options;
  constructor(o: Options = {}) { this.o = o; }
  get url() { return `http://localhost:${this.port}`; }
  async start(image = IMAGE) {
    const env: Record<string, string> = { TZ: process.env.E2E_TZ ?? 'Europe/London', OWNER_EMAIL: OWNER, CLOTHESHORSE_ALLOW_PRIVATE_FETCH: '1', RATES_URL: 'http://127.0.0.1:9/' /* nobody there, until setup.ts says where the stand-in is */ };
    // Addresses always point at the fakes, so no test can reach a real service; the keys decide what is switched on.
    for (const [k, v] of Object.entries(fakes().env)) if (/_URL$|_HOST$|_PORT$/.test(k)) env[k] = inside(v); else if (this.o.keys) env[k] = k === 'S3_ENDPOINT' ? inside(v) : v;
    if (env.S3_BUCKET) env.S3_PREFIX = this.name; // all of them share one stand-in for the bucket
    Object.assign(env, this.o.env);
    for (let n = 0; ; n++) {
      this.port ||= 18100 + Math.floor(Math.random() * 1800);
      try {
        await docker('run', '-d', '--name', this.name, '--label', LABEL, '-p', `127.0.0.1:${this.port}:8080`, '-v', `${this.name}:/data`, '--add-host', 'host.docker.internal:host-gateway', '--init', '--read-only', '--tmpfs', '/tmp:size=256m,mode=1777', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true', ...(this.o.args ?? []), ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), image); break;
      } catch (e) { await docker('rm', '-f', this.name).catch(() => ''); if (n > 4 || !/port is already allocated|address already in use/.test(String(e))) throw e; this.port = 0; }
    }
    await this.ready(); return this;
  }
  async ready() { for (let i = 0; i < 1200 /* a minute, for a computer that is busy with something else */; i++) { try { if ((await fetch(this.url + '/healthz')).ok) return; } catch { /* not yet */ } if (i % 40 === 39 && (await docker('inspect', '-f', '{{.State.Running}}', this.name)) !== 'true') break; await wait(50); } throw new Error('Clotheshorse did not start:\n' + await this.logs()); }
  logs = () => run('docker', ['logs', this.name]).then(r => r.stdout + r.stderr, String);
  async restart() { await docker('restart', '-t', '15', this.name); await this.ready(); }
  /** What an update does: the old container goes, a new one takes over the same volume. */
  async replace(image = IMAGE) { await docker('stop', '-t', '15', this.name); await docker('rm', this.name); await this.start(image); }
  /** Clotheshorse sends a mail password without TLS to nobody but its own machine, so make a mailbox on this one appear there: a passage inside the container. */
  async near(port: string) { await docker('exec', '-d', this.name, 'node', '-e', `const n=require('net');n.createServer(a=>{const b=n.connect(${port},'host.docker.internal');a.pipe(b).pipe(a);a.on('error',()=>b.destroy());b.on('error',()=>a.destroy())}).listen(${port},'127.0.0.1')`);
    for (let i = 0; i < 60; i++) { if (await docker('exec', this.name, 'node', '-e', `require('net').connect(${port},'127.0.0.1').on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))`).then(() => true, () => false)) return; await wait(250); } throw new Error('The passage to port ' + port + ' did not open'); }
  async stop() { await docker('stop', '-t', '15', this.name); }
  async remove() { await docker('rm', '-f', this.name).catch(() => ''); await docker('volume', 'rm', '-f', this.name).catch(() => ''); }
  /** One API call as the owner. Throws the sentence the person would see. */
  async call<T = any>(method: string, path: string, body?: unknown, cookie = this.cookie): Promise<T> {
    const form = body instanceof FormData, r = await fetch(this.url + path, { method, headers: { 'x-clotheshorse': '1', cookie, ...(body !== undefined && !form && { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : form ? body : JSON.stringify(body) });
    const set = r.headers.getSetCookie().find(c => /^clotheshorse[._]/.test(c)); if (set && !cookie) this.cookie = set.split(';')[0];
    const j = r.headers.get('content-type')?.includes('json') ? await r.json() as any : null; if (!r.ok) throw Object.assign(new Error(`${method} ${path}: ${r.status} ${j?.error ?? ''}`), { status: r.status, code: j?.code }); return j;
  }
  change = (method: string, path: string, body?: unknown) => this.call<Changed<any>>(method, path, body);
  state = () => this.call<State>('GET', '/api/state');
  /** The link that opens Clotheshorse for one address, as somebody at the server would print it. */
  async link(email = OWNER) { const u = /http\S+/.exec(await docker('exec', this.name, 'node', 'server/sign-in.ts', email))![0]; return this.url + u.slice(new URL(u).origin.length); }
  /** Signs an address in and gives back its cookie. */
  async enter(email = OWNER) { const r = await fetch(await this.link(email), { redirect: 'manual' }), c = r.headers.getSetCookie().find(c => c.startsWith('clotheshorse.session_token=')); if (!c) throw new Error(`${email} was not signed in: ${r.status} ${r.headers.get('location')}`); return c.split(';')[0]; }
  /** How often something was paid for. Nobody sees that in the app, so it is read from the database. */
  async paid(what: string) { return +await docker('exec', this.name, 'node', '-e', `const d=new (require('better-sqlite3'))('/data/clotheshorse.db',{readonly:true});console.log(d.prepare('select count(*) n from spend where what=?').get('${what}').n)`); }
  async setUp() { this.cookie = await this.enter(); }
  /** Poll the state until something is true, for work that runs in the background. */
  async until<T>(what: (s: State) => T, ms = 10_000): Promise<NonNullable<T>> { const end = Date.now() + ms; for (;;) { const s = await this.state(), v = what(s); if (v) return v as NonNullable<T>; if (Date.now() > end) throw new Error('Waited too long for: ' + what); await wait(200); } }
}
