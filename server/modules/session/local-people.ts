// People on a server that does not use Google: they are made, given a password and removed here, and not in the settings of the server.
import { randomUUID } from 'node:crypto';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import { accounts, users, values } from '../../core/schema.ts';
import { Fail } from '../../core/store.ts';
import { as, OWNER } from '../../core/user.ts';
import { addressOf, NOBODY, plainName } from './local-names.ts';
import { mayEnter, REMOVED } from './may-enter.ts';
import type { People } from './people.ts';

/** The name Better Auth has for a sign-in with a password. */
const PASSWORD = 'credential';

export class LocalPeople {
  people: People;
  constructor(people: People) {
    this.people = people;
  }

  /** Everybody who may come in. */
  all() {
    const { db } = this.people;
    return this.people.all().filter(user => mayEnter(db, user));
  }

  /** Nobody has used this server yet, so whoever opens it first makes it theirs. */
  isNew(): boolean {
    const everybody = this.people.all();
    return everybody.length === 1 && everybody[0].email === NOBODY;
  }

  /** The first person of a new server. */
  async setUp(name: string, password: string) {
    const hash = await hashPassword(password);
    // looked at after the wait: two may be doing this at once
    if (!this.isNew()) {
      throw new Fail(409, 'set_up', 'Somebody has already set up this server. Sign in instead.');
    }
    this.nameOwner(name);
    this.#savePassword(OWNER, hash);
    this.people.welcome(OWNER);
  }

  nameOwner(name: string) {
    const owner = { name: plainName(name), email: addressOf(name), updatedAt: new Date() };
    this.people.db.update(users).set(owner).where(eq(users.id, OWNER)).run();
  }

  /** Adds somebody, or lets in again who was removed: the same name finds the same wardrobe. */
  async add(name: string, password?: string): Promise<string> {
    const hash = password && (await hashPassword(password));
    const { db } = this.people;
    const email = addressOf(name);
    const known = db.select().from(users).where(eq(users.email, email)).get();
    if (known && mayEnter(db, known)) {
      throw new Fail(409, 'name_taken', 'Somebody here already has that name.');
    }
    const id = known?.id ?? randomUUID();
    if (known) {
      db.delete(values)
        .where(and(eq(values.userId, id), eq(values.key, REMOVED)))
        .run();
    } else {
      const now = new Date();
      const user = { id, name: plainName(name), email, emailVerified: true };
      db.insert(users)
        .values({ ...user, createdAt: now, updatedAt: now })
        .run();
      this.people.welcome(id);
    }
    if (hash) {
      this.#savePassword(id, hash);
    }
    return id;
  }

  /** Out everywhere, at once. The wardrobe stays. */
  remove(userId: string) {
    this.need(userId);
    if (userId === OWNER) {
      throw new Fail(400, 'owner', 'The owner of this server cannot be removed.');
    }
    const { db, store } = this.people;
    as(userId, () => store.setKv(REMOVED, true));
    db.delete(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.providerId, PASSWORD)))
      .run();
    this.people.shutOut(userId);
  }

  hasPassword(userId: string): boolean {
    return !!this.#passwordOf(userId);
  }

  async isPassword(userId: string, password: string): Promise<boolean> {
    const hash = this.#passwordOf(userId);
    return !!hash && (await verifyPassword({ hash, password }));
  }

  /** A new password ends every sign-in made with the old one. */
  async changePassword(userId: string, password: string) {
    const hash = await hashPassword(password);
    this.need(userId);
    this.#savePassword(userId, hash);
    this.people.endSessions(userId);
  }

  /** Somebody who may come in. */
  need(userId: string) {
    const user = this.#find(userId);
    if (!user || !mayEnter(this.people.db, user)) {
      throw new Fail(404, 'not_found', 'That person is not here.');
    }
    return user;
  }

  #find(userId: string) {
    return this.people.db.select().from(users).where(eq(users.id, userId)).get();
  }

  #passwordOf(userId: string) {
    return this.people.db
      .select({ password: accounts.password })
      .from(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.providerId, PASSWORD)))
      .get()?.password;
  }

  #savePassword(userId: string, password: string) {
    const { db } = this.people;
    const now = new Date();
    const mine = and(eq(accounts.userId, userId), eq(accounts.providerId, PASSWORD));
    db.transaction(transaction => {
      transaction.delete(accounts).where(mine).run();
      transaction
        .insert(accounts)
        .values({
          id: randomUUID(),
          userId,
          accountId: userId,
          providerId: PASSWORD,
          password,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    });
  }
}
