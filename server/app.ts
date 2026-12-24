// The one app that serves everybody. Whoever sent a request is found out first (routes/auth.ts), and everything after that only sees their own data (lib/user.ts).

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import compress from '@fastify/compress';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import statics from '@fastify/static';
import Fastify, { type FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import type { Dresser, Module } from './context.ts';
import { DATA, openDb } from './db.ts';
import { Jobs } from './jobs.ts';
import { makeAuth } from './lib/auth.ts';
import { openFiles } from './lib/moving.ts';
import { People } from './lib/people.ts';
import { authSecret, Secrets } from './lib/secrets.ts';
import { as } from './lib/user.ts';
import { Media } from './media.ts';
import { auth } from './routes/auth.ts';
import { Fail, Store } from './store.ts';

const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
/** TRUST_PROXY: 1 when a reverse proxy on this machine or network stands in front, or its exact addresses. Then the visitor's address and https are taken from its headers. */
const trust = (v = '') =>
  /^(|0|false|no)$/i.test(v.trim())
    ? false
    : /^(1|true|yes)$/i.test(v.trim())
      ? 'loopback, linklocal, uniquelocal'
      : v;
/** By the route that answers as well as by the address as typed, which may be written in another way ("/%61pi/..."). */
const isApi = (req: FastifyRequest) =>
  [req.routeOptions.url, req.url].some(u => u?.startsWith('/api/'));
export async function build(
  o: { db?: string; dir?: string; quiet?: boolean; modules?: Module[] } = {},
): Promise<Dresser> {
  const app = Fastify({
    logger: o.quiet
      ? { level: 'silent' }
      : {
          level: process.env.LOG_LEVEL ?? 'info',
          redact: ['req.headers.cookie', 'req.headers.authorization'],
        },
    trustProxy: trust(process.env.TRUST_PROXY),
    bodyLimit: 2 * 1024 * 1024,
  });
  const dir = o.dir ?? DATA;
  const store = new Store(openDb(o.db ?? join(dir, 'dresser.db')));
  const media = new Media(store, await openFiles(dir));
  const jobs = new Jobs(store, app.log);
  const secrets = new Secrets(store, dir);
  const people = new People(store.db, store);
  const dresser: Dresser = {
    app,
    store,
    jobs,
    media,
    secrets,
    log: app.log,
    people,
    auth: makeAuth({
      db: store.db,
      secret: authSecret(dir),
      people,
      warn: t => app.log.warn(t),
      given: (u, part) =>
        as(u, () => {
          app.server.emit('dresser:google', part);
        }),
    }),
  };
  app.addHook('onRoute', r => {
    r.logLevel ||= 'warn';
  });
  await app.register(cookie);
  await app.register(compress, { threshold: 1024 });
  await app.register(rateLimit, {
    global: true,
    max: 600,
    timeWindow: '1 minute',
    /* a large wardrobe loads hundreds of pictures at once */ allowList: req =>
      req.method === 'GET' && !isApi(req),
    keyGenerator: req => `${req.me ?? ''} ${req.ip}`,
  });
  await app.register(multipart, { limits: { fileSize: 30 * 1024 * 1024, files: 12, fields: 20 } });
  app.addHook('onSend', async (req, reply) => {
    reply
      .header('x-content-type-options', 'nosniff')
      .header('referrer-policy', 'no-referrer')
      .header('content-security-policy', CSP)
      .header('cross-origin-resource-policy', 'same-origin')
      .header(
        'permissions-policy',
        'camera=(self), screen-wake-lock=(self), geolocation=(self), microphone=(self)',
      );
    if (req.protocol === 'https') {
      reply.header('strict-transport-security', 'max-age=31536000');
    }
    if (isApi(req)) {
      reply.header('cache-control', 'no-store');
    }
  });
  app.setErrorHandler((e: any, req, reply) => {
    if (e instanceof Fail || e?.code === 'storage' /* the bucket is away */) {
      return reply.code(e.status).send({ error: e.message, code: e.code });
    }
    if (e instanceof ZodError) {
      return reply
        .code(400)
        .send({
          error: e.issues[0]?.message ?? 'Something in that form is not right.',
          code: 'invalid',
          field: e.issues[0]?.path.join('.'),
        });
    }
    if (e.statusCode === 429) {
      return reply
        .code(429)
        .send({ error: 'Too many tries. Wait a few minutes.', code: 'slow_down' });
    }
    if (e.statusCode === 413 || e.code === 'FST_REQ_FILE_TOO_LARGE') {
      return reply
        .code(413)
        .send({ error: 'That file is too big. The limit is 30 MB.', code: 'too_big' });
    }
    if (e.statusCode && e.statusCode < 500) {
      return reply
        .code(e.statusCode)
        .send({ error: 'That request was not understood.', code: 'invalid' });
    }
    req.log.error(e);
    return reply
      .code(500)
      .send({ error: 'Something went wrong on the server. It has been logged.', code: 'server' });
  });
  await auth(dresser);
  // every file in routes/ exports a Module under its own name
  if (o.modules) {
    for (const m of o.modules) {
      await m(dresser);
    }
  } else {
    for (const f of readdirSync(join(import.meta.dirname, 'routes'))
      .filter(f => f.endsWith('.ts') && f !== 'auth.ts')
      .sort()) {
      const m = await import(`./routes/${f}`);
      const fn = m[f.slice(0, -3)] ?? m.default;
      if (typeof fn !== 'function') {
        throw new Error(`routes/${f} must export function ${f.slice(0, -3)}`);
      }
      await fn(dresser);
    }
  }
  const dist = process.env.WEB_DIR ?? join(import.meta.dirname, '..', 'dist');
  if (existsSync(dist)) {
    await app.register(statics, {
      root: dist,
      wildcard: true,
      setHeaders: (r, p) => {
        const v = p.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
        (r as any).setHeader
          ? (r as any).setHeader('cache-control', v)
          : r.header('cache-control', v);
      },
    });
  }
  app.setNotFoundHandler((req, reply) =>
    req.method === 'GET' && !/^\/(api|media|assets)\//.test(req.url) && existsSync(dist)
      ? reply.sendFile('index.html')
      : reply.code(404).send({ error: 'Not found.', code: 'not_found' }),
  );
  app.addHook('onClose', async () => {
    await jobs.stop();
    store.db.$client.close();
  });
  return dresser;
}
