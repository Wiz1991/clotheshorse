import { randomBytes } from 'node:crypto';

/** A new random id. The prefix shows a reader what it is for. */
export const id = (prefix = '') => prefix + randomBytes(9).toString('base64url');
