// Mail passwords and other private connections of each person, encrypted at rest with a key kept outside the database (DRESSER_SECRET, or a file created on first start).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Store } from './store.ts';

/** Keys for AI are not among them: those come from the environment, see ai/models.ts. */
export type SecretName = 'mail' | 'calendar' | 'vapid' | 'ntfy';

const CIPHER = 'aes-256-gcm';
/** What is stored: the IV, then the tag that shows whether something was changed, then the text. */
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** DRESSER_SECRET, or a file that is made at the first start. */
function masterSecret(dir: string) {
  const fromEnvironment = process.env.DRESSER_SECRET;
  if (fromEnvironment) {
    return fromEnvironment;
  }
  const file = join(dir, 'secret.key');
  mkdirSync(dir, { recursive: true });
  if (!existsSync(file)) {
    writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return readFileSync(file, 'utf8').trim();
}
/** A key of its own for each use. */
const deriveKey = (use: string, dir: string) =>
  createHash('sha256').update(`${use}:${masterSecret(dir)}`);
/** What Better Auth signs cookies and encrypts tokens with. */
export const authSecret = (dir: string) => deriveKey('dresser-auth', dir).digest('hex');

export class Secrets {
  #key: Buffer;
  store: Store;
  constructor(store: Store, dir: string) {
    this.store = store;
    this.#key = deriveKey('dresser', dir).digest();
  }
  /** The secret, or null when there is none or it cannot be read with this key. */
  get(name: SecretName): string | null {
    const stored = this.store.kv<string>('secret:' + name);
    if (!stored) {
      return null;
    }
    try {
      return this.#decrypt(stored);
    } catch {
      return null;
    }
  }
  json<T>(name: SecretName): T | null {
    const text = this.get(name);
    try {
      return text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }
  set(name: SecretName, value: string | null) {
    this.store.setKv('secret:' + name, value ? this.#encrypt(value) : null);
  }
  has(name: SecretName) {
    return !!this.get(name);
  }

  #encrypt(text: string) {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(CIPHER, this.#key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
  }
  #decrypt(stored: string) {
    const bytes = Buffer.from(stored, 'base64');
    const textStart = IV_BYTES + TAG_BYTES;
    const decipher = createDecipheriv(CIPHER, this.#key, bytes.subarray(0, IV_BYTES));
    decipher.setAuthTag(bytes.subarray(IV_BYTES, textStart));
    const text = Buffer.concat([decipher.update(bytes.subarray(textStart)), decipher.final()]);
    return text.toString('utf8');
  }
}
