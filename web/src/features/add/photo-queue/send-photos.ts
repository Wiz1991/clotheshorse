// Sending the photos, and then asking for a draft of the garment.
import type { Changed, Draft, State } from '../../../../../shared/types.ts';
import { ApiFail, api } from '../../../lib/api.ts';
import { BadPicture, prepareUpload } from '../../../lib/photo/index.ts';
import { deleteOriginal } from './browser-store.ts';
import { describeUnreadable } from './describe-problem.ts';
import {
  findGarment,
  listGarments,
  removeGarment,
  updateGarment,
  updatePhoto,
} from './garment-list.ts';
import {
  kindOf,
  listPhotos,
  listSlots,
  type QueuedGarment,
  type QueuedPhoto,
  SHOTS,
  type ShotKind,
} from './queue-types.ts';

const MOST_REQUESTS = 2;
const FIRST_WAIT = 2000;
const LONGEST_WAIT = 60_000;
const SENT_LIFETIME = 15_000;
/** The server keeps no more than this beside the first ones. */
const MOST_BESIDE = 12;
/** Signed out, too slow, too many: the same request may work later. */
const PASSING_REFUSALS = [401, 408, 429];

let requestCount = 0;
let failureCount = 0;
let retryTimer = 0;
/** Photos and garments that are being sent right now. */
const sendingIds = new Set<string>();

/** So that the next try comes soon again. */
export function forgetFailures() {
  failureCount = 0;
}

/** A refusal that trying again will not change: wrong file, too big. Everything else is worth another try. */
const isFinalRefusal = (error: unknown) =>
  error instanceof ApiFail &&
  error.status >= 400 &&
  error.status < 500 &&
  !PASSING_REFUSALS.includes(error.status);

function retryLater(garmentId: string, error: unknown) {
  const isOffline = (error as ApiFail).status === 0;
  updateGarment(garmentId, {
    error: isOffline ? 'Offline, will retry' : 'Server busy, will retry',
  });
  clearTimeout(retryTimer);
  retryTimer = window.setTimeout(
    sendWaiting,
    Math.min(LONGEST_WAIT, FIRST_WAIT * 2 ** failureCount++),
  );
}

function startRequest(id: string) {
  requestCount++;
  sendingIds.add(id);
}

function endRequest(id: string) {
  requestCount--;
  sendingIds.delete(id);
}

/** Starts whatever can be sent, two at a time. Safe to call at any moment. */
export function sendWaiting() {
  for (const garment of listGarments()) {
    if (requestCount >= MOST_REQUESTS) {
      return;
    }
    if (garment.draft || garment.stuck) {
      continue;
    }
    for (const slot of listSlots(garment)) {
      const photo = garment.shots[slot];
      const isWaiting = photo?.state === 'ready' && !sendingIds.has(photo.id);
      if (requestCount < MOST_REQUESTS && isWaiting) {
        sendPhoto(garment.id, kindOf(slot), photo);
      }
    }
    if (isReadyForDraft(garment)) {
      sendGarment(garment);
    }
  }
}

function isReadyForDraft(garment: QueuedGarment) {
  const photos = listPhotos(garment);
  const isAllSent = photos.length > 0 && photos.every(photo => photo.state === 'sent');
  return garment.closed && isAllSent && !sendingIds.has(garment.id);
}

async function uploadPhoto(kind: ShotKind, photo: QueuedPhoto) {
  const file = await prepareUpload(photo.file!);
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file, `${kind}.${file.type.split('/')[1] ?? 'jpg'}`);
  const answer = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return answer.data.id;
}

async function sendPhoto(garmentId: string, kind: ShotKind, photo: QueuedPhoto) {
  startRequest(photo.id);
  updatePhoto(garmentId, photo.id, { state: 'sending' });
  try {
    const media = await uploadPhoto(kind, photo);
    forgetFailures();
    updatePhoto(garmentId, photo.id, {
      state: 'sent',
      media,
      file: undefined,
      error: undefined,
    });
    deleteOriginal(photo.id);
    if (findGarment(garmentId)?.error) {
      updateGarment(garmentId, { error: undefined });
    }
  } catch (error) {
    if (isFinalRefusal(error) || error instanceof BadPicture) {
      const reason =
        error instanceof BadPicture ? describeUnreadable(error) : (error as Error).message;
      updatePhoto(garmentId, photo.id, { state: 'failed', error: reason });
    } else if (updatePhoto(garmentId, photo.id, { state: 'ready' })) {
      retryLater(garmentId, error);
      endRequest(photo.id);
      return;
    }
  }
  endRequest(photo.id);
  sendWaiting();
}

type SentPhotos = Partial<Record<ShotKind, string>> & { labelMore?: string[]; more?: string[] };

/** The first of each kind, and the others: more of the label is read with it, more of the rest is kept beside it. */
function listSent(garment: QueuedGarment): SentPhotos {
  const idsOf = (kinds: ShotKind[]) =>
    listSlots(garment, kinds)
      .filter(slot => slot !== kindOf(slot))
      .map(slot => garment.shots[slot]!.media!);
  const firsts = SHOTS.filter(kind => garment.shots[kind]);
  const labelMore = idsOf(['label']);
  const more = idsOf(['front', 'texture', 'back']);
  return {
    ...Object.fromEntries(firsts.map(kind => [kind, garment.shots[kind]!.media])),
    ...(labelMore.length && { labelMore }),
    ...(more.length && { more: more.slice(0, MOST_BESIDE) }),
  };
}

/** After a lost answer the draft may already be there: look before asking twice. */
async function findExistingDraft(photos: SentPhotos) {
  const { drafts } = await api<State>('GET', '/api/state');
  return drafts.find(({ item }) =>
    SHOTS.some(kind => photos[kind] && item.photos?.[kind] === photos[kind]),
  );
}

async function requestDraft(photos: SentPhotos) {
  const answer = await api<Changed<Draft>>('POST', '/api/drafts', { photos });
  return answer.data!;
}

async function sendGarment(garment: QueuedGarment) {
  startRequest(garment.id);
  const photos = listSent(garment);
  try {
    const existing = garment.error ? await findExistingDraft(photos) : undefined;
    const draft = existing ?? (await requestDraft(photos));
    forgetFailures();
    updateGarment(garment.id, { draft: draft.id, error: undefined });
    setTimeout(() => removeGarment(garment.id), SENT_LIFETIME);
  } catch (error) {
    if (!isFinalRefusal(error)) {
      endRequest(garment.id);
      retryLater(garment.id, error);
      return;
    }
    updateGarment(garment.id, { error: (error as Error).message, stuck: true });
  }
  endRequest(garment.id);
  sendWaiting();
}

/** Once the server lists the draft, the local copy is no longer needed. */
export function dropListed(drafts: Draft[]) {
  for (const garment of listGarments()) {
    if (garment.draft && drafts.some(draft => draft.id === garment.draft)) {
      removeGarment(garment.id);
    }
  }
}
