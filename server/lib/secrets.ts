// Mail passwords and other private connections of each person, encrypted at rest with a key kept outside the database (DRESSER_SECRET, or a file created on first start).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Store } from '../store.ts';
/** Keys for AI are not among them: those come from the environment, see lib/models.ts. */
export type SecretName = 'mail' | 'calendar' | 'vapid' | 'ntfy';
/** DRESSER_SECRET, or a file that is made at the first start. */
function master(dir: string) {
  const env = process.env.DRESSER_SECRET;
  if (env) {
    return env;
  }
  const f = join(dir, 'secret.key');
  mkdirSync(dir, { recursive: true });
  if (!existsSync(f)) {
    writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return readFileSync(f, 'utf8').trim();
}
/** What Better Auth signs cookies and encrypts tokens with. */
export const authSecret = (dir: string) =>
  createHash('sha256')
    .update('dresser-auth:' + master(dir))
    .digest('hex');
export class Secrets {
  #key: Buffer;
  store: Store;
  constructor(store: Store, dir: string) {
    this.store = store;
    this.#key = createHash('sha256')
      .update('dresser:' + master(dir))
      .digest();
  }
  get(name: SecretName): string | null {
    const v = this.store.kv<string>('secret:' + name);
    if (!v) {
      return null;
    }
    try {
      const b = Buffer.from(v, 'base64');
      const d = createDecipheriv('aes-256-gcm', this.#key, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
    } catch {
      return null;
    }
  }
  json<T>(name: SecretName): T | null {
    const v = this.get(name);
    try {
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  }
  set(name: SecretName, value: string | null) {
    if (!value) {
      return this.store.setKv('secret:' + name, null);
    }
    const iv = randomBytes(12);
    const c = createCipheriv('aes-256-gcm', this.#key, iv);
    const body = Buffer.concat([c.update(value, 'utf8'), c.final()]);
    this.store.setKv(
      'secret:' + name,
      Buffer.concat([iv, c.getAuthTag(), body]).toString('base64'),
    );
  }
  has(name: SecretName) {
    return !!this.get(name);
  }
}
