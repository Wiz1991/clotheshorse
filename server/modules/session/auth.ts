// Signing in, with Better Auth: by Google, and then only for addresses on the list, or by a password (way.ts). The same account carries the permission to read order emails once somebody presses "Connect Gmail".
import { randomBytes } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { magicLink } from 'better-auth/plugins/magic-link';
import { eq } from 'drizzle-orm';
import type { Db } from '../../core/db.ts';
import { accounts, sessions, users, verifications } from '../../core/schema.ts';
import { asListed, isAllowed, plainMail } from './addresses.ts';
import { hasGoogle, type Part, partsIn } from './google.ts';
import { sha256 } from './hash.ts';
import { mayEnter } from './may-enter.ts';
import type { People } from './people.ts';
import { signInWay } from './way.ts';

const DAY_SECONDS = 86400;
const LINK_SECONDS = 600;
const NOT_LISTED = { error: 'not_allowed', errorDescription: 'This address is not on the list.' };

interface AuthOptions {
  db: Db;
  secret: string;
  people: People;
  warn: (text: string) => void;
  /** Somebody let Dresser read something of theirs at Google. */
  onGranted?: (userId: string, part: Part) => void;
}

interface SavedAccount {
  userId?: string;
  scope?: string | null;
  accessToken?: string | null;
}

export function makeAuth({ db, secret, people, warn, onGranted }: AuthOptions) {
  const reportGranted = async (account: SavedAccount | null) => {
    if (!account?.userId || !account.accessToken) {
      return;
    }
    for (const part of partsIn(account.scope)) {
      onGranted?.(account.userId, part);
    }
  };

  const way = signInWay();
  return betterAuth({
    appName: 'Komoda',
    secret,
    basePath: '/api/auth',
    telemetry: { enabled: false },
    logger: {
      level: 'warn',
      log: (_level, message) => {
        // the address is taken from each request, see session.routes.ts
        if (!/base url/i.test(message)) {
          warn(message);
        }
      },
    },
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    // people are made in local-people.ts, and signed in by local.routes.ts
    emailAndPassword: { enabled: way === 'password', disableSignUp: true },
    socialProviders: hasGoogle() ? { google: googleProvider() } : {},
    user: {
      validateUserInfo: ({ user, source }) => {
        // a second mailbox: it is only read, nobody signs in with it
        const isSecondMailbox = source.action === 'link-account';
        if (isSecondMailbox && way !== 'google') {
          return;
        }
        if (!isSecondMailbox && (way !== 'google' || !isAllowed(String(user.email ?? '')))) {
          return NOT_LISTED;
        }
        people.fillInName(String(user.email), String(user.name ?? ''));
      },
    },
    session: { expiresIn: 365 * DAY_SECONDS, updateAge: DAY_SECONDS },
    account: ACCOUNT_OPTIONS,
    databaseHooks: {
      account: { create: { after: reportGranted }, update: { after: reportGranted } },
      user: { create: { after: async user => people.welcome(user.id) } },
      session: { create: { before: async session => refuseUnlisted(db, session.userId) } },
    },
    plugins: [linkFromTheServer()],
    disabledPaths: ['/sign-in/magic-link', ...(way === 'google' ? [] : LOCAL_ONLY)],
    // app.ts counts
    rateLimit: { enabled: false },
    advanced: {
      disableOriginCheck: false,
      disableCSRFCheck: false,
      cookiePrefix: 'dresser',
      // session.routes.ts adds Secure, because the same server may be reached with and without https
      useSecureCookies: false,
    },
  });
}
export type Auth = ReturnType<typeof makeAuth>;

/** Without Google as the way in these are closed: Google only connects mail and calendar then, and passwords go through routes that count the tries. */
const LOCAL_ONLY = [
  '/sign-in/social',
  '/sign-in/email',
  '/sign-up/email',
  '/change-password',
  '/verify-password',
  '/request-password-reset',
  '/reset-password',
];

const ACCOUNT_OPTIONS = {
  encryptOAuthTokens: true,
  // a plain sign-in must not replace the tokens that may read mail
  updateAccountOnSignIn: false,
  accountLinking: {
    enabled: true,
    // the shop emails may go to another Gmail address
    allowDifferentEmails: true,
  },
};

const googleProvider = () => ({
  clientId: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  prompt: 'select_account' as const,
  mapProfileToUser: (profile: { email: string }) => ({ email: asListed(profile.email) }),
});

/** A link for one sign-in, made on the server itself (sign-in.ts): for the first look, or when Google is not set up. Nobody can ask for one from outside. */
const linkFromTheServer = () =>
  magicLink({
    expiresIn: LINK_SECONDS,
    disableSignUp: false,
    storeToken: { type: 'custom-hasher', hash: async token => sha256(token) },
    sendMagicLink: async () => {},
  });

/** Nobody gets a session whose address was taken off the list. */
function refuseUnlisted(db: Db, userId: string) {
  const user = db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .get();
  if (!user || !mayEnter(db, user)) {
    throw new APIError('FORBIDDEN', {
      message: 'This address is not on the list.',
      code: 'not_allowed',
    });
  }
}

/** For sign-in.ts and the tests: the token of a link that signs this address in once. */
export async function oneTime(auth: Auth, email: string) {
  const token = randomBytes(32).toString('base64url');
  const { internalAdapter } = await auth.$context;
  await internalAdapter.createVerificationValue({
    identifier: 'magic-link:' + sha256(token),
    value: JSON.stringify({ type: 'magic-link', email: plainMail(email) }),
    expiresAt: new Date(Date.now() + LINK_SECONDS * 1000),
  });
  return token;
}
