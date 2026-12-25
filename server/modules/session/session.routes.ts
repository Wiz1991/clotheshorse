// Who is calling. Signing in itself is done by Better Auth (modules/session/auth.ts); here a request gets its user, tablets are let in, and the owner keeps the list of addresses.

import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';
import { readSentChange, withSentChange } from '../../core/sent-change.ts';
import { Fail, id } from '../../core/store.ts';
import { as, me, OWNER } from '../../core/user.ts';
import { ownerMail } from './addresses.ts';
import { hasGoogle, scopesToAskFor } from './google.ts';
import { refusedWithoutSignIn } from './home-network.ts';
import { addLocalRoutes } from './local.routes.ts';
import { mayEnter } from './may-enter.ts';
import { CODE_MINUTES } from './pairing-codes.ts';
import { cookiesFrom, headersOf, isHttps, originOf } from './request-parts.ts';
import { WALL_COOKIE } from './tablets.ts';
import { signInWay } from './way.ts';

export const session: Module = dresser => {
  dresser.app.decorateRequest('role', null);
  dresser.app.decorateRequest('me', null);
  dresser.app.decorateRequest('change', undefined);
  checkEveryRequest(dresser);
  runRequestsAsTheirUser(dresser);
  addSignInRoutes(dresser);
  addLocalRoutes(dresser);
  addGoogleRoutes(dresser);
  addTabletRoutes(dresser);
};

/* ---------- what a request says about itself ---------- */
const isReading = (request: Req) => ['GET', 'HEAD'].includes(request.method);

/* ---------- who it is, and whether they may ---------- */
function checkEveryRequest(dresser: Dresser) {
  dresser.app.addHook('onRequest', async request => {
    // Judged by the route that will answer, never by the address as typed: "/%61pi/state" reaches the same route as "/api/state". Only the app's own files and addresses without a route are let through.
    const route = request.routeOptions.url;
    const isAppFile = !route || route === '/*';
    if (isAppFile && !/^\/(api|media)\//.test(request.url)) {
      return;
    }
    if (signInWay() === 'none' && !STAYS_OPEN.has(route ?? '')) {
      refuseFromOutside(request);
    }
    if (request.routeOptions.config.byKey) {
      identifyByKey(dresser, request);
    } else {
      await identify(dresser, request);
    }
    refuseWhatIsNotAllowed(request);
    request.change = isReading(request) ? undefined : readSentChange(request.headers);
  });
}

/** These answer from anywhere: whether the server runs, and why it does not open here. */
const STAYS_OPEN = new Set(['/healthz', '/api/session']);

function refuseFromOutside(request: Req) {
  const reason = refusedWithoutSignIn(request);
  if (reason) {
    throw new Fail(403, 'not_at_home', reason);
  }
}

/** Finds out who is asking, from the cookies alone. */
async function identify({ auth, people }: Dresser, request: Req) {
  const hasSession = /(?:^|;)\s*dresser\.session_token=/.test(request.headers.cookie ?? '');
  const signedIn = hasSession ? await auth.api.getSession({ headers: headersOf(request) }) : null;
  // the list is looked at with every request: somebody who was taken off it is out, whatever else is still valid
  if (signedIn && mayEnter(people.db, signedIn.user)) {
    request.me = signedIn.user.id;
    request.role = 'owner';
    return;
  }
  const wall = people.tablets.from(request.raw);
  if (wall) {
    request.me = wall.userId;
    request.role = 'tablet';
    request.wall = wall.hash;
  }
}

/** Finds out who is asking from the key in the address. Cookies do not count here, so another website gains nothing by calling it. */
function identifyByKey({ people }: Dresser, request: Req) {
  const { key } = request.params as { key: string };
  const userId = people.shareKeys.ownerOf(key);
  if (!userId) {
    throw new Fail(401, 'no_key', 'This address no longer works. Set up sharing again in Komoda.');
  }
  request.me = userId;
  request.role = 'owner';
}

