// Who may come in: the addresses that are allowed, everybody who has signed in with one of them, and the tablets on their walls.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { and, asc, eq, gte, sql } from 'drizzle-orm';
import type { State } from '../../../shared/types.ts';
import type { Db } from '../../core/db.ts';
import { accounts, sessions, spend, users, walls, wallUsers } from '../../core/schema.ts';
import { Fail, type Store } from '../../core/store.ts';
import { as, me, OWNER } from '../../core/user.ts';

const DAY = 864e5;
const YEAR = 365 * DAY;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const WALL = 'dresser_wall';
export const plainMail = (e: string) => e.trim().toLowerCase();
/** Gmail ignores dots in front of the @ and has two names for its domain, so these reach one and the same account. */
const mailbox = (e: string) =>
  plainMail(e).replace(
    /^(.+)@(?:gmail|googlemail)\.com$/,
    (_, n: string) => n.replaceAll('.', '') + '@gmail.com',
  );
/** The address of the one who runs the server. It is always allowed and cannot be taken away from inside the app, so nobody can lock themselves out. */
export const ownerMail = () => plainMail(process.env.OWNER_EMAIL ?? '');
/** Everybody who may sign in, from the settings of the server: OWNER_EMAIL and ALLOWED_EMAILS, separated by commas. */
export const allMails = () =>
  [ownerMail(), ...(process.env.ALLOWED_EMAILS ?? '').split(/[\s,;]+/).map(plainMail)].filter(
    (e, i, l) => e.includes('@') && l.indexOf(e) === i,
  );
export interface Wall {
  hash: string;
  userId: string;
  tablet: string;
}

