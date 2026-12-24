// The server listens: the sound is recorded here and sent there.
import { api } from '../../lib/api.ts';
import { updateAssistant } from './assistant-store.ts';
import { SpeechDetector } from './speech-detector.ts';
import {
  MICROPHONE_BLOCKED,
  NO_MICROPHONE,
  NOTHING_HEARD,
  type SpeechEvents,
} from './speech-events.ts';

/** iPhones record mp4, everybody else webm or ogg. */
const SOUND_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
const BITS_PER_SECOND = 32_000;
const MEASURE_EVERY = 50;
const SAMPLES = 1024;

const openMicrophone = () =>
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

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

async function readSpeech(parts: Blob[], type: string, seconds: number) {
  const mime = type.split(';')[0];
  const extension = mime === 'audio/mp4' ? 'm4a' : mime.split('/')[1];
  const form = new FormData();
  form.append('seconds', String(seconds));
  form.append('sound', new Blob(parts, { type: mime }), `speech.${extension}`);
  const { data } = await api<{ data: { text: string } }>('POST', '/api/voice', form);
  return data.text;
}

export async function recordSpeech(events: SpeechEvents) {
  // made while the finger is still down, or an iPhone leaves it switched off
  const sound = new AudioContext();
  void sound.resume();
  let microphone: MediaStream;
  try {
    microphone = await openMicrophone();
  } catch (error) {
    void sound.close();
    const isBlocked = /NotAllowed|Security/.test((error as Error).name);
    events.onProblem(isBlocked ? MICROPHONE_BLOCKED : NO_MICROPHONE);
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
  let isCancelled = false;

  const finish = () => {
    clearInterval(timer);
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    microphone.getTracks().forEach(track => track.stop());
    void sound.close().catch(() => {});
  };
  const listen = () => {
    const decibels = measure();
    events.onLevel(toButtonLevel(decibels));
    if (sound.state !== 'running') {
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
    const seconds = Math.round((performance.now() - startedAt) / 1000);
    try {
      events.onHeard(await readSpeech(parts, type, seconds));
    } catch (error) {
      events.onProblem((error as Error).message);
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
  updateAssistant({ voice: 'on' });
}
