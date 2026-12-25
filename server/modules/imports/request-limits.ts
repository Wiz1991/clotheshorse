import { limited } from '../../core/route-options.ts';

/** For requests that open pages or start work. */
export const LIMITED = limited(60);
/** For requests that try a password. */
export const STRICTLY_LIMITED = limited(10);
