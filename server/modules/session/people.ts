// Who is here: the owner, everybody else who may come in, and what a screen may know about them.

import { randomBytes } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import type { State } from '../../../shared/types.ts';
import type { Db } from '../../core/db.ts';
import {
  accounts,
  sessions,
  shareKeys,
  users,
  values,
  verifications,
  walls,
} from '../../core/schema.ts';
import type { Store } from '../../core/store.ts';
import { as, me, OWNER } from '../../core/user.ts';
import { ownerMail, plainMail } from './addresses.ts';
import { sha256 } from './hash.ts';
import { isLocal, NOBODY } from './local-names.ts';
import { LocalPeople } from './local-people.ts';
import { mayEnter } from './may-enter.ts';
import { PairingCodes } from './pairing-codes.ts';
import { Tablets } from './tablets.ts';
import { type SignInWay, signInWay } from './way.ts';

// The key that lets the Shortcut on an iPhone add things. It opens one route, which can only add (modules/share), so whoever finds it sees nothing.

class ShareKeys {
  db: Db;
  constructor(db: Db) {
    this.db = db;
  }

  /** Makes a new one, and the one before stops working. Only its hash is stored, so this is the only time it can be read. */
  create(userId: string): string {
    const key = randomBytes(24).toString('base64url');
    const row = { hash: sha256(key), created: Date.now(), used: null };
    this.db
      .insert(shareKeys)
      .values({ userId, ...row })
      .onConflictDoUpdate({ target: shareKeys.userId, set: row })
      .run();
    return key;
  }

  /** Whose key it is. Nobody's once they may no longer come in. */
  ownerOf(key: string): string | null {
    const found = this.db
      .select({ userId: shareKeys.userId, email: users.email })
      .from(shareKeys)
      .innerJoin(users, eq(users.id, shareKeys.userId))
      .where(eq(shareKeys.hash, sha256(key)))
      .get();
    return found && mayEnter(this.db, { id: found.userId, email: found.email })
      ? found.userId
      : null;
  }

  markUsed(userId: string) {
    this.db.update(shareKeys).set({ used: Date.now() }).where(eq(shareKeys.userId, userId)).run();
  }

  /** What a person may see of theirs: that there is one, and when it was last used. */
  view(userId: string) {
    const row = this.db
      .select({ created: shareKeys.created, used: shareKeys.used })
      .from(shareKeys)
      .where(eq(shareKeys.userId, userId))
      .get();
    return row ?? null;
  }

  remove(userId: string) {
    this.db.delete(shareKeys).where(eq(shareKeys.userId, userId)).run();
  }
}

/** Kept with the owner: how people got in when the server last started. */
const LAST_WAY = 'sign-in:way';

const firstName = (name?: string) => name?.split(' ')[0];

export class People {
  db: Db;
  store: Store;
  tablets: Tablets;
  codes = new PairingCodes();
  shareKeys: ShareKeys;
  local = new LocalPeople(this);
  #startSteps: (() => unknown)[] = [];

  constructor(db: Db, store: Store) {
    this.db = db;
    this.store = store;
    this.tablets = new Tablets(db, store);
    this.shareKeys = new ShareKeys(db);
    this.#ensureOwner();
    this.#closeOpenDoor();
    this.#signOutUnlisted();
  }

  /** The owner is there from the start, so that everything has somebody to belong to. A new OWNER_EMAIL hands the wardrobe to that address and shuts out the old one. */
  #ensureOwner() {
    const now = new Date();
    const owner = this.db.select().from(users).where(eq(users.id, OWNER)).get();
    // the address in the settings is for Google. Without Google the owner makes themselves known in the app
    const listed = signInWay() === 'google' ? ownerMail() : '';
    const email = listed || owner?.email || NOBODY;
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

  /** Without a sign-in anybody could enter as anybody. Once there is one again, whoever came in that way has to show who they are. */
  #closeOpenDoor() {
    const way = signInWay();
    const before = as(OWNER, () => this.store.kv<SignInWay>(LAST_WAY)) ?? 'google';
    if (before === way) {
      return;
    }
    if (before === 'none') {
      for (const table of [sessions, walls, shareKeys, verifications]) {
        this.db.delete(table).run();
      }
    }
    as(OWNER, () => this.store.setKv(LAST_WAY, way));
  }

  /** Whoever was taken off the list since the last start. Their wardrobe stays, for when they are let in again. */
  #signOutUnlisted() {
    for (const user of this.all()) {
      if (user.id !== OWNER && !mayEnter(this.db, user)) {
        this.shutOut(user.id);
      }
    }
  }

  endSessions(userId: string) {
    this.db.delete(sessions).where(eq(sessions.userId, userId)).run();
  }

  /** Signed out everywhere, also on tablets. */
  shutOut(userId: string) {
    this.endSessions(userId);
    this.shareKeys.remove(userId);
    for (const hash of this.tablets.hashesOf(userId)) {
      this.tablets.removePerson(hash, userId);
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

  /** What a button calls somebody: the name from their settings, else the one they came with, else the start of their address. */
  shortName(userId: string): string {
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
        name: this.shortName(userId),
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
    const email = user?.email ?? '';
    const way = signInWay();
    return {
      who,
      me: {
        name: user?.name ?? '',
        email: isLocal(email) ? '' : email,
        admin: who === OWNER,
        ...(way !== 'google' && { way }),
      },
    };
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
}
