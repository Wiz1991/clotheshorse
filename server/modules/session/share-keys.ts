// The key that lets the Shortcut on an iPhone add things. It opens one route, which can only add (modules/share), so whoever finds it sees nothing.
import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Db } from '../../core/db.ts';
import { shareKeys, users } from '../../core/schema.ts';
import { sha256 } from './hash.ts';
import { mayEnter } from './may-enter.ts';

export class ShareKeys {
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
