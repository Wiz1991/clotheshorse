// Coming in on a server that does not use Google: the first person, names and passwords, or a tap on a name when there is no sign-in. None of these addresses exist on a server with Google.
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import type { Dresser, Req } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { me, OWNER } from '../../core/user.ts';
import { oneTime } from './auth.ts';
import { addressOf, plainName, signInName } from './local-names.ts';
import { cookiesFrom, headersOf, originOf } from './request-parts.ts';
import { signInWay } from './way.ts';

// Wrong passwords for one account, from wherever they come. The routes count the tries of one network address, and somebody who guesses can have many of those.
const MOST_WRONG = 20;
const WINDOW = 15 * 60_000;

interface Tries {
  count: number;
  until: number;
}

class PasswordTries {
  #byAccount = new Map<string, Tries>();

  /** Counts a try before it is looked at, so that many at once count as many. False when there were too many. */
  begin(account: string): boolean {
    const now = Date.now();
    for (const [other, { until }] of this.#byAccount) {
      if (until < now) {
        this.#byAccount.delete(other);
      }
    }
    const tries = this.#byAccount.get(account) ?? { count: 0, until: now + WINDOW };
    if (tries.count >= MOST_WRONG) {
      return false;
    }
    tries.count++;
    this.#byAccount.set(account, tries);
    return true;
  }

  /** It was the right one. */
  succeed(account: string) {
    this.#byAccount.delete(account);
  }
}

const nameField = z
  .string()
  .transform(plainName)
  .pipe(z.string().min(1, 'Type a name.').max(60, 'That name is too long.'));
const passwordField = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128, 'That password is too long.');
const newPerson = z.object({ name: nameField, password: passwordField });

const FEW_TRIES = { rateLimit: { max: 10, timeWindow: '5 minutes' } };
const OPEN = { config: { open: true, ...FEW_TRIES } };

export function addLocalRoutes(dresser: Dresser) {
  const way = signInWay();
  if (way === 'google') {
    return;
  }
  if (way === 'password') {
    addPasswordRoutes(dresser);
  } else {
    addProfileRoutes(dresser);
  }
  addPeopleRoutes(dresser);
}

/* ---------- a name and a password ---------- */
function addPasswordRoutes(dresser: Dresser) {
  const { app, log } = dresser;
  const { local } = dresser.people;
  const tries = new PasswordTries();
  /** Runs the check of a password, unless this account has seen too many wrong ones. */
  const check = async (account: string, isRight: () => Promise<boolean>) => {
    if (!tries.begin(account)) {
      throw new Fail(429, 'slow_down', 'Too many wrong passwords. Wait 15 minutes.');
    }
    const right = await isRight();
    if (right) {
      tries.succeed(account);
    }
    return right;
  };

  app.post('/api/setup', OPEN, async (request, reply) => {
    const { name, password } = newPerson.parse(request.body);
    await local.setUp(name, password);
    await signIn(dresser, request, reply, name, password);
    return { ok: true };
  });

  app.post('/api/sign-in', OPEN, async (request, reply) => {
    const { name, password } = z
      .object({ name: z.string().max(200), password: z.string().max(200) })
      .parse(request.body);
    const isIn = await check(addressOf(name), () =>
      signIn(dresser, request, reply, name, password),
    );
    if (!isIn) {
      log.warn({ ip: request.ip }, 'sign-in: wrong name or password');
      throw new Fail(403, 'wrong_password', 'That name or password is not right.');
    }
    return { ok: true };
  });

  app.post('/api/password', { config: FEW_TRIES }, async (request, reply) => {
    const { current, password } = z
      .object({ current: z.string().max(200), password: passwordField })
      .parse(request.body);
    const user = local.need(me());
    if (!(await check(user.email, () => local.isPassword(user.id, current)))) {
      throw new Fail(403, 'wrong_password', 'The current password is not right.');
    }
    await local.changePassword(user.id, password);
    await signIn(dresser, request, reply, signInName(user), password);
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/api/people/:id/password', async request => {
    needOwner();
    const { password } = z.object({ password: passwordField }).parse(request.body);
    if (request.params.id === me()) {
      throw new Fail(400, 'own_password', 'Change your own password under Password.');
    }
    await local.changePassword(request.params.id, password);
    return { ok: true };
  });
}

/** Sets the cookie. False when the name or the password is wrong. */
async function signIn(
  { auth }: Dresser,
  request: Req,
  reply: FastifyReply,
  name: string,
  password: string,
): Promise<boolean> {
  const answer = await auth.api
    .signInEmail({
      body: { email: addressOf(name), password },
      headers: headersOf(request),
      returnHeaders: true,
    })
    .catch(() => null);
  if (!answer) {
    return false;
  }
  reply.header('set-cookie', cookiesFrom(request, answer.headers));
  return true;
}

/* ---------- no sign-in: a tap on a name ---------- */
function addProfileRoutes({ app, auth, people }: Dresser) {
  if (people.local.isNew()) {
    people.local.nameOwner('Me');
  }
  app.post<{ Params: { id: string } }>(
    '/api/profiles/:id',
    { config: { open: true } },
    async (request, reply) => {
      const user = people.local.need(request.params.id);
      const token = await oneTime(auth, user.email);
      const address = `${originOf(request)}/api/auth/magic-link/verify?token=${token}`;
      const answer = await auth.handler(new Request(address, { headers: headersOf(request) }));
      if (!answer.ok) {
        throw new Fail(500, 'server', 'That did not work. Try again.');
      }
      reply.header('set-cookie', cookiesFrom(request, answer.headers));
      return { ok: true };
    },
  );
}

/* ---------- who else is here ---------- */
/** With passwords the owner decides who comes in. Without a sign-in everybody could be the owner, so nothing is gained by asking. */
function needOwner() {
  if (signInWay() === 'password' && me() !== OWNER) {
    throw new Fail(403, 'not_owner', 'Only the owner of this server can do that.');
  }
}

function addPeopleRoutes({ app, people }: Dresser) {
  const { local } = people;
  app.get('/api/people', async () => {
    needOwner();
    const data = local.all().map(user => ({
      id: user.id,
      name: people.shortName(user.id),
      signInName: signInName(user),
      isOwner: user.id === OWNER,
    }));
    return { data };
  });
  app.post('/api/people', async request => {
    needOwner();
    const { name, password } =
      signInWay() === 'password'
        ? newPerson.parse(request.body)
        : { ...z.object({ name: nameField }).parse(request.body), password: undefined };
    return { data: { id: await local.add(name, password) } };
  });
  app.delete<{ Params: { id: string } }>('/api/people/:id', async request => {
    needOwner();
    if (request.params.id === me()) {
      throw new Fail(400, 'yourself', 'You cannot remove yourself.');
    }
    local.remove(request.params.id);
    return { ok: true };
  });
}
