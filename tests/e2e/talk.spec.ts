// Talking with the assistant without looking: it answers out loud, listens again by itself, and is quiet at a tap. The microphone and the voice are stand-ins, everything between them is real.
import type { Page } from '@playwright/test';
import { messageBox, openAssistant, say, sidebar } from './support/assistant.ts';
import { button } from './support/controls.ts';
import { homeOutfitIn } from './support/dresser.ts';
import { findFaults } from './support/faults.ts';
import { CLOTHES } from './support/sample.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

test.use({ keys: true });

interface Heard {
  /** What was read out, in order. */
  spoken: string[];
  /** How often the microphone was opened. */
  opened: number;
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: Heard }).heard);

interface Listening {
  /** How long the voice takes for a sentence, in ms. */
  sentenceTime?: number;
  /** Which voices there are: the one of the server, else that of the device, or none that can be heard. */
  voice?: 'server' | 'device' | 'none';
}

/** Somebody who says each of these when the microphone opens, and is silent afterwards. */
async function meetSpeaker(
  page: Page,
  words: string[],
  { sentenceTime = 100, voice: speaker = 'server' }: Listening = {},
) {
  await page.addInitScript(
    ({ words, sentenceTime, speaker }) => {
      const heard: Heard = { spoken: [], opened: 0 };
      Object.assign(window, { heard });

      const openMicrophone = async () => {
        const sound = new AudioContext();
        const microphone = sound.createMediaStreamDestination();
        const isSpeaking = heard.opened < words.length;
        heard.opened += 1;
        if (isSpeaking) {
          const voice = sound.createOscillator();
          voice.connect(microphone);
          voice.start(sound.currentTime + 0.5);
          voice.stop(sound.currentTime + 3);
        }
        await sound.resume();
        return microphone.stream;
      };
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: openMicrophone },
      });

      // WebKit on Linux cannot record. Safari can
      class Recorder {
        static isTypeSupported = () => true;
        state = 'inactive';
        mimeType = 'audio/mp4';
        ondataavailable = (_event: { data: Blob }) => {};
        onstop = () => {};
        start() {
          this.state = 'recording';
        }
        stop() {
          this.state = 'inactive';
          this.ondataavailable({ data: new Blob(['sound']) });
          this.onstop();
        }
      }
      if (!('MediaRecorder' in window)) {
        Object.assign(window, { MediaRecorder: Recorder });
      }

      /** A WAV of this many ms in which nothing can be heard. */
      const silence = (duration: number) => {
        const size = Math.round(duration * 8) * 2;
        const file = new DataView(new ArrayBuffer(44 + size));
        const write = (at: number, text: string) =>
          [...text].forEach((letter, i) => file.setUint8(at + i, letter.charCodeAt(0)));
        write(0, 'RIFF');
        file.setUint32(4, 36 + size, true);
        write(8, 'WAVEfmt ');
        file.setUint32(16, 16, true);
        file.setUint16(20, 1, true);
        file.setUint16(22, 1, true);
        file.setUint32(24, 8000, true);
        file.setUint32(28, 16_000, true);
        file.setUint16(32, 2, true);
        file.setUint16(34, 16, true);
        write(36, 'data');
        file.setUint32(40, size, true);
        return file.buffer as ArrayBuffer;
      };

      // here and not with page.route(): in Safari the service worker sends it, which that does not see
      const send = window.fetch;
      let said = 0;
      window.fetch = async (address, options) => {
        const path = String(address);
        if (path.endsWith('/api/voice')) {
          return Response.json({ data: { text: words[said++] ?? '', language: 'en' } });
        }
        if (path.endsWith('/api/say')) {
          if (speaker !== 'server') {
            return new Response(null, { status: 502 });
          }
          heard.spoken.push(JSON.parse(String(options?.body)).text);
          return new Response(silence(sentenceTime));
        }
        const answer = await send(address, options);
        if (!path.endsWith('/api/state')) {
          return answer;
        }
        const state = await answer.json();
        state.can.speak = speaker === 'server';
        return Response.json(state, { status: answer.status, headers: answer.headers });
      };

      class Utterance extends EventTarget {
        volume = 1;
        voice: unknown = null;
        text: string;
        constructor(text: string) {
          super();
          this.text = text;
        }
      }
      let timer = 0;
      const voice = { name: 'Samantha', lang: 'en-US', voiceURI: 'Samantha', default: true };
      const synthesis = {
        speaking: false,
        paused: false,
        getVoices: () => [voice],
        pause: () => {},
        resume: () => {},
        cancel: () => {
          clearTimeout(timer);
          synthesis.speaking = false;
        },
        speak: (utterance: Utterance) => {
          if (utterance.volume === 0 || speaker === 'none') {
            return;
          }
          heard.spoken.push(utterance.text);
          synthesis.speaking = true;
          utterance.dispatchEvent(new Event('start'));
          timer = window.setTimeout(() => {
            synthesis.speaking = false;
            utterance.dispatchEvent(new Event('end'));
          }, sentenceTime);
        },
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synthesis });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
    },
    { words, sentenceTime, speaker },
  );
}

const startTalking = async (page: Page) => {
  await openAssistant(page);
  // on a phone the way in listens at once
  const microphone = button(sidebar(page), WORDS.assistant.speak);
  if (await microphone.isVisible()) {
    await microphone.click();
  }
};
const talkButton = (page: Page) =>
  sidebar(page).getByRole('button', { name: /^(Send|Interrupt)$/ });

