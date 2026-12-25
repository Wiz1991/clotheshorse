import { z } from 'zod';
import { limited } from '../../core/route-options.ts';
import { Fail } from '../../core/store.ts';
import type { Which } from './machine.ts';

const Query = z.object({ of: z.enum(['machine', 'dryer']).default('machine') });
/** With `?of=dryer` every route is about the dryer beside the washing machine. */
export const whichOf = ({ query }: { query: unknown }): Which => Query.parse(query ?? {}).of;

/** For routes that ask a model or start a reading. */
export const SLOW_ROUTE = limited(20, 10);

export const noMachine = () => new Fail(409, 'no_machine', 'Add the machine first');
