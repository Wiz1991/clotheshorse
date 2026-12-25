// Everything that comes from outside: shop links and codes, order emails, receipts, size charts.

import { cap } from '../../../shared/logic.ts';
import { type Item } from '../../../shared/types.ts';
import type { Module } from '../../core/context.ts';
import { type Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Fail } from '../../core/store.ts';
import { type GarmentColour } from '../capture/colour.ts';
import { shade } from '../capture/shade.ts';
import { gmailAddress } from './gmail.ts';
import { changeDraft, failDraft, READY } from './intake/drafts.ts';
import { liftDead, runLift } from './intake/lift-job.ts';
import { runLink } from './intake/link-job.ts';
import { runShop } from './intake/order-line-job.ts';
import { runReceipt } from './intake/receipt-job.ts';
import { forgetUploads, tidyInbox, tidyMedia } from './intake/uploads.ts';
import { lookupRoutes } from './lookup.routes.ts';
import { mailRoutes } from './mail.routes.ts';
import { mailDue, runScan } from './mail.ts';
import { cutShop } from './product/garment-pictures.ts';
import { receiptRoutes } from './receipts.routes.ts';
import { sizeChartRoutes } from './size-chart.routes.ts';

// The work in the background behind links, receipts and order emails.

// Job draft.cut: the garment without its background.

/** The draft may have become an item in the meantime. */
async function runCut(dresser: Dresser, { draft: draftId, shop }: { draft: string; shop: string }) {
  const { store, media } = dresser;
  if (!media.row(shop)) {
    changeDraft(dresser, draftId, READY);
    return;
  }
  const { cut, colour } = await cutShop(dresser, shop);
  const item = store.all('item').find(one => one.photos.shop === shop);
  if (store.get('draft', draftId)) {
    changeDraft(dresser, draftId, draft => ({
      ...(draft.state === 'working' ? READY : {}),
      item: withCutOut(draft.item, cut, colour),
    }));
  } else if (item && !item.photos.cut && cut) {
    store.change(() =>
      store.put('item', { ...withCutOut(item, cut, colour), updated: Date.now() }),
    );
  }
}

/** The item with its cut-out and what that shows of the colour. A colour that somebody named stays. */
function withCutOut<Some extends Partial<Item>>(
  item: Some,
  cut?: string,
  colour?: GarmentColour,
): Some {
  return {
    ...item,
    ...(cut && { photos: { ...item.photos, cut } }),
    ...(colour && coloursFrom(colour, item)),
  };
}

function coloursFrom(measured: GarmentColour, item: Partial<Item>): Partial<Item> {
  const isKnown = !!item.colour && item.src?.colour !== 'guess';
  const { hex, fits } = shade(isKnown ? item.colour : undefined, measured);
  const mayHavePattern = !item.pattern || item.pattern === 'plain';
  return {
    hex,
    ...(!isKnown && { colour: cap(measured.name), src: { ...item.src, colour: 'photo' } }),
    ...(fits && measured.pattern && mayHavePattern && { pattern: measured.pattern }),
  };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function importJobs(dresser: Dresser) {
  draftJobs(dresser);
  liftJob(dresser);
  mailJobs(dresser);
  dresser.jobs.every(6 * HOUR, () => tidyMedia(dresser), 10 * MINUTE);
  dresser.jobs.every(DAY, () => tidyInbox(dresser), 15 * MINUTE);
}

/** Only an AI that is down is worth another try. */
const asFinal = (error: unknown) =>
  error instanceof Fail && error.code !== 'ai_down' ? Object.assign(error, { final: true }) : error;

function draftJobs(dresser: Dresser) {
  const { jobs } = dresser;
  const giveUp = (draftId: string, error: string) => {
    const isForPeople = /^[A-Z].*[.]$/.test(error);
    failDraft(dresser, draftId, isForPeople ? error : 'This could not be finished. Try again.');
  };
  const goOnWithout = (draftId: string) => {
    changeDraft(dresser, draftId, { state: 'ready', step: undefined });
  };
  jobs.on(
    'draft.link',
    async job => {
      try {
        await runLink(dresser, job);
      } catch (error) {
        throw asFinal(error);
      }
    },
    { lane: 'net', tries: 3, dead: (job, error) => giveUp(job.id, error) },
  );
  jobs.on('draft.shop', job => runShop(dresser, job), {
    lane: 'net',
    tries: 2,
    dead: job => goOnWithout(job.id),
  });
  jobs.on('draft.cut', job => runCut(dresser, job), {
    lane: 'cpu',
    tries: 1,
    dead: job => goOnWithout(job.draft),
  });
  jobs.on('draft.receipt', job => runReceipt(dresser, job), {
    lane: 'ai',
    tries: 3,
    dead: (job, error) => {
      giveUp(job.id, error);
      forgetUploads(dresser, job.files).catch(problem => dresser.log.error(problem));
    },
  });
}

function liftJob(dresser: Dresser) {
  dresser.jobs.on('draft.lift', job => runLift(dresser, job), {
    lane: 'img',
    tries: 20,
    dead: job => liftDead(dresser, job),
  });
}

function mailJobs(dresser: Dresser) {
  const { jobs, store } = dresser;
  // its own lane: a first scan takes minutes and must not hold up a link
  jobs.on('mail.scan', job => runScan(dresser, job), { lane: 'mail', tries: 4 });
  jobs.every(
    HOUR,
    () => {
      if (mailDue(dresser)) {
        jobs.add('mail.scan', {}, { key: 'mail.scan' });
      }
    },
    1.5 * MINUTE,
  );
  // after somebody gave the permission: notes the address, then reads the last months
  jobs.on(
    'mail.gmail',
    async () => {
      const { emailAddress } = await gmailAddress(dresser);
      store.change(() => {
        store.setKv('mail:address', emailAddress);
      });
      mark(dresser, 'mail', 'on', 'Connected');
      jobs.clear('mail.scan');
      jobs.add('mail.scan', { quiet: true }, { key: 'mail.scan' });
    },
    {
      lane: 'mail',
      tries: 3,
      dead: (_job, error) => {
        mark(dresser, 'mail', 'error', error);
      },
    },
  );
}

export const imports: Module = dresser => {
  importJobs(dresser);
  lookupRoutes(dresser);
  receiptRoutes(dresser);
  mailRoutes(dresser);
  sizeChartRoutes(dresser);
};
