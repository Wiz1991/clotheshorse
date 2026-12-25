// Makes a new password for somebody and prints it: for a forgotten one, or the first one after a change to SIGN_IN=password. Without a name it is for the owner:
//   docker compose exec dresser node server/new-password.ts
//   docker compose exec dresser node server/new-password.ts Ben
import { randomBytes } from 'node:crypto';
import { openDb } from './core/db.ts';
import { Store } from './core/store.ts';
import { OWNER } from './core/user.ts';
import { addressOf, signInName } from './modules/session/local-names.ts';
import { People } from './modules/session/people.ts';
import { signInWay } from './modules/session/way.ts';

if (signInWay() !== 'password') {
  stop('Passwords are not used here. Set SIGN_IN=password first.');
}
const name = process.argv.slice(2).join(' ');
const db = openDb();
const { local } = new People(db, new Store(db));
if (local.isNew()) {
  stop('Nobody is here yet. Open Komoda in the browser and choose a name and a password.');
}
const user = local.all().find(({ id, email }) => (name ? email === addressOf(name) : id === OWNER));
if (!user) {
  stop(`Nobody called ${name} can sign in here.`);
}
const password = randomBytes(12).toString('base64url');
await local.changePassword(user.id, password);
console.log(
  `\n  Name      ${signInName(user)}\n  Password  ${password}\n\n  You can change it in You, Account.\n`,
);
process.exit(0);

function stop(reason: string): never {
  console.error(reason);
  process.exit(1);
}
