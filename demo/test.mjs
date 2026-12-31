// Tests the built emulator with the firmware and the patients: node test.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import createEmulator from "./dist/emulator.js";
import { clockMegahertz, PATIENTS } from "./dist/patients.js";
import { intelHex } from "./dist/terminal.js";

const CYCLES_PER_MS = 8000;
const CYCLES_PER_CHARACTER = 2084;
const XON = 0x11;
const XOFF = 0x13;

const read = (name) => readFileSync(new URL(`dist/${name}`, import.meta.url));

/** Yaafr with one patient in its socket. */
class Bench {
  static async create(name, ...without) {
    const bench = new Bench();
    bench.patient = PATIENTS.find(({ device, lockBits }) => `${device}${lockBits ? " locked" : ""}` === name);
    const { device, fuses, program, lockBits = 0xff, isSignatureBroken = false, areFusesBroken = false } = bench.patient;
    const emulator = (bench.emulator = await createEmulator());
    assert.equal(emulator._demo_init(), 0);
    emulator.HEAPU8.set(read("firmware.bin"), emulator._demo_flash());
    assert.equal(emulator.ccall("demo_add_chip", "number", ["string"], [device]), 0);
    emulator.HEAPU8.set(fuses, emulator._demo_chip_fuses(0));
    if (program) emulator.HEAPU8.set(read(`demo-board/${program}.bin`), emulator._demo_chip_flash(0));
    emulator._demo_damage_chip(0, lockBits, isSignatureBroken, areFusesBroken);
    emulator._demo_insert(0);
    bench.output = "";
    bench.isStopped = false;
    bench.control({ hasTerminal: !without.includes("terminal") });
    emulator._demo_reset(0);
    bench.run(200);
    return bench;
  }

  control({ isEraseAllowed = false, hasTerminal = true }) {
    this.emulator._demo_control(0, isEraseAllowed, hasTerminal);
  }

  step(cycles) {
    assert.equal(this.emulator._demo_run(cycles), 1, "the firmware stopped");
    for (let byte; (byte = this.emulator._demo_receive()) >= 0;) {
      if (byte === XON || byte === XOFF) this.isStopped = byte === XOFF;
      else this.output += String.fromCharCode(byte);
    }
  }

  run(ms) {
    for (let i = 0; i < ms; i++) this.step(CYCLES_PER_MS);
  }

  /** Sends text as fast as the serial port can. */
  type(text, ms = 2000) {
    this.output = "";
    for (const character of text) {
      while (this.isStopped) this.step(CYCLES_PER_MS);
      this.emulator._demo_send(character.charCodeAt(0));
      this.step(CYCLES_PER_CHARACTER);
    }
    this.run(ms);
  }

  pushStart() {
    this.output = "";
    this.emulator._demo_reset(1);
    this.run(2000);
  }

  /** Counts how often an LED goes on in two seconds, and tells if it is on at the end. */
  watchLed(led) {
    let [isOn, starts] = [false, 0];
    this.emulator._demo_led_cycles(led);
    for (let i = 0; i < 200; i++) {
      this.run(10);
      const next = this.emulator._demo_led_cycles(led) > 5 * CYCLES_PER_MS;
      if (next && !isOn) starts++;
      isOn = next;
    }
    return { isOn, flashes: starts > 1 };
  }

  get chip() {
    const fuses = this.emulator._demo_chip_fuses(0);
    return { fuses: [...this.emulator.HEAPU8.slice(fuses, fuses + 3)], lockBits: this.emulator._demo_chip_lock_bits(0) };
  }

  get isCured() {
    return this.patient.isCured(this.chip);
  }

  hasProgram(name) {
    const program = read(`demo-board/${name}.bin`);
    const flash = this.emulator._demo_chip_flash(0);
    return program.equals(this.emulator.HEAPU8.slice(flash, flash + program.length));
  }
}

const [RED, GREEN] = [0, 1];

const tests = {
  async "START rescues the chips that are not locked, and keeps their programs"() {
    for (const name of ["ATtiny85", "ATmega328P", "AT90S1200", "ATmega48", "ATmega8515", "ATtiny26", "ATtiny84"]) {
      const bench = await Bench.create(name);
      assert(!bench.isCured, name);
      bench.pushStart();
      assert(bench.isCured, name);
      assert(bench.watchLed(GREEN).isOn, name);
      assert(bench.emulator._demo_scope_length() > 0);
      if (bench.patient.program) assert(bench.hasProgram(bench.patient.program), name);
    }
  },
  async "'repair' keeps the clock of the ATtiny85, START selects 1 MHz"() {
    const bench = await Bench.create("ATtiny85");
    bench.type("repair\r");
    assert(bench.isCured);
    assert.equal(clockMegahertz("ATtiny85", bench.chip.fuses), 8);
    bench.pushStart();
    assert.equal(clockMegahertz("ATtiny85", bench.chip.fuses), 1);
  },
  async "A locked chip needs an erase, and accepts a HEX file after that"() {
    const bench = await Bench.create("ATtiny85 locked");
    bench.pushStart();
    assert(!bench.isCured && bench.watchLed(GREEN).flashes);
    bench.control({ isEraseAllowed: true });
    bench.pushStart();
    assert(bench.isCured && !bench.hasProgram("matrix-text-scroller"));
    bench.type(`hex flash\r${intelHex(read("demo-board/game-of-life.bin"))}`);
    assert(bench.hasProgram("game-of-life"), bench.output);
  },
  async "A chip without a signature needs its name"() {
    for (const command of ["rescue", "repair"]) {
      const bench = await Bench.create("ATmega32");
      bench.pushStart();
      assert(!bench.isCured && bench.watchLed(RED).isOn);
      bench.type("device ATmega32\r");
      bench.type(`${command}\r`);
      assert(bench.isCured, bench.output);
    }
  },
  async "START during a HEX file gives a new picture on the oscilloscope"() {
    const bench = await Bench.create("ATtiny85");
    bench.type("rescue\r");
    bench.type(`hex flash\r${intelHex(read("demo-board/game-of-life.bin")).slice(0, 1500)}`, 0);
    const scope = bench.emulator._demo_scope();
    bench.emulator.HEAPU8.fill(0, scope, scope + 1000);
    bench.pushStart();
    assert(bench.emulator.HEAPU8.slice(scope, scope + 1000).some(Boolean));
  },
  async "Broken fuse bits make the red LED flash"() {
    const bench = await Bench.create("ATtiny13");
    bench.pushStart();
    assert(!bench.isCured && bench.watchLed(RED).flashes);
  },
  async "Without a terminal, the power starts the rescue"() {
    const bench = await Bench.create("ATtiny85", "terminal");
    bench.run(2000);
    assert(bench.isCured);
  },
};

for (const [name, test] of Object.entries(tests)) {
  await test();
  console.log(`OK  ${name}`);
}
