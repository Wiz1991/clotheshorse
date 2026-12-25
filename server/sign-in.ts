// Prints a link that signs one address in, once, within ten minutes. For the first look before Google is set up, or when it does not work:
//   docker compose exec dresser node server/sign-in.ts you@example.com
import { DATA, openDb } from './core/db.ts';
import { authSecret } from './core/secrets.ts';
import { Store } from './core/store.ts';
import { isAllowed, ownerMail, plainMail } from './modules/session/addresses.ts';
import { makeAuth, oneTime } from './modules/session/auth.ts';
import { People } from './modules/session/people.ts';
import { signInWay } from './modules/session/way.ts';

if (signInWay() !== 'google') {
  stop(
    'These links are for servers with Google sign-in. For a new password: node server/new-password.ts',
  );
}
const email = plainMail(process.argv[2] ?? ownerMail());
const db = openDb();
const people = new People(db, new Store(db));
if (!email) {
  stop('Which address? Set OWNER_EMAIL, or give one: node server/sign-in.ts you@example.com');
}
if (!isAllowed(email)) {
  stop(`${email} is not on the list. Put it in OWNER_EMAIL or ALLOWED_EMAILS.`);
}
const auth = makeAuth({ db, secret: authSecret(DATA), people, warn: () => {} });
const token = await oneTime(auth, email);
const link = `${serverAddress()}/api/auth/magic-link/verify?token=${token}&callbackURL=%2F`;
console.log(`\n  ${link}\n\n  Works once, for ten minutes.\n`);
process.exit(0);

function serverAddress(): string {
  // DRESSER_PORT is the port outside the container
  const port = process.env.DRESSER_PORT || process.env.PORT || 8080;
  return (process.env.DRESSER_URL || `http://localhost:${port}`).replace(/\/+$/, '');
}

function stop(reason: string): never {
  console.error(reason);
  process.exit(1);
}
