import { createHash } from 'node:crypto';

/** Tokens are stored like this, so that whoever reads the database cannot sign in with them. */
export const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
