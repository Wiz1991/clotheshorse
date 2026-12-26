// The one app that serves everybody. Whoever sent a request is found out first (modules/session), and everything after that only sees their own data (core/user.ts).

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import compress from '@fastify/compress';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import statics from '@fastify/static';
import Fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify';
import { ZodError, type z } from 'zod';
import type { Dresser, Module } from './core/context.ts';
import { DATA, openDb } from './core/db.ts';
import { Jobs } from './core/jobs.ts';
import { Media } from './core/media.ts';
import { webDir } from './core/paths.ts';
import { authSecret, Secrets } from './core/secrets.ts';
import { Fail, Store } from './core/store.ts';
import { as } from './core/user.ts';
import { MODULES } from './modules/index.ts';
import { makeAuth } from './modules/session/auth.ts';
import { People } from './modules/session/people.ts';
import { session } from './modules/session/session.routes.ts';
import { openFiles } from './storage/moving.ts';
import type { Away } from './storage/storage.ts';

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
const PERMISSIONS = 'camera=(self), screen-wake-lock=(self), geolocation=(self), microphone=(self)';
const MEGABYTE = 1024 * 1024;

interface BuildOptions {
  /** The database file. The default is dresser.db in the folder. */
  db?: string;
  dir?: string;
  quiet?: boolean;
  /** The default is all of them. */
  modules?: Module[];
}

export async function build(options: BuildOptions = {}): Promise<Dresser> {
  const app = Fastify({
    logger: options.quiet
      ? { level: 'silent' }
      : {
          level: process.env.LOG_LEVEL ?? 'info',
          redact: ['req.headers.cookie', 'req.headers.authorization'],
        },
    trustProxy: trustedProxies(process.env.TRUST_PROXY),
    bodyLimit: 2 * MEGABYTE,
  });
  const dresser = await makeParts(app, options);
  app.addHook('onRoute', route => {
    route.logLevel ||= 'warn';
  });
  await addPlugins(app);
  app.addHook('onSend', async (request, reply) => addSecurityHeaders(request, reply));
  app.setErrorHandler(answerError);
  await session(dresser);
  for (const start of options.modules ?? Object.values(MODULES)) {
    await start(dresser);
  }
  await serveWebApp(app);
  app.addHook('onClose', async () => {
    await dresser.jobs.stop();
    dresser.store.db.$client.close();
  });
  return dresser;
}

/** TRUST_PROXY: 1 when a reverse proxy on this machine or network stands in front, or its exact addresses. Then the visitor's address and https are taken from its headers. */
function trustedProxies(setting = ''): string | false {
  if (/^(|0|false|no)$/i.test(setting.trim())) {
    return false;
  }
  if (/^(1|true|yes)$/i.test(setting.trim())) {
    return 'loopback, linklocal, uniquelocal';
  }
  return setting;
}

async function makeParts(app: Dresser['app'], options: BuildOptions): Promise<Dresser> {
  const dir = options.dir ?? DATA;
  const store = new Store(openDb(options.db ?? join(dir, 'dresser.db')));
  const media = new Media(store, await openFiles(dir));
  const jobs = new Jobs(store, app.log);
  const secrets = new Secrets(store, dir);
  const people = new People(store.db, store);
  const auth = makeAuth({
    db: store.db,
    secret: authSecret(dir),
    people,
    warn: text => app.log.warn(text),
    onGranted: (userId, part) =>
      as(userId, () => {
        app.server.emit('dresser:google', part);
      }),
  });
  return { app, store, jobs, media, secrets, dir, log: app.log, people, auth };
}

async function addPlugins(app: Dresser['app']) {
  await app.register(cookie);
  await app.register(compress, { threshold: 1024 });
  await app.register(rateLimit, {
    global: true,
    max: 600,
    timeWindow: '1 minute',
    // a large wardrobe loads hundreds of pictures at once
    allowList: request => request.method === 'GET' && !isApi(request),
    keyGenerator: request => `${request.me ?? ''} ${request.ip}`,
  });
  await app.register(multipart, { limits: { fileSize: 30 * MEGABYTE, files: 12, fields: 20 } });
}

/** By the route that answers as well as by the address as typed, which may be written in another way ("/%61pi/..."). */
const isApi = (request: FastifyRequest) =>
  [request.routeOptions.url, request.url].some(url => url?.startsWith('/api/'));

function addSecurityHeaders(request: FastifyRequest, reply: FastifyReply) {
  reply
    .header('x-content-type-options', 'nosniff')
    .header('referrer-policy', 'no-referrer')
    .header('content-security-policy', CSP)
    .header('cross-origin-resource-policy', 'same-origin')
    .header('permissions-policy', PERMISSIONS);
  if (request.protocol === 'https') {
    reply.header('strict-transport-security', 'max-age=31536000');
  }
  if (isApi(request)) {
    reply.header('cache-control', 'no-store');
  }
}

/** Errors that say themselves what to tell the person: a Fail, or the bucket being away. */
const isForPeople = (error: Error & { code?: string }): error is Fail | Away =>
  error instanceof Fail || error.code === 'storage';

/** What zod says by itself is for programmers. */
const FROM_ZOD = /^(Invalid |Too (big|small): |Unrecognized key)/;

/** The sentence that belongs to the rule, or what is known about the limit that was passed. */
function describeIssue(issue?: z.core.$ZodIssue) {
  if (issue && !FROM_ZOD.test(issue.message)) {
    return issue.message;
  }
  if (issue?.code === 'too_big') {
    const most = `The most is ${issue.maximum}`;
    if (issue.origin === 'string') {
      return `That is too long. ${most} characters.`;
    }
    return `That is too ${issue.origin === 'array' ? 'many' : 'much'}. ${most}.`;
  }
  if (issue?.code === 'too_small' && issue.origin === 'number') {
    return `That is too little. The least is ${issue.minimum}.`;
  }
  return 'Something in that form is not right.';
}

function answerError(
  error: FastifyError | ZodError | Fail | Away,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (isForPeople(error)) {
    return reply.code(error.status).send({ error: error.message, code: error.code });
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return reply.code(400).send({
      error: describeIssue(issue),
      code: 'invalid',
      field: issue?.path.join('.'),
    });
  }
  if (error.statusCode === 429) {
    return reply
      .code(429)
      .send({ error: 'Too many tries. Wait a few minutes.', code: 'slow_down' });
  }
  if (error.statusCode === 413 || error.code === 'FST_REQ_FILE_TOO_LARGE') {
    return reply
      .code(413)
      .send({ error: 'That file is too big. The limit is 30 MB.', code: 'too_big' });
  }
  if (error.statusCode && error.statusCode < 500) {
    return reply
      .code(error.statusCode)
      .send({ error: 'That request was not understood.', code: 'invalid' });
  }
  request.log.error(error);
  return reply
    .code(500)
    .send({ error: 'Something went wrong on the server. It has been logged.', code: 'server' });
}

/** The built web app, and index.html for every address that is a screen of it. */
async function serveWebApp(app: Dresser['app']) {
  const root = webDir();
  if (existsSync(root)) {
    await app.register(statics, {
      root,
      wildcard: true,
      setHeaders: (reply, path) => {
        const isHashed = path.includes('/assets/');
        reply.header(
          'cache-control',
          isHashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      },
    });
  }
  app.setNotFoundHandler((request, reply) => {
    const isScreen = request.method === 'GET' && !/^\/(api|media|assets)\//.test(request.url);
    return isScreen && existsSync(root)
      ? reply.sendFile('index.html')
      : reply.code(404).send({ error: 'Not found.', code: 'not_found' });
  });
}
