// Signs in the way the link from server/sign-in.ts does: the real route sets the real cookie.
import type { Dresser } from '../../server/core/context.ts';
import { oneTime } from '../../server/modules/session/auth.ts';
export const OWNER_EMAIL = 'ann@example.com';
/** Gives the cookie of this address. It has to be on the list already; the owner always is. */
export async function signIn(r: Dresser, email = OWNER_EMAIL): Promise<string> {
  const x = await r.app.inject({
    url: `/api/auth/magic-link/verify?token=${await oneTime(r.auth, email)}&callbackURL=%2F`,
  });
  const c = [x.headers['set-cookie']].flat().find(c => c?.startsWith('dresser.session_token='));
  if (!c) {
    throw new Error(`${email} was not signed in: ${x.statusCode} ${x.headers.location ?? x.body}`);
  }
  return c.split(';')[0];
}
