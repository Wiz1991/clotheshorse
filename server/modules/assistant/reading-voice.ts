// The voice that reads answers out, made on this server. In a process of its own, because it needs about 600 MB, which are given back when nobody has talked for five minutes.
import { type ChildProcess, fork } from 'node:child_process';
import { join } from 'node:path';
import type { Ask, Reply } from './reading-voice/helper-process.ts';
import { hasReadingVoice } from './reading-voice/model.ts';

const HELPER = join(import.meta.dirname, 'reading-voice', 'helper-process.ts');
const IDLE = 5 * 60_000;
/** For one sentence. The first one waits for the model as well. */
const LIMIT = 30_000;

let helper: ChildProcess | undefined;
let idle: NodeJS.Timeout | undefined;
/** The last sentence that waits or is being made. */
let line: Promise<unknown> = Promise.resolve();

/** Somebody is talking, so an answer will be read out soon. */
export function wakeReadingVoice() {
  if (hasReadingVoice()) {
    start();
  }
}

/** A WAV of these words, or null when nobody waits for it any more. One at a time: together they would only take longer. */
export function readOut(ask: Ask, isWanted: () => boolean): Promise<Uint8Array | null> {
  const sound = line.then(() => (isWanted() ? send(ask) : null));
  line = sound.catch(() => {});
  return sound;
}

function start() {
  clearTimeout(idle);
  idle = setTimeout(stop, IDLE).unref();
  helper ??= startHelper();
  return helper;
}

export function stop() {
  clearTimeout(idle);
  helper?.kill('SIGKILL');
  helper = undefined;
}

function send(ask: Ask): Promise<Uint8Array> {
  const asked = start();
  return new Promise((resolve, reject) => {
    const giveUp = () => {
      end();
      stop();
      reject(new Error('The voice stopped'));
    };
    const take = ({ sound, error }: Reply) => {
      end();
      if (sound) {
        resolve(sound);
      } else {
        // a model that could not be loaded is tried again
        stop();
        reject(new Error(error));
      }
    };
    const tooLate = setTimeout(giveUp, LIMIT);
    const end = () => {
      clearTimeout(tooLate);
      asked.off('message', take).off('exit', giveUp);
    };
    asked.on('message', take).on('exit', giveUp);
    asked.send(ask, error => error && giveUp());
  });
}

function startHelper() {
  const { PATH, HOME, TMPDIR, MODELS_DIR, DATA_DIR } = process.env;
  const started = fork(HELPER, [], {
    // no keys, and nothing is reported to the maker of the runtime
    env: { PATH, HOME, TMPDIR, MODELS_DIR, DATA_DIR, ORT_DISABLE_TELEMETRY: '1' },
    execArgv: [],
    serialization: 'advanced',
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  });
  const forget = () => {
    if (helper === started) {
      helper = undefined;
    }
  };
  started.on('error', forget).on('exit', forget);
  // it does not keep the server from stopping
  started.unref();
  started.channel?.unref();
  return started;
}

process.on('exit', () => helper?.kill('SIGKILL'));
