// The work in the background behind links, receipts and order emails.
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Fail } from '../../core/store.ts';
import { gmailAddress } from './gmail.ts';
import { runCut } from './intake/cut-job.ts';
import { changeDraft, failDraft } from './intake/drafts.ts';
import { liftDead, runLift } from './intake/lift-job.ts';
import { runLink } from './intake/link-job.ts';
import { runShop } from './intake/order-line-job.ts';
import { runReceipt } from './intake/receipt-job.ts';
import { forgetUploads, tidyInbox, tidyMedia } from './intake/uploads.ts';
import { mailDue, runScan } from './mail.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function importJobs(dresser: Dresser) {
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
  let isClosing = false;
  dresser.app.addHook('preClose', async () => {
    isClosing = true;
  });
  dresser.jobs.on('draft.lift', job => runLift(dresser, job, () => isClosing), {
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
