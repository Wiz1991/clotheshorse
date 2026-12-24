// Prints a link that signs one address in, once, within ten minutes. For the first look before Google is set up, or when it does not work:
//   docker compose exec dresser node server/sign-in.ts you@example.com
import { DATA, openDb } from './core/db.ts';
import { authSecret } from './core/secrets.ts';
import { Store } from './core/store.ts';
import { makeAuth, oneTime } from './modules/session/auth.ts';
import { ownerMail, People, plainMail } from './modules/session/people.ts';

const email = plainMail(process.argv[2] ?? ownerMail());
const db = openDb();
const people = new People(db, new Store(db));
if (!email || !people.allowed(email)) {
  console.error(
    email
      ? `${email} is not on the list. Put it in OWNER_EMAIL or ALLOWED_EMAILS.`
      : 'Which address? Set OWNER_EMAIL, or give one: node server/sign-in.ts you@example.com',
  );
  process.exit(1);
}
const token = await oneTime(
  makeAuth({ db, secret: authSecret(DATA), people, warn: () => {} }),
  email,
);
console.log(
  `\n  ${(process.env.DRESSER_URL || `http://localhost:${process.env.DRESSER_PORT || process.env.PORT || 8080}` /* the port outside the container */).replace(/\/+$/, '')}/api/auth/magic-link/verify?token=${token}&callbackURL=%2F\n\n  Works once, for ten minutes.\n`,
);
process.exit(0);
