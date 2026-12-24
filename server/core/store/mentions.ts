import { and, eq, gt, inArray, notLike } from 'drizzle-orm';
import type { Db } from '../db.ts';
import { type AnyTable, jobs, TABLES, undo, values, wearLog } from '../schema.ts';
import { me } from '../user.ts';

/** A minute longer than something can be undone. */
const UNDO_COUNTS_FOR = 11 * 60_000;

/** Everything of this person that can mention a picture, as one text: things, days worn, settings, work that waits (except these kinds of job), and what undo can still bring back. */
export function mentionsIn(db: Db, exceptJobs: string[], now: number) {
  const user = me();
  const things = Object.values(TABLES).map(each => {
    const table = each as AnyTable;
    return db.select().from(table).where(eq(table.userId, user)).all();
  });
  const daysWorn = db.select().from(wearLog).where(eq(wearLog.userId, user)).all();
  const openJobs = db
    .select()
    .from(jobs)
    .where(and(eq(jobs.userId, user), inArray(jobs.state, ['queued', 'running'])))
    .all()
    .filter(job => !exceptJobs.includes(job.kind));
  const singleValues = db
    .select({ text: values.value })
    .from(values)
    .where(and(eq(values.userId, user), notLike(values.key, 'secret:%')))
    .all();
  const undoable = db
    .select({ text: undo.data })
    .from(undo)
    .where(and(eq(undo.userId, user), gt(undo.at, now - UNDO_COUNTS_FOR)))
    .all();
  return JSON.stringify([...things, daysWorn, openJobs]) + joined(singleValues) + joined(undoable);
}

const joined = (rows: { text: string }[]) => rows.map(row => row.text).join();
