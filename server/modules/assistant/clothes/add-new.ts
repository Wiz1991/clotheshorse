import { webUrl } from '../../../core/safe-fetch.ts';
import { newDraft } from '../../imports/intake/drafts.ts';
import { linkIn } from '../../imports/intake/shared-link.ts';
import type { Turn } from '../turn.ts';

/** Something new goes the way every new thing goes: looked up in the background, then shown before it is in the wardrobe. */
export function addNew(turn: Turn, words: string) {
  const link = linkIn(words);
  if (link) {
    webUrl(link); // refuses an address that must not be opened
  }
  const from = link || words.length > 300 ? 'link' : 'code';
  const draft = newDraft(turn.r, { from, step: 'Starting' });
  turn.r.jobs.add('draft.link', { id: draft.id, text: words });
  turn.card({ kind: 'draft', id: draft.id });
}