function refuseWhatIsNotAllowed(request: Req) {
  const { config } = request.routeOptions;
  if (config.byKey) {
    return;
  }
  if (!isReading(request) && request.headers['x-dresser'] !== '1') {
    throw new Fail(403, 'bad_origin', 'That request did not come from this app.');
  }
  if (config.open) {
    return;
  }
  if (!request.me) {
    throw new Fail(401, 'signed_out', 'Please sign in.');
  }
  if (request.role === 'tablet' && !config.tablet) {
    throw new Fail(403, 'owner_only', 'Do that on your phone or laptop.');
  }
  // a page that was opened by somebody else must not write here. It can only be refused by this, never let in
  const pageOf = request.headers['x-dresser-who'];
  if (pageOf && pageOf !== request.me && !isReading(request)) {
    throw new Fail(409, 'other_person', 'Somebody else is signed in here now.');
  }
}

/** From here on everything runs for that user. Reading a body leaves the context, so it is entered again after it. */
function runRequestsAsTheirUser({ app }: Dresser) {
  for (const hook of ['onRequest', 'preValidation', 'preHandler'] as const) {
    app.addHook(hook as 'onRequest', (request, _reply, done) => {
      if (request.me) {
        as(request.me, () => withSentChange(request.change, done));
      } else {
        done();
      }
    });
  }
}

/* ---------- signing in and out ---------- */
function addSignInRoutes({ app, auth, people, log }: Dresser) {
  // Better Auth answers everything under /api/auth
  app.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    config: { open: true, rateLimit: { max: 60, timeWindow: '5 minutes' } },
    handler: async (request, reply) => {
      const answer = await auth.handler(forBetterAuth(request));
      if (answer.status >= 400) {
        const path = request.url.split('?')[0];
        log.warn({ ip: request.ip, status: answer.status, path }, 'sign-in');
      }
      return passOn(answer, request, reply);
    },
  });
  app.get('/api/session', { config: { open: true } }, async request => ({
    role: request.role,
    google: hasGoogle(),
    owner: !!ownerMail(),
    ...localSession(people, request),
    ...(request.me && { who: request.me }),
  }));
  app.post('/api/logout', { config: { open: true } }, async (request, reply) => {
    if (request.role === 'tablet') {
      people.tablets.signOut(request.wall!);
      reply.clearCookie(WALL_COOKIE, { path: '/' });
      return { ok: true };
    }
    const signedOut = await auth.api
      .signOut({ headers: headersOf(request), returnHeaders: true })
      .catch(() => null);
    if (signedOut) {
      reply.header('set-cookie', signedOut.headers.getSetCookie());
    }
    return { ok: true };
  });
}

/** What the first screen needs on a server that does not use Google. */
function localSession(people: Dresser['people'], request: Req) {
  const way = signInWay();
  if (way === 'google') {
    return {};
  }
  if (way === 'password') {
    const { local } = people;
    return { way, isNew: local.isNew(), hasPassword: local.hasPassword(OWNER) };
  }
  const refused = refusedWithoutSignIn(request);
  if (refused) {
    // also when the cookie of an earlier visit came along
    return { way, refused, role: null };
  }
  const profiles = people.local.all().map(({ id }) => ({ id, name: people.shortName(id) }));
  return { way, profiles };
}

/** The same request in the form Better Auth reads. */
function forBetterAuth(request: Req): Request {
  const headers = headersOf(request);
  headers.delete('content-length');
  const { method } = request;
  if (method !== 'POST') {
    return new Request(originOf(request) + request.url, { method, headers });
  }
  headers.set('content-type', 'application/json');
  const body = JSON.stringify(request.body ?? {});
  return new Request(originOf(request) + request.url, { method, headers, body });
}

/** Sends what Better Auth answered. */
function passOn(answer: Response, request: Req, reply: FastifyReply) {
  answer.headers.forEach((value, name) => {
    if (name !== 'set-cookie') {
      reply.header(name, value);
    }
  });
  const cookies = cookiesFrom(request, answer.headers);
  if (cookies.length) {
    reply.header('set-cookie', cookies);
  }
  reply.code(answer.status);
  return answer.body ? reply.send(Readable.fromWeb(answer.body as ReadableStream)) : reply.send();
}

