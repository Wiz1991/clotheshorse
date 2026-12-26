// The server listens: the sound is recorded here and sent there.
import { ApiFail, api } from '../../lib/api.ts';
import { getAssistant, updateAssistant } from './assistant-store.ts';
import { CUE_TIME, openSound, playCue } from './sound.ts';
import {
  MICROPHONE_BLOCKED,
  NO_MICROPHONE,
  NOTHING_HEARD,
  type SpeechEvents,
} from './speech-events.ts';

const QUIETEST_SPEECH = -55;
/** Speech is this much louder than the room, in dB. */
const ABOVE_ROOM = 12;
/** At the beginning a room counts as no louder than this: somebody may speak at once, and that is not the room. */
const LOUDEST_ROOM_AT_START = -45;
/** How fast the measure of the room rises again after a quiet moment, in dB each time. */
const ROOM_RISE = 0.02;
const LEAST_SPEECH = 4;
const LONGEST = 45_000;
const PAUSE_AT_END = 1600;
const WAIT_FOR_START = 7000;

/** When to stop: after a pause, once something was said. The room is measured all the time, so a fan or a street does not count as speech, and people do not have to hurry. */
export class SpeechDetector {
  #room = LOUDEST_ROOM_AT_START;
  #loudCount = 0;
  #lastLoudAt = 0;
  #startedAt = -1;

  /** `level`: loudness in dB, about -100 (nothing) to 0. */
  hear(level: number, now: number): 'wait' | 'speech' | 'end' | 'nothing' {
    if (this.#startedAt < 0) {
      this.#startedAt = now;
      this.#lastLoudAt = now;
    }
    // the quietest moment lately, which may slowly rise
    this.#room = Math.min(level, this.#room + ROOM_RISE);
    const isLoud = level > Math.max(QUIETEST_SPEECH, this.#room + ABOVE_ROOM);
    if (isLoud) {
      this.#loudCount += 1;
      this.#lastLoudAt = now;
    }
    const duration = now - this.#startedAt;
    if (duration > LONGEST) {
      return this.spoke ? 'end' : 'nothing';
    }
    if (this.spoke && now - this.#lastLoudAt > PAUSE_AT_END) {
      return 'end';
    }
    if (!this.spoke && duration > WAIT_FOR_START) {
      return 'nothing';
    }
    return isLoud ? 'speech' : 'wait';
  }

  get spoke() {
    return this.#loudCount > LEAST_SPEECH;
  }
}

/** iPhones record mp4, everybody else webm or ogg. */
const SOUND_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
const BITS_PER_SECOND = 32_000;
const MEASURE_EVERY = 50;
const SAMPLES = 1024;

const openMicrophone = () =>
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

const closeMicrophone = (microphone: MediaStream) =>
  microphone.getTracks().forEach(track => track.stop());

/** Measures how loud it is, in dB, about -100 (nothing) to 0. */
function createMeter(sound: AudioContext, microphone: MediaStream) {
  const analyser = sound.createAnalyser();
  analyser.fftSize = SAMPLES;
  const wave = new Float32Array(SAMPLES);
  sound.createMediaStreamSource(microphone).connect(analyser);
  return () => {
    analyser.getFloatTimeDomainData(wave);
    const power = wave.reduce((sum, sample) => sum + sample * sample, 0) / wave.length;
    return 20 * Math.log10(Math.sqrt(power) || 1e-5);
  };
}

const toButtonLevel = (decibels: number) => Math.max(0, Math.min(1, (decibels + 60) / 50));

async function readSpeech(parts: Blob[], type: string) {
  const mime = type.split(';')[0];
  const extension = mime === 'audio/mp4' ? 'm4a' : mime.split('/')[1];
  const form = new FormData();
  form.append('sound', new Blob(parts, { type: mime }), `speech.${extension}`);
  type Heard = { text: string; language?: string };
  return (await api<{ data: Heard }>('POST', '/api/voice', form)).data;
}

export async function recordSpeech(events: SpeechEvents) {
  const sound = openSound();
  let isCancelled = false;
  // somebody may stop while the browser still asks for the microphone
  events.onStart(shouldCancel => {
    if (shouldCancel) {
      isCancelled = true;
      updateAssistant({ voice: 'off' });
    }
  });
  let microphone: MediaStream;
  try {
    microphone = await openMicrophone();
  } catch (error) {
    if (isCancelled) {
      return;
    }
    const isBlocked = /NotAllowed|Security/.test((error as Error).name);
    events.onProblem(isBlocked ? MICROPHONE_BLOCKED : NO_MICROPHONE);
    return;
  }
  if (isCancelled) {
    closeMicrophone(microphone);
    return;
  }
  recordUntilPause(sound, microphone, events);
}

function recordUntilPause(sound: AudioContext, microphone: MediaStream, events: SpeechEvents) {
  const mimeType = SOUND_TYPES.find(type => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(microphone, {
    ...(mimeType && { mimeType }),
    audioBitsPerSecond: BITS_PER_SECOND,
  });
  const parts: Blob[] = [];
  const detector = new SpeechDetector();
  const measure = createMeter(sound, microphone);
  const startedAt = performance.now();
  // the sound that says "speak now" is not something that was said
  const quietTime = getAssistant().isTalking ? CUE_TIME : 0;
  let isCancelled = false;

  const finish = () => {
    clearInterval(timer);
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    closeMicrophone(microphone);
  };
  const listen = () => {
    const decibels = measure();
    events.onLevel(toButtonLevel(decibels));
    if (sound.state !== 'running' && performance.now() - startedAt < WAIT_FOR_START) {
      openSound();
      return;
    }
    if (performance.now() - startedAt < quietTime) {
      return;
    }
    const heard = detector.hear(decibels, performance.now());
    if (heard === 'end') {
      finish();
    } else if (heard === 'nothing') {
      isCancelled = true;
      finish();
      events.onProblem(NOTHING_HEARD);
    }
  };
  const timer = setInterval(listen, MEASURE_EVERY);
  // a call came in
  microphone.getAudioTracks()[0].addEventListener('ended', finish);

  recorder.ondataavailable = ({ data }) => {
    if (data.size) {
      parts.push(data);
    }
  };
  recorder.onstop = async () => {
    if (isCancelled) {
      return;
    }
    if (!parts.length) {
      events.onProblem(NOTHING_HEARD);
      return;
    }
    updateAssistant({ voice: 'reading' });
    events.onLevel(0);
    const type = recorder.mimeType || mimeType || 'audio/webm';
    try {
      const { text, language } = await readSpeech(parts, type);
      if (isCancelled) {
        return;
      }
      events.onHeard(text, language ?? navigator.language);
    } catch (error) {
      if (isCancelled) {
        return;
      }
      const { message } = error as Error;
      events.onProblem(message, error instanceof ApiFail && error.code === 'unreadable');
    }
  };
  events.onStart(shouldCancel => {
    if (shouldCancel) {
      isCancelled = true;
      updateAssistant({ voice: 'off' });
    }
    finish();
  });
  recorder.start();
  if (getAssistant().isTalking) {
    playCue('listen');
  }
  updateAssistant({ voice: 'on' });
}
