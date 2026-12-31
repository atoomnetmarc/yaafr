// Runs the firmware of Yaafr in simavr, so that the page stays responsive.
//
// Receives { firmware, patients } once, where a patient can have `saved`: { fuses, lockBits, program, eeprom } from a saved game, and after that any of these:
//   { power: boolean }, { start: boolean } for the button, { hasTerminal, isEraseAllowed, isHvsp },
//   { inserted: number } with -1 for no chip, { input: string }, { read: number } to get the program of a chip,
//   { renew: number } to replace a chip by a new one with the same problem.
// Posts { ready, chips } once, { leds: { red, green } } from 0 to 1, { output: string }, { scope: Uint8Array },
// { chip: { index, fuses, lockBits } } and { memory: { index, flash, eeprom } } after a change, { program: { index, flash } } and { error: string }.

import createEmulator from "./emulator.js";

const CYCLES_PER_MS = 8000;
const CYCLES_PER_CHARACTER = 2084; // 10 bits at 38400 baud
const STEP_MS = 16;
const MAX_LAG_MS = 100; // The firmware runs slower when the computer is later than this
const XON = 0x11;
const XOFF = 0x13;
const FLASH_SIZE = 8192; // The largest flash with a program that the demo boards can run
const CHIP_FLASH_SIZE = 32768; // The largest flash of the patients
const CHIP_EEPROM_SIZE = 1024;
const MEMORY_CHECK_MS = 500;
const EMPTY = 0xff;

let emulator;
let chips = [];
let patients;
let memories = []; // The last flash and EEPROM of each chip that the page knows
let inserted = -1;
let memoryCheck = 0; // Time of the next check
let isPowered = true;
let isStartPressed = false;
let controls = { hasTerminal: true, isEraseAllowed: false, isHvsp: false };
let time;
let input = []; // Bytes that wait for the firmware
let isInputStopped = false;
let scopeLength = 0;

const isRunning = () => isPowered && !isStartPressed;

function applyControls() {
  emulator._demo_control(controls.isHvsp, controls.isEraseAllowed, controls.hasTerminal);
}

function restart(isStart) {
  input = [];
  isInputStopped = false;
  applyControls();
  emulator._demo_reset(isStart);
  time = performance.now();
}

function readChip(index) {
  const fuses = emulator._demo_chip_fuses(index);
  return { index, fuses: [...emulator.HEAPU8.slice(fuses, fuses + 3)], lockBits: emulator._demo_chip_lock_bits(index) };
}

function postChips() {
  chips.forEach((old, index) => {
    const chip = readChip(index);
    if (JSON.stringify(chip) === JSON.stringify(old)) return;
    chips[index] = chip;
    postMessage({ chip });
  });
}

function receive() {
  const text = [];
  for (let byte; (byte = emulator._demo_receive()) >= 0;) {
    if (byte === XOFF || byte === XON) isInputStopped = byte === XOFF;
    else text.push(byte);
  }
  return String.fromCharCode(...text);
}

/** Runs the firmware until the simulated time is the real time. */
function catchUp() {
  const now = performance.now();
  time = Math.max(time, now - MAX_LAG_MS);
  let cycles = 0;
  let output = "";
  while (time < now && performance.now() - now < STEP_MS) {
    const sends = input.length > 0 && !isInputStopped;
    if (sends) emulator._demo_send(input.shift());
    const step = sends ? CYCLES_PER_CHARACTER : CYCLES_PER_MS;
    if (!emulator._demo_run(step)) throw new Error("the firmware stopped");
    output += receive();
    time += step / CYCLES_PER_MS;
    cycles += step;
  }
  if (!cycles) return;
  if (output && controls.hasTerminal) postMessage({ output });
  postMessage({ leds: { red: emulator._demo_led_cycles(0) / cycles, green: emulator._demo_led_cycles(1) / cycles } });
}

function postScope() {
  const length = emulator._demo_scope_length();
  if (length === scopeLength) return;
  scopeLength = length;
  const columns = emulator._demo_scope();
  postMessage({ scope: emulator.HEAPU8.slice(columns, columns + length) });
}

