// A link, a code or a few words that somebody typed or shared, turned into a draft.
import { z } from 'zod';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { NOT_KEPT } from '../../../shared/logic.ts';
import type { Draft } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { changeDraft, newDraft } from './intake/drafts.ts';
import { linkIn } from './intake/shared-link.ts';
import { codeOf } from './product-code.ts';
import { LIMITED } from './request-limits.ts';

const LookupBody = z.object({
  text: z.string().trim().min(2, 'Type a link, a code or a few words.').max(60_000),
  draft: z.string().max(40).optional(),
});

export function lookupRoutes(dresser: Dresser) {
  dresser.app.post('/api/lookup', LIMITED, async request => {
    const { text, draft } = LookupBody.parse(request.body);
    return lookUp(dresser, text, draft);
  });
}

/** Starts looking for what the text stands for, in a new draft or once more in one that is there. */
export function lookUp(dresser: Dresser, text: string, draftId?: string) {
  const { store, jobs } = dresser;
  const link = linkIn(text);
  if (link) {
    webUrl(link);
  } else if (text.length < 300 && namesUnkept(text)) {
    throw new Fail(422, 'not_kept', NOT_KEPT);
  }
  const draft = draftId
    ? startAgain(dresser, store.need('draft', draftId))
    : startWith(dresser, text, !!link || text.length > 300);
  jobs.add('draft.link', { id: draft.id, text });
  return { ok: true, rev: store.rev(), data: draft };
}

const startAgain = (dresser: Dresser, { id, item, notes }: Draft) =>
  changeDraft(dresser, id, {
    state: 'working',
    step: 'Starting',
    error: undefined,
    // what the label left in doubt still is; what an earlier shop answered is not
    notes: item.photos?.label
      ? notes?.filter(note => !note.includes('does not let this server'))
      : undefined,
    candidates: undefined,
  })!;

function startWith(dresser: Dresser, text: string, isPage: boolean) {
  const code = isPage ? null : codeOf(text);
  return newDraft(dresser, {
    from: isPage ? 'link' : 'code',
    step: 'Starting',
    ...(code && { item: { code: code.code, src: { code: 'label' } } }),
  });
}
