import { z } from 'zod';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';

export const mediaId = z.string().regex(/^m[\w-]{6,40}$/, 'Picture not found');

/** Throws when the picture is not stored here for this person. */
export function needPicture({ media }: Dresser, id: string) {
  if (!media.row(id)) {
    throw new Fail(404, 'not_found', 'Picture gone, take it again');
  }
}
