// The tablets on the walls. One can hang there for several people and shows the wall of one of them at a time.
import { randomBytes } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { and, asc, eq, gte } from 'drizzle-orm';
import type { Db } from '../../core/db.ts';
import { users, walls, wallUsers } from '../../core/schema.ts';
import { Fail, type Store } from '../../core/store.ts';
import { as } from '../../core/user.ts';
import { sha256 } from './hash.ts';

export const WALL_COOKIE = 'dresser_wall';
const YEAR = 365 * 864e5;
/** How old "last seen" may get before it is written again. */
const SEEN_EVERY = 10 * 60_000;

export interface Wall {
  hash: string;
  userId: string;
  tablet: string;
}

export class Tablets {
  db: Db;
  store: Store;
  constructor(db: Db, store: Store) {
    this.db = db;
    this.store = store;
  }

  /** The tablet that sent this request, and whose wall it shows. */
  from(request: IncomingMessage): Wall | null {
    const token = /(?:^|;)\s*dresser_wall=([\w-]+)/.exec(request.headers.cookie ?? '')?.[1];
    if (!token) {
      return null;
    }
    const now = Date.now();
    const wall = this.db
      .select({
        hash: walls.hash,
        userId: walls.userId,
        tablet: wallUsers.tablet,
        seen: walls.seen,
      })
      .from(walls)
      .innerJoin(wallUsers, and(eq(wallUsers.hash, walls.hash), eq(wallUsers.userId, walls.userId)))
      .where(and(eq(walls.hash, sha256(token)), gte(walls.expires, now)))
      .get();
    if (!wall) {
      return null;
    }
    if (now - wall.seen > SEEN_EVERY) {
      this.#markSeen(wall.hash, now);
    }
    return wall;
  }

  #markSeen(hash: string, now: number) {
    this.db.update(walls).set({ seen: now }).where(eq(walls.hash, hash)).run();
    for (const person of this.peopleOn(hash)) {
      as(person.userId, () => {
        const tablet = this.store.get('tablet', person.tablet);
        if (tablet) {
          this.store.put('tablet', { ...tablet, seen: now });
        }
      });
    }
  }

  /** Everybody this tablet is paired with, in the order they came to Dresser. */
  peopleOn(hash: string) {
    return this.db
      .select({ userId: wallUsers.userId, tablet: wallUsers.tablet, name: users.name })
      .from(wallUsers)
      .innerJoin(users, eq(users.id, wallUsers.userId))
      .where(eq(wallUsers.hash, hash))
      .orderBy(asc(users.createdAt))
      .all();
  }

  /** Lets in a tablet that was not paired with anybody. Gives the token for its cookie. */
  pairNew(userId: string, tablet: string) {
    const token = randomBytes(32).toString('base64url');
    const hash = sha256(token);
    const now = Date.now();
    this.db
      .insert(walls)
      .values({ hash, userId, created: now, seen: now, expires: now + YEAR })
      .run();
    this.db.insert(wallUsers).values({ hash, userId, tablet }).run();
    return { token, maxAge: YEAR / 1000 };
  }

  /** Adds a person to a tablet that is already paired, and shows their wall. */
  addPerson(hash: string, userId: string, tablet: string) {
    this.db
      .insert(wallUsers)
      .values({ hash, userId, tablet })
      .onConflictDoUpdate({ target: [wallUsers.hash, wallUsers.userId], set: { tablet } })
      .run();
    this.show(hash, userId);
  }

  show(hash: string, userId: string) {
    if (!this.peopleOn(hash).some(person => person.userId === userId)) {
      throw new Fail(404, 'not_found', 'That person is not on this tablet.');
    }
    this.db.update(walls).set({ userId }).where(eq(walls.hash, hash)).run();
  }

  /** Off this tablet for one person. It goes on with the others, and the last one ends it. */
  removePerson(hash: string, userId: string) {
    this.db
      .delete(wallUsers)
      .where(and(eq(wallUsers.hash, hash), eq(wallUsers.userId, userId)))
      .run();
    const next = this.peopleOn(hash)[0];
    const shown = this.db
      .select({ userId: walls.userId })
      .from(walls)
      .where(eq(walls.hash, hash))
      .get();
    if (!next) {
      this.signOut(hash);
    } else if (shown?.userId === userId) {
      this.show(hash, next.userId);
    }
  }

  /** The hashes of the tablets of this person, or of the one with this id. */
  hashesOf(userId: string, tablet?: string): string[] {
    return this.db
      .select({ hash: wallUsers.hash })
      .from(wallUsers)
      .where(and(eq(wallUsers.userId, userId), tablet ? eq(wallUsers.tablet, tablet) : undefined))
      .all()
      .map(row => row.hash);
  }

  signOut(hash: string) {
    this.db.delete(walls).where(eq(walls.hash, hash)).run();
  }

  /** These tablets show other names now, so everybody on them loads again. */
  refreshPeopleOn(hashes: string[]) {
    const userIds = hashes.flatMap(hash => this.peopleOn(hash).map(person => person.userId));
    for (const userId of new Set(userIds)) {
      as(userId, () => this.store.nudge());
    }
  }
}