export class People {
  db: Db;
  store: Store;
  #codes = new Map<string, { user: string; until: number; left: number }>();
  constructor(db: Db, store: Store) {
    this.db = db;
    this.store = store;
    this.#owner();
    this.#gone();
  }
  /** The owner is there from the start, so that everything has somebody to belong to. A new OWNER_EMAIL hands the wardrobe to that address and shuts out the old one. */
  #owner() {
    const now = new Date();
    const want = ownerMail();
    const is = this.db.select().from(users).where(eq(users.id, OWNER)).get();
    const email = want || is?.email || 'nobody@dresser.invalid';
    if (is?.email === email) {
      return;
    }
    if (this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).get()) {
      throw new Error(
        'OWNER_EMAIL belongs to somebody who already has a wardrobe of their own here. Take that address off the list first, or use another one.',
      );
    }
    if (!is) {
      this.db
        .insert(users)
        .values({ id: OWNER, name: '', email, emailVerified: true, createdAt: now, updatedAt: now })
        .run();
    } else {
      this.db
        .update(users)
        .set({ email, emailVerified: true, updatedAt: now })
        .where(eq(users.id, OWNER))
        .run();
      this.db.delete(accounts).where(eq(accounts.userId, OWNER)).run();
      this.db.delete(sessions).where(eq(sessions.userId, OWNER)).run();
    }
  }

  /* ---- who may come in ---- */
  allowed(email: string) {
    return allMails().includes(plainMail(email));
  }
  /** The address as it was entered here, when Google writes the same mailbox another way. */
  listed(email: string) {
    const box = mailbox(email);
    return allMails().find(e => mailbox(e) === box) ?? plainMail(email);
  }
  /** Whoever was taken off the list since the last start: signed out, also on tablets. Their wardrobe stays, for when they are let in again. */
  #gone() {
    for (const u of this.all()) {
      if (u.id !== OWNER && !this.allowed(u.email)) {
        this.db.delete(sessions).where(eq(sessions.userId, u.id)).run();
        for (const h of this.paired(u.id)) {
          this.unpair(h, u.id);
        }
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
  #start: (() => unknown)[] = [];
  /** Does something for everybody, now and whenever somebody new comes in. For what each wardrobe needs at the start. */
  forAll(fn: () => unknown) {
    this.#start.push(fn);
    this.each(fn);
  }
  each(fn: () => unknown) {
    for (const u of this.all()) {
      as(u.id, fn);
    }
  }
  joined(user: string) {
    this.#greet(user);
    as(user, () => {
      for (const fn of this.#start) {
        fn();
      }
    });
  }
  /** The owner is there before Google has said a name, so it is filled in at the first sign-in. */
  called(email: string, name: string) {
    const u = this.db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.email, plainMail(email)))
      .get();
    if (!u || u.name || !name) {
      return;
    }
    this.db.update(users).set({ name }).where(eq(users.id, u.id)).run();
    this.#greet(u.id);
  }
  #greet(user: string) {
    const n = this.all().find(u => u.id === user)?.name;
    if (n) {
      as(user, () => {
        if (!this.store.settings().name) {
          this.store.change(() => this.store.setSettings({ name: n.split(' ')[0] }));
        }
      });
    }
  }

  /* ---- tablets: one can hang there for several people ---- */
  /** The tablet that sent this request, and whose wall it shows. */
  tablet(req: IncomingMessage): Wall | null {
    const t = /(?:^|;)\s*dresser_wall=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    if (!t) {
      return null;
    }
    const now = Date.now();
    const w = this.db
      .select({
        hash: walls.hash,
        userId: walls.userId,
        tablet: wallUsers.tablet,
        seen: walls.seen,
      })
      .from(walls)
      .innerJoin(wallUsers, and(eq(wallUsers.hash, walls.hash), eq(wallUsers.userId, walls.userId)))
      .where(and(eq(walls.hash, sha(t)), gte(walls.expires, now)))
      .get();
    if (!w) {
      return null;
    }
    if (now - w.seen > 6e5) {
      this.db.update(walls).set({ seen: now }).where(eq(walls.hash, w.hash)).run();
      for (const x of this.wall(w.hash)) {
        as(x.userId, () => {
          const t = this.store.get('tablet', x.tablet);
          if (t) {
            this.store.put('tablet', { ...t, seen: now });
          }
        });
      }
    }
    return w;
  }
  wall(hash: string) {
    return this.db
      .select({ userId: wallUsers.userId, tablet: wallUsers.tablet, name: users.name })
      .from(wallUsers)
      .innerJoin(users, eq(users.id, wallUsers.userId))
      .where(eq(wallUsers.hash, hash))
      .orderBy(asc(users.createdAt))
      .all();
  }
  hang(user: string, tablet: string) {
    const t = randomBytes(32).toString('base64url');
    const now = Date.now();
    this.db
      .insert(walls)
      .values({ hash: sha(t), userId: user, created: now, seen: now, expires: now + YEAR })
      .run();
    this.db
      .insert(wallUsers)
      .values({ hash: sha(t), userId: user, tablet })
      .run();
    return { token: t, age: YEAR / 1000 };
  }
  pair(hash: string, user: string, tablet: string) {
    this.db
      .insert(wallUsers)
      .values({ hash, userId: user, tablet })
      .onConflictDoUpdate({ target: [wallUsers.hash, wallUsers.userId], set: { tablet } })
      .run();
    this.show(hash, user);
  }
  show(hash: string, user: string) {
    if (!this.wall(hash).some(w => w.userId === user)) {
      throw new Fail(404, 'not_found', 'That person is not on this tablet.');
    }
    this.db.update(walls).set({ userId: user }).where(eq(walls.hash, hash)).run();
  }
  /** Off this tablet for one person. It goes on with the others, and the last one ends it. */
  unpair(hash: string, user: string) {
    this.db
      .delete(wallUsers)
      .where(and(eq(wallUsers.hash, hash), eq(wallUsers.userId, user)))
      .run();
    const next = this.wall(hash)[0];
    const now = this.db.select({ u: walls.userId }).from(walls).where(eq(walls.hash, hash)).get();
    if (!next) {
      this.db.delete(walls).where(eq(walls.hash, hash)).run();
    } else if (now?.u === user) {
      this.show(hash, next.userId);
    }
  }
  paired(user: string, tablet?: string) {
    return this.db
      .select({ hash: wallUsers.hash })
      .from(wallUsers)
      .where(and(eq(wallUsers.userId, user), tablet ? eq(wallUsers.tablet, tablet) : undefined))
      .all()
      .map(w => w.hash);
  }
  leave(hash: string) {
    this.db.delete(walls).where(eq(walls.hash, hash)).run();
  }
  /** These tablets show other names now. */
  told(hashes: string[]) {
    for (const u of new Set(hashes.flatMap(h => this.wall(h).map(w => w.userId)))) {
      as(u, () => this.store.nudge());
    }
  }
  /** Six digits are few, so a code is gone after this many wrong ones, from wherever they come. */
  code(user = me()) {
    const now = Date.now();
    for (const [k, c] of this.#codes) {
      if (c.until < now) {
        this.#codes.delete(k);
      }
    }
    let c: string;
    do {
      c = String(randomInt(100000, 1000000));
    } while (this.#codes.has(c));
    this.#codes.set(c, { user, until: now + 6e5, left: 20 });
    return c;
  }
  claim(code: string) {
    const c = this.#codes.get(code);
    if (!c || c.until < Date.now()) {
      for (const [k, x] of this.#codes) {
        if (--x.left <= 0) {
          this.#codes.delete(k);
        }
      }
      throw new Fail(403, 'bad_code', 'That code is wrong or has run out. Make a new one.');
    }
    this.#codes.delete(code);
    return c.user;
  }

  /** What a button on the tablet calls somebody: the name from their settings, else the one from Google, else the start of their address. */
  short(user: string) {
    const u = this.db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, user))
      .get();
    return (
      as(user, () => this.store.settings().name) ||
      u?.name.split(' ')[0] ||
      u?.email.split('@')[0] ||
      '?'
    );
  }
  /** What a screen may know: who it belongs to, and on a tablet whose walls it can show. */
  view(wall?: string): Pick<State, 'who' | 'me' | 'wall'> {
    const who = me();
    if (wall) {
      const all = this.wall(wall);
      return {
        who,
        ...((all.length > 1 || this.all().length > 1) /* somebody could be added */ && {
          wall: all.map(w => ({ id: w.userId, name: this.short(w.userId), on: w.userId === who })),
        }),
      };
    }
    const u = this.db
      .select({ name: users.name, email: users.email, image: users.image })
      .from(users)
      .where(eq(users.id, who))
      .get();
    return { who, me: { name: u?.name ?? '', email: u?.email ?? '', admin: who === OWNER } };
  }
  /** What everybody together has cost. */
  spent(since: number) {
    return this.db
      .select({ s: sql<number>`coalesce(sum(${spend.usd}),0)` })
      .from(spend)
      .where(gte(spend.at, since))
      .get()!.s;
  }
}
