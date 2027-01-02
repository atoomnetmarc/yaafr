// The sounds of the workbench. All sounds are calculated; there are no recordings.

const VOLUME = 0.5;
const ALARM = { frequency: 3100, beeps: 3, beepSeconds: 0.12, pauseSeconds: 0.1, repeatSeconds: 1.5 };
const JINGLE = [523, 659, 784, 1047]; // Hz
const LAMENT = [392, 370, 349, 330];

const EIGHTH = 0.2143; // Seconds
const TUNE = [ // One bar for each line, in half tones from A4: the melody, and the bass
  { melody: [7, 10, 15, 10, 7, 10, 12, 10], bass: [-21, -14] },
  { melody: [3, 7, 12, 7, 3, 7, 10, 7], bass: [-24, -17] },
  { melody: [0, 3, 8, 3, 0, 3, 5, 3], bass: [-28, -21] },
  { melody: [2, 5, 10, 5, 2, 5, 10, 14], bass: [-26, -19] },
];
const REPEATS = 3;
export const TUNE_SECONDS = TUNE.length * REPEATS * 8 * EIGHTH;
const frequencyOf = (halfTone) => 440 * 2 ** (halfTone / 12);

export class Sound {
  constructor() {
    this.context = null;
    this.on = false;
    this.nextAlarm = 0;
    // A mouse counts from pointerdown, a finger from pointerup
    for (const type of ["pointerdown", "pointerup", "keydown"]) addEventListener(type, () => this.start());
  }

  /** The browser allows sound only after an action of the visitor. */
  setOn(on) {
    this.on = on;
    if (on) this.start();
    else this.context?.suspend();
  }

  start() {
    if (!this.on || !navigator.userActivation.hasBeenActive) return;
    if (!this.context) this.create();
    this.context.resume();
  }

  get plays() {
    return this.on && this.context?.state === "running";
  }

  create() {
    this.context = new AudioContext();
    this.output = this.context.createGain();
    this.output.gain.value = VOLUME;
    this.output.connect(this.context.destination);
  }

  /** Plays a tone that slides from one frequency to another and fades out. */
  tone({ type = "sine", from, to = from, volume, seconds, delay = 0 }) {
    if (!this.plays) return;
    const start = this.context.currentTime + delay;
    const oscillator = new OscillatorNode(this.context, { type, frequency: from });
    const gain = new GainNode(this.context, { gain: 0 });
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.004);
    gain.gain.setTargetAtTime(0, start + seconds * 0.6, seconds * 0.15);
    oscillator.connect(gain).connect(this.output);
    oscillator.start(start);
    oscillator.stop(start + seconds * 1.6);
  }

  click() {
    this.tone({ type: "triangle", from: 1500, to: 400, volume: 0.07, seconds: 0.015 });
    this.tone({ from: 190, to: 110, volume: 0.12, seconds: 0.04 });
  }

  /** A chip goes in a socket and the lever closes. */
  insert() {
    this.tone({ from: 240, to: 150, volume: 0.1, seconds: 0.04, delay: 0.25 });
    this.tone({ type: "triangle", from: 900, to: 350, volume: 0.05, seconds: 0.02, delay: 0.38 });
  }

  squeak() {
    this.tone({ type: "triangle", from: 700, to: 1500, volume: 0.4, seconds: 0.09 });
    this.tone({ type: "triangle", from: 1500, to: 800, volume: 0.3, seconds: 0.13, delay: 0.12 });
  }

  jingle() {
    JINGLE.forEach((from, i) => this.tone({ type: "triangle", from, volume: 0.25, seconds: 0.22, delay: i * 0.11 }));
  }

  tune() {
    for (let bar = 0; bar < TUNE.length * REPEATS; bar++) {
      const { melody, bass } = TUNE[bar % TUNE.length];
      const start = bar * 8 * EIGHTH;
      melody.forEach((note, i) => this.tone({ type: "square", from: frequencyOf(note), volume: 0.06, seconds: EIGHTH * 0.8, delay: start + i * EIGHTH }));
      for (let i = 0; i < 4; i++) this.tone({ type: "triangle", from: frequencyOf(bass[i % 2]), volume: 0.2, seconds: EIGHTH * 1.5, delay: start + i * 2 * EIGHTH });
    }
  }

  lament() {
    LAMENT.forEach((from, i) => this.tone({ type: "sawtooth", from, to: from * 0.94, volume: 0.13, seconds: i === 3 ? 0.9 : 0.3, delay: i * 0.34 }));
  }

  pop() {
    this.tone({ type: "sawtooth", from: 900, to: 50, volume: 0.7, seconds: 0.12 });
  }

  soundAlarm() {
    const now = this.context?.currentTime;
    if (!this.plays || now < this.nextAlarm) return;
    this.nextAlarm = now + ALARM.repeatSeconds;
    for (let i = 0; i < ALARM.beeps; i++) {
      const delay = i * (ALARM.beepSeconds + ALARM.pauseSeconds);
      this.tone({ type: "square", from: ALARM.frequency, volume: 0.07, seconds: ALARM.beepSeconds, delay });
    }
  }
}