/* ---------- order emails and the calendar: one press, then Google's own page ---------- */
function addGoogleRoutes({ app, auth, store }: Dresser) {
  app.post('/api/google/:part', async (request, reply) => {
    const { part } = z.object({ part: z.enum(['mail', 'calendar']) }).parse(request.params);
    if (!hasGoogle()) {
      throw new Fail(409, 'no_google', 'Google is not set up on this server');
    }
    const headers = headersOf(request);
    headers.delete('content-length');
    headers.set('content-type', 'application/json');
    const body = JSON.stringify({
      provider: 'google',
      scopes: scopesToAskFor(store.db, part),
      callbackURL: '/#you-connections',
      errorCallbackURL: '/#you-connections',
      additionalParams: {
        access_type: 'offline',
        prompt: 'consent',
        include_granted_scopes: 'false',
      },
    });
    const answer = await auth.handler(
      new Request(`${originOf(request)}/api/auth/link-social`, { method: 'POST', headers, body }),
    );
    const link = (await answer.json().catch(() => null)) as { url?: string } | null;
    if (!answer.ok || !link?.url) {
      throw new Fail(502, 'google', 'Google did not answer. Try again.');
    }
    reply.header('set-cookie', cookiesFrom(request, answer.headers));
    return { data: { url: link.url } };
  });
}

/* ---------- tablets: a person shows a six-digit code, the tablet types it in ---------- */
function addTabletRoutes(dresser: Dresser) {
  const { app, store, people } = dresser;
  const { tablets, codes } = people;

  app.post('/api/tablets/code', async () => ({ code: codes.create(me()), minutes: CODE_MINUTES }));
  const fewTries = { config: { open: true, rateLimit: { max: 10, timeWindow: '5 minutes' } } };
  app.post('/api/tablets/pair', fewTries, async (request, reply) => {
    const { code, name } = z
      .object({ code: z.string().trim(), name: z.string().trim().max(40).optional() })
      .parse(request.body);
    pairTablet(dresser, request, reply, codes.claim(code), name);
    return { ok: true };
  });
  app.patch<{ Params: { id: string } }>('/api/tablets/:id', async request => {
    const { name } = z.object({ name: z.string().trim().min(1).max(40) }).parse(request.body);
    const tablet = store.need('tablet', request.params.id);
    return store.change(() => store.put('tablet', { ...tablet, name }));
  });
  app.delete<{ Params: { id: string } }>('/api/tablets/:id', async request => {
    const hashes = tablets.hashesOf(me(), request.params.id);
    for (const hash of hashes) {
      tablets.removePerson(hash, me());
    }
    tablets.refreshPeopleOn(hashes);
    return store.change(() => store.del('tablet', request.params.id));
  });
  /** Whose wall this tablet shows from now on. */
  app.post('/api/wall', ALSO_TABLETS, async request => {
    const { person } = z.object({ person: z.string().max(60) }).parse(request.body);
    if (!request.wall) {
      throw new Fail(400, 'not_tablet', 'Only a paired tablet can do that.');
    }
    tablets.show(request.wall, person);
    return { ok: true };
  });
}

/** Puts a person on the tablet that sent the request. One that is already paired goes on showing the others too. */
function pairTablet(
  { store, people: { tablets } }: Dresser,
  request: Req,
  reply: FastifyReply,
  userId: string,
  name?: string,
) {
  const paired = tablets.from(request.raw);
  const onTablet = paired ? tablets.peopleOn(paired.hash) : [];
  const before = onTablet.find(person => person.userId === userId);
  const nameSoFar = onTablet
    .map(person => as(person.userId, () => store.get('tablet', person.tablet)?.name))
    .find(Boolean);
  const tablet = as(userId, () => {
    const known = before && store.get('tablet', before.tablet);
    const saved = {
      ...(known ?? { id: id('t'), created: Date.now() }),
      name: name || nameSoFar || 'Tablet',
      seen: Date.now(),
    };
    store.change(() => store.put('tablet', saved));
    return saved;
  });
  if (paired) {
    tablets.addPerson(paired.hash, userId, tablet.id);
    tablets.refreshPeopleOn([paired.hash]);
    return;
  }
  const { token, maxAge } = tablets.pairNew(userId, tablet.id);
  reply.setCookie(WALL_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: isHttps(request),
    maxAge,
  });
}
