// Signing in, with Better Auth: Google is the only way in, and only for addresses on the list. The same account carries the permission to read order emails once somebody presses "Connect Gmail".
import { createHash, randomBytes } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { magicLink } from 'better-auth/plugins/magic-link';
import { eq } from 'drizzle-orm';
import type { Db } from '../../core/db.ts';
import { accounts, sessions, users, verifications } from '../../core/schema.ts';
import { hasGoogle, type Part, partsOf } from './google.ts';
import { type People, plainMail } from './people.ts';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const NOT_LISTED = { error: 'not_allowed', errorDescription: 'This address is not on the list.' };
export function makeAuth(o: {
  db: Db;
  secret: string;
  people: People;
  warn: (t: string) => void /** somebody let Dresser read something of theirs at Google */;
  given?: (user: string, part: Part) => void;
}) {
  const { db, people } = o;
  const given = (
    a: { userId?: string; scope?: string | null; accessToken?: string | null } | null,
  ) => {
    if (a?.userId && a.accessToken) {
      for (const p of partsOf(a.scope)) {
        o.given?.(a.userId, p);
      }
    }
  };
  return betterAuth({
    appName: 'Dresser',
    secret: o.secret,
    basePath: '/api/auth',
    telemetry: { enabled: false },
    logger: {
      level: 'warn',
      log: (_l, m) => {
        if (!/base url/i.test(m)) {
          o.warn(m);
        }
      },
    }, // the address is taken from each request, see app.ts
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    socialProviders: hasGoogle()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            prompt: 'select_account',
            mapProfileToUser: p => ({ email: people.listed(p.email) }),
          },
        }
      : {},
    user: {
      validateUserInfo: ({ user, source }) =>
        source.action ===
          'link-account' /* a second mailbox: it is only read, nobody signs in with it */ ||
        people.allowed(String(user.email ?? ''))
          ? (people.called(String(user.email), String(user.name ?? '')), undefined)
          : NOT_LISTED,
    },
    session: { expiresIn: 365 * 86400, updateAge: 86400 },
    account: {
      encryptOAuthTokens: true,
      updateAccountOnSignIn: false /* a plain sign-in must not replace the tokens that may read mail */,
      accountLinking: {
        enabled: true,
        allowDifferentEmails: true /* the shop emails may go to another Gmail address */,
      },
    },
    databaseHooks: {
      account: { create: { after: async a => given(a) }, update: { after: async a => given(a) } },
      user: {
        create: {
          after: async u => {
            people.joined(u.id);
          },
        },
      },
      session: {
        create: {
          before: async s => {
            const u = db
              .select({ email: users.email })
              .from(users)
              .where(eq(users.id, s.userId))
              .get();
            if (!u || !people.allowed(u.email)) {
              throw new APIError('FORBIDDEN', {
                message: 'This address is not on the list.',
                code: 'not_allowed',
              });
            }
          },
        },
      },
    },
    // a link for one sign-in, made on the server itself (sign-in.ts): for the first look, or when Google is not set up. Nobody can ask for one from outside
    plugins: [
      magicLink({
        expiresIn: 600,
        disableSignUp: false,
        storeToken: { type: 'custom-hasher', hash: async t => sha(t) },
        sendMagicLink: async () => {},
      }),
    ],
    disabledPaths: ['/sign-in/magic-link'],
    rateLimit: { enabled: false /* app.ts counts */ },
    advanced: {
      disableOriginCheck: false,
      disableCSRFCheck: false,
      cookiePrefix: 'dresser',
      useSecureCookies: false /* app.ts adds Secure, because the same server may be reached with and without https */,
    },
  });
}
export type Auth = ReturnType<typeof makeAuth>;
/** For sign-in.ts and the tests: the token of a link that signs this address in once. */
export async function oneTime(auth: Auth, email: string) {
  const token = randomBytes(32).toString('base64url');
  await (await auth.$context).internalAdapter.createVerificationValue({
    identifier: 'magic-link:' + sha(token),
    value: JSON.stringify({ type: 'magic-link', email: plainMail(email) }),
    expiresAt: new Date(Date.now() + 6e5),
  });
  return token;
}
