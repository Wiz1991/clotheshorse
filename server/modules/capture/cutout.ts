// Real pixels of the garment, background removed, on a transparent 1000 x 1200 canvas with the same margins for every item.
// The work is done in a child process: it blocks for seconds, needs about 1.3 GB while it runs, and gives all of it back when it is closed after five idle minutes.
// If that process dies (too little memory) or the model is not installed, a plain flood fill takes over, and the answer says so.

import { type ChildProcess, fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { Ask, Reply } from './cutout/helper-process.ts';
import type { Cutout } from './cutout/render.ts';
import type { Found, Want } from './cutout/work.ts';

const HELPER = fileURLToPath(new URL('./cutout/helper-process.ts', import.meta.url));
const IDLE = 5 * 60_000;
/** The helper is stopped when one photo takes longer than this. */
const LIMIT = 90_000;
const MOST_TRIES = 3;

interface Waiting {
  resolve: (answer: any) => void;
  reject: (error: Error) => void;
}

/** The helper went away before it answered, so asking again may help. */
const markCrashed = (error: Error) => Object.assign(error, { crashed: true });
const isCrash = (error: unknown) => !!(error as { crashed?: boolean } | null)?.crashed;

let helper: ChildProcess | undefined;
let idle: NodeJS.Timeout | undefined;
let lastId = 0;
let crashes = 0;
const waiting = new Map<number, Waiting>();

/** The garment on a clear 1000 x 1200 canvas. Throws when nothing in the picture can be told apart. */
export async function cutout(photo: Buffer): Promise<Cutout> {
  const made = await send<Cutout>(photo, 'cut');
  return { ...made, image: Buffer.from(made.image) };
}
/** Only where the garment is, after one look. Makes a cut-out of the same photo faster afterwards. */
export const locate = (photo: Buffer): Promise<Found> => send<Found>(photo, 'find');

export function stopCutout() {
  clearTimeout(idle);
  const stopped = helper;
  helper = undefined;
  stopped?.kill('SIGKILL');
  rejectAll(new Error('Stopped.'));
}

/** A crash is tried again, the last time without the model, which needs far less memory. */
async function send<Answer>(photo: Buffer, want: Want): Promise<Answer> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await askHelper<Answer>(photo, want);
    } catch (error) {
      if (!isCrash(error) || attempt === MOST_TRIES) {
        throw error;
      }
      if (attempt === MOST_TRIES - 1) {
        helper?.kill('SIGKILL');
        helper = startHelper({ plain: true });
      }
    }
  }
}

async function askHelper<Answer>(photo: Buffer, want: Want): Promise<Answer> {
  clearTimeout(idle);
  helper ??= startHelper({ plain: crashes > 1 });
  const current = helper;
  current.ref();
  current.channel?.ref();
  const id = ++lastId;
  let tooLate: NodeJS.Timeout | undefined;
  try {
    return await new Promise<Answer>((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      tooLate = setTimeout(() => {
        if (waiting.has(id)) {
          helper?.kill('SIGKILL');
        }
      }, LIMIT);
      current.send({ id, photo, want } satisfies Ask, error => {
        if (error) {
          waiting.delete(id);
          reject(markCrashed(error));
        }
      });
    });
  } finally {
    clearTimeout(tooLate);
  }
}

function startHelper({ plain }: { plain: boolean }): ChildProcess {
  const started = fork(HELPER, [], {
    env: helperEnvironment(plain),
    execArgv: [],
    serialization: 'advanced',
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  });
  started.on('message', takeReply);
  started.on('error', () => started.kill());
  started.on('exit', () => {
    if (helper === started) {
      helper = undefined;
      onCrash();
    }
  });
  return started;
}

/** Only what the helper needs is passed on, and no keys. */
function helperEnvironment(plain: boolean) {
  const env: Record<string, string> = {};
  for (const name of ['PATH', 'HOME', 'TMPDIR', 'MODELS_DIR', 'DATA_DIR', 'LD_LIBRARY_PATH']) {
    const value = process.env[name];
    if (value) {
      env[name] = value;
    }
  }
  return {
    ...env,
    ...(plain && { DRESSER_CUTOUT: 'plain' }),
    // the runtime reports usage to its maker unless told not to
    ORT_DISABLE_TELEMETRY: '1',
    // these make Linux hand large blocks back at once
    MALLOC_ARENA_MAX: '2',
    MALLOC_MMAP_THRESHOLD_: '1048576',
    MALLOC_TRIM_THRESHOLD_: '1048576',
  };
}

function takeReply({ id, ok, error }: Reply) {
  const asker = waiting.get(id);
  waiting.delete(id);
  if (error) {
    asker?.reject(new Error(error));
  } else {
    asker?.resolve(ok);
  }
  rest();
}

function onCrash() {
  if (!waiting.size) {
    return;
  }
  crashes++;
  rejectAll(
    markCrashed(
      new Error(
        'The picture could not be processed: the helper stopped, probably because the server ran out of memory.',
      ),
    ),
  );
}

function rejectAll(error: Error) {
  const askers = [...waiting.values()];
  waiting.clear();
  for (const { reject } of askers) {
    reject(error);
  }
}

/** Let the program end when nothing is being worked on, and close the helper after a while. */
function rest() {
  clearTimeout(idle);
  if (waiting.size) {
    return;
  }
  helper?.unref();
  helper?.channel?.unref();
  idle = setTimeout(stopCutout, IDLE).unref();
}