function step() {
  try {
    if (isRunning()) {
      catchUp();
      postScope();
      postChips();
      if (performance.now() > memoryCheck) postMemory();
    }
    setTimeout(step, isRunning() && time < performance.now() - STEP_MS ? 0 : STEP_MS);
  } catch (error) {
    postMessage({ error: error.message });
  }
}

function readMemory(index) {
  const [flash, eeprom] = [emulator._demo_chip_flash(index), emulator._demo_chip_eeprom(index)];
  return { flash: emulator.HEAPU8.slice(flash, flash + CHIP_FLASH_SIZE), eeprom: emulator.HEAPU8.slice(eeprom, eeprom + CHIP_EEPROM_SIZE) };
}

/** The bytes without the empty end. */
const trim = (bytes) => bytes.slice(0, bytes.findLastIndex((byte) => byte !== EMPTY) + 1);
const isEqual = (a, b) => a.every((byte, i) => byte === b[i]);

/** Only the chip in the socket can change. */
function postMemory() {
  memoryCheck = performance.now() + MEMORY_CHECK_MS;
  if (inserted < 0) return;
  const { flash, eeprom } = readMemory(inserted);
  const old = memories[inserted];
  if (isEqual(flash, old.flash) && isEqual(eeprom, old.eeprom)) return;
  memories[inserted] = { flash, eeprom };
  postMessage({ memory: { index: inserted, flash: trim(flash), eeprom: trim(eeprom) } });
}

/** Gives a chip the program and the problem of its patient, or what it had in a saved game. */
function prepareChip(index, saved = {}) {
  const { fuses, program = [], lockBits = 0xff, isSignatureBroken = false, areFusesBroken = false } = { ...patients[index], ...saved };
  const [flash, eeprom] = [emulator._demo_chip_flash(index), emulator._demo_chip_eeprom(index)];
  emulator.HEAPU8.fill(EMPTY, flash, flash + CHIP_FLASH_SIZE).set(program, flash);
  emulator.HEAPU8.fill(EMPTY, eeprom, eeprom + CHIP_EEPROM_SIZE).set(saved.eeprom ?? [], eeprom);
  emulator.HEAPU8.set(fuses, emulator._demo_chip_fuses(index));
  memories[index] = readMemory(index);
  emulator._demo_damage_chip(index, lockBits, isSignatureBroken, areFusesBroken);
  chips[index] = readChip(index);
}

async function start(data) {
  const { firmware } = data;
  patients = data.patients;
  emulator = await createEmulator();
  if (emulator._demo_init() !== 0) throw new Error("cannot start the emulator");
  emulator.HEAPU8.set(new Uint8Array(firmware), emulator._demo_flash());
  for (const { device, saved } of patients) {
    const index = emulator.ccall("demo_add_chip", "number", ["string"], [device]);
    if (index < 0) throw new Error(`no ${device} in the emulator`);
    prepareChip(index, saved);
  }
  restart(false);
  postMessage({ ready: true, chips });
  step();
}

function setPower(power) {
  isPowered = power;
  if (power) restart(false);
  else postMessage({ leds: { red: 0, green: 0 } });
}

function setStart(pressed) {
  isStartPressed = pressed;
  if (!isPowered) return;
  if (pressed) postMessage({ leds: { red: 0, green: 0 } });
  else restart(true);
}

onmessage = ({ data }) => {
  if (data.firmware) start(data).catch((error) => postMessage({ error: error.message }));
  if ("power" in data) setPower(data.power);
  if ("start" in data) setStart(data.start);
  if ("isHvsp" in data) {
    controls = data;
    applyControls();
  }
  if ("inserted" in data) {
    postMemory();
    inserted = data.inserted;
    emulator._demo_insert(inserted);
  }
  if ("renew" in data) {
    prepareChip(data.renew);
    postMessage({ chip: chips[data.renew] });
  }
  if (data.input && isRunning() && controls.hasTerminal) input.push(...data.input.split("").map((character) => character.charCodeAt(0)));
  if ("read" in data) {
    const flash = emulator._demo_chip_flash(data.read);
    postMessage({ program: { index: data.read, flash: emulator.HEAPU8.slice(flash, flash + FLASH_SIZE) } });
  }
};
