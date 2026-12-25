// Who is here: the owner, everybody who has signed in with an address that is allowed, and what a screen may know about them.
import { asc, eq, gte, sql } from 'drizzle-orm';
import type { State } from '../../../shared/types.ts';
import type { Db } from '../../core/db.ts';
import { accounts, sessions, spend, users, values } from '../../core/schema.ts';
import type { Store } from '../../core/store.ts';
import { as, me, OWNER } from '../../core/user.ts';
import { isAllowed, ownerMail, plainMail } from './addresses.ts';
import { PairingCodes } from './pairing-codes.ts';
import { ShareKeys } from './share-keys.ts';
import { Tablets } from './tablets.ts';

const firstName = (name?: string) => name?.split(' ')[0];

export class People {
  db: Db;
  store: Store;
  tablets: Tablets;
  codes = new PairingCodes();
  shareKeys: ShareKeys;
  #startSteps: (() => unknown)[] = [];

  constructor(db: Db, store: Store) {
    this.db = db;
    this.store = store;
    this.tablets = new Tablets(db, store);
    this.shareKeys = new ShareKeys(db);
    this.#ensureOwner();
    this.#signOutUnlisted();
  }

  /** The owner is there from the start, so that everything has somebody to belong to. A new OWNER_EMAIL hands the wardrobe to that address and shuts out the old one. */
  #ensureOwner() {
    const now = new Date();
    const owner = this.db.select().from(users).where(eq(users.id, OWNER)).get();
    const email = ownerMail() || owner?.email || 'nobody@dresser.invalid';
    if (owner?.email === email) {
      return;
    }
    if (this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).get()) {
      throw new Error(
        'OWNER_EMAIL belongs to somebody who already has a wardrobe of their own here. Take that address off the list first, or use another one.',
      );
    }
    if (!owner) {
      this.db
        .insert(users)
        .values({ id: OWNER, name: '', email, emailVerified: true, createdAt: now, updatedAt: now })
        .run();
      return;
    }
    this.db
      .update(users)
      .set({ email, emailVerified: true, updatedAt: now })
      .where(eq(users.id, OWNER))
      .run();
    this.db.delete(accounts).where(eq(accounts.userId, OWNER)).run();
    this.db.delete(sessions).where(eq(sessions.userId, OWNER)).run();
    this.shareKeys.remove(OWNER);
  }

  /** Whoever was taken off the list since the last start: signed out, also on tablets. Their wardrobe stays, for when they are let in again. */
  #signOutUnlisted() {
    for (const user of this.all()) {
      if (user.id === OWNER || isAllowed(user.email)) {
        continue;
      }
      this.db.delete(sessions).where(eq(sessions.userId, user.id)).run();
      this.shareKeys.remove(user.id);
      for (const hash of this.tablets.hashesOf(user.id)) {
        this.tablets.removePerson(hash, user.id);
      }
    }
  }

  all() {
    return this.db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .orderBy(asc(users.createdAt))
      .all();
  }

  /** Does something for everybody, now and whenever somebody new comes in. For what each wardrobe needs at the start. */
  forAll(step: () => unknown) {
    this.#startSteps.push(step);
    for (const user of this.all()) {
      as(user.id, step);
    }
  }

  /** Prepares the wardrobe of somebody who signed in for the first time. */
  welcome(userId: string) {
    this.#fillInSettingsName(userId);
    as(userId, () => {
      for (const step of this.#startSteps) {
        step();
      }
    });
  }

  /** The owner is there before Google has said a name, so it is filled in at the first sign-in. */
  fillInName(email: string, name: string) {
    const user = this.db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.email, plainMail(email)))
      .get();
    if (!user || user.name || !name) {
      return;
    }
    this.db.update(users).set({ name }).where(eq(users.id, user.id)).run();
    this.#fillInSettingsName(user.id);
  }

  #fillInSettingsName(userId: string) {
    const name = this.all().find(user => user.id === userId)?.name;
    if (!name) {
      return;
    }
    as(userId, () => {
      if (!this.store.settings().name) {
        this.store.change(() => this.store.setSettings({ name: firstName(name) }));
      }
    });
  }

  /** What a button on the tablet calls somebody: the name from their settings, else the one from Google, else the start of their address. */
  #shortName(userId: string): string {
    const user = this.db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .get();
    return (
      as(userId, () => this.store.settings().name) ||
      firstName(user?.name) ||
      user?.email.split('@')[0] ||
      '?'
    );
  }

  /** What a screen may know: who it belongs to, and on a tablet (given by its hash) whose walls it can show. */
  view(tabletHash?: string): Pick<State, 'who' | 'me' | 'wall'> {
    return tabletHash ? this.#tabletView(tabletHash) : this.#personView();
  }

  #tabletView(hash: string): Pick<State, 'who' | 'wall'> {
    const who = me();
    const onTablet = this.tablets.peopleOn(hash);
    const canSomebodyBeAdded = this.all().length > 1;
    if (onTablet.length <= 1 && !canSomebodyBeAdded) {
      return { who };
    }
    return {
      who,
      wall: onTablet.map(({ userId }) => ({
        id: userId,
        name: this.#shortName(userId),
        on: userId === who,
      })),
    };
  }

  #personView(): Pick<State, 'who' | 'me'> {
    const who = me();
    const user = this.db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, who))
      .get();
    return { who, me: { name: user?.name ?? '', email: user?.email ?? '', admin: who === OWNER } };
  }

  /** What is kept under this key, of everybody who has it. */
  stored<T>(key: string): T[] {
    return this.db
      .select({ value: values.value })
      .from(values)
      .where(eq(values.key, key))
      .all()
      .map(({ value }) => JSON.parse(value) as T);
  }

  /** What everybody together has cost. */
  spent(since: number): number {
    return this.db
      .select({ total: sql<number>`coalesce(sum(${spend.usd}),0)` })
      .from(spend)
      .where(gte(spend.at, since))
      .get()!.total;
  }
}
