const QUIETEST_SPEECH = -55;
/** Speech is this much louder than the room, in dB. */
const ABOVE_ROOM = 12;
/** How fast the measure of the room rises again after a quiet moment, in dB each time. */
const ROOM_RISE = 0.02;
const LEAST_SPEECH = 4;
const LONGEST = 45_000;
const PAUSE_AT_END = 1600;
const WAIT_FOR_START = 7000;

/** When to stop: after a pause, once something was said. The room is measured all the time, so a fan or a street does not count as speech, and people do not have to hurry. */
export class SpeechDetector {
  #room = Infinity;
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
    this.#room = Math.min(level, this.#room === Infinity ? level : this.#room + ROOM_RISE);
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