test('a conversation goes on by itself until nobody says anything', async ({ page, dresser }) => {
  test.slow();
  await meetSpeaker(page, [
    "I'm wearing the dark grey sweatpants and the black heavyweight t-shirt at home",
    'Lunch with Tom',
  ]);
  await openScreen(page, 'today');

  await startTalking(page);
  await expect(talkButton(page)).toContainText('Listening');
  await expect(messageBox(page)).toBeHidden();

  await expect
    .poll(async () => (await heard(page)).spoken, { timeout: 40_000 })
    .toEqual(['Noted.', 'Which dates?']);
  expect(homeOutfitIn(await dresser.state())?.ids).toContain(CLOTHES.blackTee);
  await expect(messageBox(page), 'silence ends it').toBeVisible({ timeout: 20_000 });
  expect((await heard(page)).opened).toBe(3);
});

test('a tap makes it quiet at once, and it listens', async ({ page }) => {
  await page.addInitScript(() => {
    const { stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.stop = function (...when) {
      document.documentElement.dataset.quiet = 'yes';
      stop.apply(this, when);
    };
  });
  await meetSpeaker(page, ['Lunch with Tom'], { sentenceTime: 60_000 });
  await openScreen(page, 'today');
  await startTalking(page);
  await expect(talkButton(page)).toContainText('Speaking', { timeout: 15_000 });

  await expect(page.locator('html[data-quiet]')).toHaveCount(0);

  await talkButton(page).click();

  await expect(talkButton(page)).toContainText('Listening');
  await expect(page.locator('html[data-quiet]')).toHaveCount(1);
  expect((await heard(page)).opened).toBe(2);
  // not while somebody speaks: it keeps the page busy for seconds
  expect(await findFaults(page, 'talking')).toEqual([]);
});

test('what is typed is answered in writing only', async ({ page }) => {
  await meetSpeaker(page, []);
  await openScreen(page, 'today');
  await openAssistant(page);
  const write = button(sidebar(page), WORDS.assistant.write);
  if (await write.isVisible()) {
    await write.click();
  }

  await say(page, 'Lunch with Tom');

  await expect(sidebar(page)).toContainText('Which dates?');
  expect((await heard(page)).spoken).toEqual([]);
});

test('"stop" ends it without asking a model', async ({ page }) => {
  await meetSpeaker(page, ['Stop.']);
  await openScreen(page, 'today');

  await startTalking(page);

  await expect(messageBox(page)).toBeVisible({ timeout: 15_000 });
  expect(await heard(page)).toEqual({ spoken: [], opened: 1 });
  await expect(sidebar(page).locator('[data-mine]')).toHaveCount(0);
});

test('without the voice of the server, one of the device reads', async ({ page }) => {
  await meetSpeaker(page, ['Lunch with Tom'], { voice: 'device' });
  await openScreen(page, 'today');

  await startTalking(page);

  await expect
    .poll(async () => (await heard(page)).spoken, { timeout: 15_000 })
    .toEqual(['Which dates?']);
});

test('when nothing can be heard, the screen says so', async ({ page }) => {
  await meetSpeaker(page, ['Lunch with Tom'], { voice: 'none' });
  await openScreen(page, 'today');

  await startTalking(page);

  await expect(sidebar(page).getByRole('alert')).toContainText('could not be read out', {
    timeout: 25_000,
  });
  await expect(sidebar(page)).toContainText('Which dates?');
  await expect(messageBox(page)).toBeVisible();
  expect((await heard(page)).opened, 'it does not listen on').toBe(1);
});

/** Something that the page waits for until the test lets it go on. */
interface Held {
  release?: () => void;
  microphone?: MediaStream;
}
const letGo = (page: Page) =>
  page.evaluate(async () => {
    (window as unknown as { held: Held }).held.release!();
    // what follows from it in the page
    await new Promise(done => setTimeout(done, 300));
  });
const stopTalking = (page: Page) => button(sidebar(page), WORDS.assistant.stopTalking).click();

test('stopping while the browser asks for the microphone keeps it closed', async ({ page }) => {
  await meetSpeaker(page, ['Lunch with Tom']);
  await page.addInitScript(() => {
    const held: Held = {};
    Object.assign(window, { held });
    const answer = new Promise<void>(done => {
      held.release = done;
    });
    const open = navigator.mediaDevices.getUserMedia;
    navigator.mediaDevices.getUserMedia = async options => {
      await answer;
      held.microphone = await open(options);
      return held.microphone;
    };
  });
  await openScreen(page, 'today');
  await startTalking(page);

  await stopTalking(page);
  await letGo(page);

  // at once: a recording would close it too, seconds later
  const microphone = await page.waitForFunction(
    () => (window as unknown as { held: Held }).held.microphone,
  );
  const isOpen = await microphone.evaluate(stream =>
    stream!.getTracks().some(track => track.readyState === 'live'),
  );
  expect(isOpen).toBe(false);
  await expect(messageBox(page)).toBeVisible();
  await expect(button(sidebar(page), WORDS.assistant.speak)).toBeVisible();
});

test('a fault that comes after stopping is not read out', async ({ page }) => {
  await meetSpeaker(page, ['Lunch with Tom']);
  await page.addInitScript(() => {
    const held: Held = {};
    Object.assign(window, { held });
    const send = window.fetch;
    window.fetch = (address, options) =>
      String(address).endsWith('/api/voice')
        ? new Promise((_, fail) => {
            held.release = () => fail(new TypeError('Failed to fetch'));
          })
        : send(address, options);
  });
  await openScreen(page, 'today');
  await startTalking(page);
  // what was said is on its way
  await page.waitForFunction(() => (window as unknown as { held: Held }).held.release, undefined, {
    timeout: 15_000,
  });

  await stopTalking(page);
  await letGo(page);

  expect(await heard(page)).toEqual({ spoken: [], opened: 1 });
  await expect(messageBox(page)).toBeVisible();
});
