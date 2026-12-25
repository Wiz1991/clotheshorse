import { and, eq } from 'drizzle-orm';
import type { Db } from '../../core/db.ts';
import { values } from '../../core/schema.ts';
import { isAllowed } from './addresses.ts';
import { signInWay } from './way.ts';

/** Kept with somebody who was removed in the app. Their wardrobe stays, for when they are added again. */
export const REMOVED = 'sign-in:removed';

/** Whether somebody who has a wardrobe here may use it. With Google the list in the settings of the server decides, else whether they were removed in the app. */
export function mayEnter(db: Db, user: { id: string; email: string }): boolean {
  if (signInWay() === 'google') {
    return isAllowed(user.email);
  }
  const removed = db
    .select({ key: values.key })
    .from(values)
    .where(and(eq(values.userId, user.id), eq(values.key, REMOVED)))
    .get();
  return !removed;
}
