// Demo page: connects the workbench, the terminal and the emulated chips.

import { Finale } from "./finale.js";
import { clockMegahertz, hasResetPin, PATIENTS } from "./patients.js";
import { OUTPUTS } from "./scene/power-supply.js";
import { Workbench } from "./scene/workbench.js";
import { fromBase64, load, save, toBase64 } from "./storage.js";
import { intelHex, Terminal } from "./terminal.js";

const HINT_MS = 9000;
const LED_HISTORY_MS = 2400; // More than four periods of the flashes, also for a slow computer
const FLASH_MS = 100; // The LEDs share their pins with the data for the chip, and those pulses are shorter
const FLASHES = 2; // An LED that goes on so often in the history flashes
const SOCKET_PLACES = {
  X1: "the large one on the left",
  X2: "the second large one",
  X3: "the long narrow one in the middle",
  X4: "the fourth one from the left",
  X5: "the fifth one from the left",
  X6: "the small one next to X7",
  X7: "the small one on the right",
};
const PLAYER_KEYS = { a: 0, l: 1 };
const EMPTY = 0xff;
const FINALE_DELAY_MS = 2500;

// The voltages of the power supply. The diode at the input of the boards does not count.
const REGULATOR_VOLTS = 7; // The L7805 needs 2 V more than its output (ST L7800, "Dropout voltage")
const WEAK_PARTS = [
  { part: "capacitor", name: "a capacitor of 16 V", maximum: 16 }, // 100 uF 16 V in the schematic of each board
  { part: "regulator", name: "the L7805", maximum: 35 }, // ST L7800, "Absolute maximum ratings"
];
// Yaafr puts its 12 V on the RESET pin of the chip. The datasheets of all patients have the same limits:
// "Programming enable voltage" and "Absolute maximum ratings", for example 2586Q (ATtiny85), pages 156 and 161.
const PROGRAMMING_VOLTS = { minimum: 11.5, maximum: 13 };
const HIGH_VOLTAGE_ON = 0x20; // In a column of the oscilloscope
const RECENT_COLUMNS = 100;
const BOARD_NAMES = { yaafr: "Yaafr", matrix: "The matrix board", players: "The game board" };

const element = (id) => document.getElementById(id);
const statusElement = element("status");

let failed = false;
let workbench;
let terminal;
let rescuer; // The worker with Yaafr
let hintTimer;
const programs = {}; // By name
const chips = PATIENTS.map(() => null); // { fuses, lockBits } as the emulator has them
const memories = PATIENTS.map(() => null); // { flash, eeprom } of a chip that changed
const cured = PATIENTS.map(() => false);
const YAAFR_CHIP = PATIENTS.findIndex(({ isYaafr }) => isYaafr);
const score = { burntChips: 0, explodedParts: 0, saved: PATIENTS.filter(({ areFusesBroken, isYaafr }) => !areFusesBroken && !isYaafr).length };
let finale;
let isRestarting = false;
let finishYaafr = null; // Call this when the chip is back in the broken Yaafr
const demoBoards = {}; // By kind: { worker, chip }
const controls = { hasTerminal: true, isEraseAllowed: false, isHvsp: false };
let isPowered = true;
const exploded = {}; // By board: the parts from WEAK_PARTS that are broken
const dead = new Set(); // The numbers of the burnt chips
let inserted = -1; // The chip in a socket of Yaafr
let connected = -1; // The same, but only when the chip can answer
let ledHistory = [];
let oldColor = null; // The color of the LED from before the last change of the chip

function showError(text) {
  failed = true;
  statusElement.textContent = `The demo stopped: ${text}`;
  statusElement.className = "error";
}

function showHint(text) {
  clearTimeout(hintTimer);
  element("hint").textContent = text;
  element("hint").hidden = !text;
  if (text) hintTimer = setTimeout(showHint, HINT_MS, "");
}

/** The place of a chip, with the socket of Yaafr when the chip is in the adapter. */
const placeName = (chip) => (workbench.places[chip] === "adapter" ? "X3, in the adapter" : workbench.places[chip]);

// The power supply

const voltsOf = (board) => workbench.supply.outputs[board].volts;
const formatVolts = (board) => `${voltsOf(board).toFixed(1)} V`;

const brokenNames = (board) => exploded[board].map(({ name }) => name).join(" and ");

/** Tells why a board has no power, and which control solves that. */
function powerProblem(board) {
  const name = BOARD_NAMES[board];
  if (exploded[board]) return { text: `${name} is broken: ${brokenNames(board)} exploded. Ask the duck for help` };
  if (!workbench.powered[board].plug.slider.isOn) return { text: `${name} has no power. Click on its black plug`, control: board };
  if (voltsOf(board) < REGULATOR_VOLTS) return { text: `${name} gets only ${formatVolts(board)}. Turn its knob on the power supply`, control: `knob ${board}` };
  return null;
}

/** Call this after a change of a plug or a knob, and after a repair. */
function updatePower(board) {
  const isPlugged = workbench.powered[board].plug.slider.isOn;
  for (const weak of WEAK_PARTS) {
    if (!isPlugged || voltsOf(board) <= weak.maximum || exploded[board]?.includes(weak)) continue;
    exploded[board] = [...(exploded[board] ?? []), weak];
    score.explodedParts++;
    workbench.explode(board, weak.part);
    showHint(`Bang! ${formatVolts(board)} is too much for ${brokenNames(board)}. That was the magic smoke of the board.`);
  }
  const isOn = !powerProblem(board);
  if (board === "yaafr") {
    if (isOn !== isPowered) rescuer.postMessage({ power: isOn });
    isPowered = isOn;
    connectChip();
    if (!failed) statusElement.textContent = ledMeaning();
  } else if (isOn !== workbench.boards[board].isPowered) {
    workbench.boards[board].isPowered = isOn;
    stopDemoBoard(board);
    if (isOn) startDemoBoard(board);
  }
}

function showVolts(board) {
  const output = OUTPUTS.findIndex((entry) => entry.board === board) + 1;
  const volts = voltsOf(board);
  const { plug } = workbench.powered[board];
  let remark = "Drag the knob to change it.";
  if (exploded[board]) remark = `Bang! That was the magic smoke of ${brokenNames(board)}.`;
  else if (volts > WEAK_PARTS[0].maximum && !plug.slider.isOn) remark = "Are you sure that you want to connect that plug?";
  else if (board === "yaafr" && volts > PROGRAMMING_VOLTS.maximum) remark = "The next chip gets this on its RESET pin. Chips do not like more than 13 V...";
  showHint(`Output ${output} goes to ${BOARD_NAMES[board].replace("The", "the")}: ${formatVolts(board)}. ${remark}`);
}

/** Connects the chip in the socket to the firmware, when the chip can answer. */
function connectChip() {
  const isReady = inserted >= 0 && workbench.places[inserted] === PATIENTS[inserted].socket && !dead.has(inserted) && voltsOf("yaafr") >= PROGRAMMING_VOLTS.minimum;
  const chip = isReady ? inserted : -1;
  if (chip !== connected) rescuer.postMessage({ inserted: chip });
  connected = chip;
}

function burnChip(chip, hint) {
  dead.add(chip);
  if (!PATIENTS[chip].areFusesBroken) score.burntChips++;
  cured[chip] = false;
  workbench.cured.delete(chip);
  showCount();
  workbench.burn(chip);
  workbench.sound.lament();
  markDead(chip);
  showHint(hint);
}

/** Shows the oscilloscope. A chip burns when Yaafr puts a too high voltage on it. */
function showScope(columns) {
  workbench.scope.show(columns);
  if (connected < 0 || voltsOf("yaafr") <= PROGRAMMING_VOLTS.maximum) return;
  if (!columns.slice(-RECENT_COLUMNS).some((column) => column & HIGH_VOLTAGE_ON)) return;
  burnChip(connected, `${formatVolts("yaafr")} on the RESET pin of the ${PATIENTS[connected].device}. It was a good chip. Ask the duck for a new one.`);
  connectChip();
}

/** The duck replaces what the power supply broke, when the voltage is safe again. Returns what it says, or undefined. */
function repair() {
  const [board] = Object.keys(exploded);
  if (board) {
    if (voltsOf(board) > WEAK_PARTS[0].maximum) {
      workbench.showControl(`knob ${board}`);
      return `Quack! First turn the knob back to ${OUTPUTS.find((entry) => entry.board === board).volts} V, or the next capacitor explodes too.`;
    }
    const names = brokenNames(board);
    delete exploded[board];
    workbench.repair(board);
    updatePower(board);
    return `Quack. I replaced ${names} on ${BOARD_NAMES[board].replace("The", "the")}. Mind the voltage.`;
  }
  const volts = voltsOf("yaafr");
  if (volts > PROGRAMMING_VOLTS.maximum || (isPowered && volts < PROGRAMMING_VOLTS.minimum)) {
    workbench.showControl("knob yaafr");
    return `Quack! Yaafr needs 12 V, and it gets ${formatVolts("yaafr")}. Turn the first knob of the power supply.`;
  }
  const chip = [...dead].find((index) => !PATIENTS[index].areFusesBroken);
  if (chip === undefined) return undefined;
  dead.delete(chip);
  workbench.renew(chip);
  rescuer.postMessage({ renew: chip });
  memories[chip] = null;
  connectChip();
  return `Quack. I found another ${PATIENTS[chip].device} with exactly the same problem. What a coincidence.`;
}

// The LED of Yaafr

const ledColor = ({ red, green }) => (red > 0.5 ? "red" : green > 0.5 ? "green" : "off");

/** Tells if the LED is on, flashes or is off. */
function ledState(color) {
  const isOn = ledHistory.map((entry) => entry[color] > 0.5);
  const stays = (start) => ledHistory.every(({ time }, i) => i < start || time > ledHistory[start].time + FLASH_MS || isOn[i]);
  const starts = isOn.filter((on, i) => on && i > 0 && !isOn[i - 1] && stays(i)).length;
  if (starts >= FLASHES) return "flashes";
  const recent = isOn.filter((_, i) => ledHistory[i].time >= ledHistory.at(-1).time - FLASH_MS);
  return recent.length > 0 && recent.every(Boolean) ? "on" : "off";
}

/** The next step for a chip with a broken signature: "serial", "device", "rescue", or null when it needs no help. */
function namingStep() {
  const patient = PATIENTS[inserted];
  if (!isPowered || !patient?.isSignatureBroken || cured[inserted] || connected !== inserted) return null;
  if (terminal.chosenDevice?.toLowerCase() === patient.device.toLowerCase()) return controls.hasTerminal ? "rescue" : "serial";
  if (oldColor || ledState("red") !== "on") return null;
  return controls.hasTerminal ? "device" : "serial";
}

function ledMeaning() {
  if (!isPowered) return powerProblem("yaafr").text;
  const [red, green] = [ledState("red"), ledState("green")];
  const chip = inserted;
  if (dead.has(chip) && !PATIENTS[chip].areFusesBroken) return `The ${PATIENTS[chip].device} is dead. Ask the duck for a new one`;
  if (chip >= 0 && voltsOf("yaafr") < PROGRAMMING_VOLTS.minimum) return `The RESET pin of the chip gets ${formatVolts("yaafr")}, but it needs 12 V. Turn the first knob of the power supply`;
  const step = namingStep();
  if (step === "serial") return "Yaafr cannot read the name of this chip. Connect the serial cable, to tell it on the laptop";
  if (step === "device") return `Red: Yaafr cannot read the name of this chip. Click on 'device ${PATIENTS[chip].device}' on the laptop`;
  if (step === "rescue") return "Yaafr knows the name now. Click on 'rescue' on the laptop, and do not push START";
  if (chip < 0 && red === "off") return "Put a patient in its socket";
  if (chip >= 0 && oldColor) return `${PATIENTS[chip].device} is in socket ${placeName(chip)}. Push START`;
  if (green === "flashes") {
    return controls.isEraseAllowed ? "Green flashes: SW2 allows an erase now. Push START" : "Green flashes: the chip is locked. Click on switch SW2, next to START, to allow an erase";
  }
  if (red === "flashes") return "Red flashes: the rescue failed";
  if (green === "on") return "Green: the chip has its default fuse bits";
  if (red === "on") return "Red: no known chip in the socket";
  return chip < 0 ? "Put a patient in its socket" : "Yaafr is ready";
}

function showLeds(leds) {
  const now = performance.now();
  workbench.rescuer.setLeds(leds);
  if (ledColor(leds) !== oldColor) oldColor = null;
  ledHistory = [...ledHistory.filter(({ time }) => now - time < LED_HISTORY_MS), { ...leds, time: now }];
  if (!failed) statusElement.textContent = ledMeaning();
  const step = namingStep();
  terminal.highlight(step === "device" ? `device ${PATIENTS[inserted].device}` : step);
  document.querySelector('[data-view="laptop"]').classList.toggle("glow", step === "device" || step === "rescue");
  workbench.attention = step === "serial" ? step : isPowered && inserted >= 0 && !oldColor && ledState("green") === "flashes" ? "erase" : null;
  const chip = inserted;
  if (connected === chip && !dead.has(chip) && PATIENTS[chip]?.areFusesBroken && ledState("red") === "flashes") {
    burnChip(chip, "The magic smoke came out. You cannot rescue them all.");
  }
}

// The chips

function showCount() {
  workbench.message = finishYaafr ? "HELP!" : `SAVED ${countSaved()}/${score.saved}`;
}

const countSaved = () => cured.filter((isCured, i) => isCured && i !== YAAFR_CHIP).length;
const isEveryoneSaved = () => countSaved() === score.saved;

/** After the last patient, the visitor chooses how to celebrate. */
function checkEnd() {
  if (score.seconds || !isEveryoneSaved()) return;
  score.seconds = (performance.now() - score.start) / 1000;
  finale.score = { ...score };
  saveGame();
  setTimeout(() => finale.open(), FINALE_DELAY_MS);
}

// The end

/** The chip of Yaafr itself is the last patient. The promise ends when the chip is back in its own board. */
async function rescueYaafr(isResumed) {
  await workbench.showBrokenYaafr(YAAFR_CHIP);
  const finished = new Promise((resolve) => { finishYaafr = resolve; });
  showCount();
  if (isResumed) return finished;
  cured[YAAFR_CHIP] = false;
  workbench.cured.delete(YAAFR_CHIP);
  rescuer.postMessage({ renew: YAAFR_CHIP });
  memories[YAAFR_CHIP] = null;
  workbench.sound.lament();
  workbench.showSocket(YAAFR_CHIP);
  showHint("Oh no! Your Yaafr stopped: its own ATmega328P has the wrong clock. The neighbours lend you theirs. Take the chip out of the broken Yaafr, next to the cards.");
  return finished;
}

function finishYaafrRescue() {
  workbench.brokenYaafr.setWorking(true);
  workbench.sound.jingle();
  showHint("Your Yaafr works again. You rescued the rescuer!");
  finale.score.isYaafrSaved = true;
  setTimeout(finishYaafr, FINALE_DELAY_MS);
  finishYaafr = null;
  showCount();
}

async function celebrate(choice) {
  const chips = PATIENTS.flatMap((_, i) => (i === YAAFR_CHIP || dead.has(i) ? [] : [i]));
  const hasGrave = PATIENTS.some(({ areFusesBroken }, i) => areFusesBroken && dead.has(i));
  workbench.message = isEveryoneSaved() ? "ALL SAVED" : "PARTY!";
  await workbench.celebration.start({ ...choice, chips, hasGrave });
  showCount();
}

function crown() {
  workbench.duck.crown();
  showHint("Quack! You saw every ending. From now on, call me Your Majesty.");
}

function markRescued(chip) {
  workbench.cured.add(chip);
  workbench.cards[chip].stamp("RESCUED", "#1d8a4b");
}

const markDead = (chip) => workbench.cards[chip].stamp("R.I.P.", "#33312c");

function showChip({ index, ...chip }) {
  chips[index] = chip;
  if (cured[index] || dead.has(index) || !PATIENTS[index].isCured(chip)) return;
  cured[index] = true;
  markRescued(index);
  showCount();
  workbench.sound.jingle();
  if (index === YAAFR_CHIP) showHint("The rescuer is rescued! Click on the chip to put it back in its own Yaafr.");
  else checkEnd();
  if (PATIENTS[index].program && PATIENTS[index].lockBits === undefined) showHint("Rescued, and its program is still there! Click on the chip to put it in its demo board.");
}

/** The duck knows what to do next, and shows the socket. */
function nextStep() {
  const repaired = repair();
  if (repaired) return repaired;
  const chip = inserted;
  if (!isPowered) {
    const { text, control } = powerProblem("yaafr");
    workbench.showControl(control);
    return `Quack. ${text}.`;
  }
  if (chip >= 0 && !cured[chip] && !dead.has(chip)) {
    const { socket, tip, lockBits, isSignatureBroken } = PATIENTS[chip];
    if (workbench.places[chip] === socket) {
      if (tip.includes("START") && !isSignatureBroken) workbench.showControl(lockBits ? "erase" : "start");
      return tip;
    }
    workbench.showSocket(chip);
    return `Quack. The pins fit, but this is the wrong style. Use socket ${socket}, ${SOCKET_PLACES[socket]}.`;
  }
  if (finishYaafr && cured[YAAFR_CHIP]) return "Quack. Click on the chip to put it back in its own Yaafr.";
  if (chip >= 0 && PATIENTS[chip].program && !finishYaafr) {
    workbench.showSocket(chip);
    return "Click on the chip to put it in its demo board, and connect the power of that board. If the chip is empty, load 'game-of-life.hex' from the laptop first.";
  }
  const waiting = workbench.chips.findIndex((_, i) => workbench.places[i] === "adapter" && !cured[i]);
  if (waiting >= 0) {
    workbench.showSocket(waiting);
    return `Now drag the adapter to socket X3, ${SOCKET_PLACES.X3}.`;
  }
  const next = PATIENTS.findIndex((_, i) => !cured[i] && !dead.has(i) && (i === YAAFR_CHIP) === Boolean(finishYaafr));
  if (next < 0) return "Quack! Every patient went home. Tip: pull the serial plug and switch the power off and on. Yaafr then works by itself.";
  const { device, socket } = PATIENTS[next];
  workbench.showSocket(next);
  if (next === YAAFR_CHIP) return `Take the ${device} out of the broken Yaafr, and put it in socket ${socket} of the other one. Or just click on the chip.`;
  if (socket === "adapter") return `Patient ${next + 1}, the ${device}, has no legs for a socket. Drag it to the adapter next to me. Or just click on the chip.`;
  return `Drag patient ${next + 1}, the ${device}, to socket ${socket}, ${SOCKET_PLACES[socket]}. Or just click on the chip.`;
}

// The demo boards

function startDemoBoard(kind) {
  if (demoBoards[kind].chip === undefined) return;
  const problem = powerProblem(kind);
  if (problem) {
    workbench.showControl(problem.control);
    showHint(`${problem.text}.`);
  } else if (dead.has(demoBoards[kind].chip)) showHint("This chip is dead. Ask the duck for a new one.");
  else rescuer.postMessage({ read: demoBoards[kind].chip });
}

function stopDemoBoard(kind) {
  demoBoards[kind].worker.postMessage({ stop: true });
  workbench.boards[kind].clear();
}

function runProgram({ index, flash }) {
  const kind = Object.keys(demoBoards).find((name) => demoBoards[name].chip === index);
  if (!kind || !workbench.boards[kind].isPowered) return;
  const { device } = PATIENTS[index];
  const megahertz = clockMegahertz(device, chips[index].fuses);
  if (!["ATtiny85", "AT90S1200"].includes(device)) showHint(`The ${device} fits, but there is no program in it for this board.`);
  else if (flash.every((byte) => byte === EMPTY)) showHint("The flash of this chip is empty. Load 'game-of-life.hex' from the laptop, with the chip in Yaafr.");
  else if (!megahertz) showHint("This chip has no clock, so its program does not run.");
  else {
    demoBoards[kind].worker.postMessage({ board: kind, flash, megahertz });
    if (kind === "players") showHint("Reaction Time Game: push your button when the blue light goes off. The keys are A and L.");
    else if (megahertz === 1) showHint("The program runs at 1 MHz, the factory clock. For 8 MHz, put the chip in Yaafr and type 'fuses E2 DF FF'.");
    else showHint(`The program runs at ${megahertz} MHz.`);
  }
}

function showRound({ type, winners, early }) {
  if (type !== "result") return;
  const names = winners.flatMap((wins, i) => (wins ? [`player ${i + 1}`] : [])).join(" and ");
  showHint(`${early ? "Too early! " : ""}${names ? `Point for ${names}.` : "Nobody wins."}`);
}

function createDemoBoard(kind) {
  const worker = new Worker("demo-board-worker.js", { type: "module" });
  worker.onerror = (event) => showError(event.message);
  worker.onmessage = ({ data }) => {
    if (data.error) showError(data.error);
    if (data.levels && !workbench.celebration.isParty && demoBoards[kind].chip !== undefined && workbench.boards[kind].isPowered) workbench.boards[kind].setLevels(data.levels);
    if (data.round) showRound(data.round);
    if (data.crashed) {
      workbench.boards[kind].clear();
      showHint("The program crashed. Did Yaafr write the complete file? 'erase' and 'hex flash' write it again.");
    }
  };
  demoBoards[kind] = { worker };
}

function pressDemoButton(kind, button, pressed) {
  if (kind === "players") {
    demoBoards.players.worker.postMessage({ button, pressed });
    return;
  }
  const { chip } = demoBoards.matrix;
  if (chip === undefined || !workbench.boards.matrix.isPowered) return;
  if (!hasResetPin(chips[chip].fuses)) {
    if (pressed) showHint("Nothing happens: the RESET pin of this chip is off.");
  } else if (pressed) stopDemoBoard("matrix");
  else startDemoBoard("matrix");
}

// The saved game

function currentGame() {
  const { supply, powered, celebration, brokenYaafr, camera, controls: view } = workbench;
  const ofBoards = (value) => Object.fromEntries(Object.keys(powered).map((board) => [board, value(board)]));
  return {
    chips: chips.map((chip, i) => ({ ...chip, ...(memories[i] && { program: toBase64(memories[i].flash), eeprom: toBase64(memories[i].eeprom) }) })),
    cured, dead: [...dead], places: workbench.places,
    exploded: Object.fromEntries(Object.entries(exploded).map(([board, parts]) => [board, parts.map(({ part }) => part)])),
    volts: ofBoards(voltsOf), plugs: ofBoards((board) => powered[board].plug.slider.isOn), controls,
    score, playSeconds: (performance.now() - score.start) / 1000,
    endings: finishYaafr && finale.endings, isYaafrWorking: brokenYaafr.isWorking, hasGrave: Boolean(celebration.grave),
    text: terminal.text, camera: camera.position.toArray(), target: view.target.toArray(), isSoundOn: workbench.sound.on,
  };
}

function saveGame() {
  if (!isRestarting) save({ game: currentGame(), finished: finale.finished });
}

/** Starts a new game. The browser still knows that the visitor finished a game. */
function restart() {
  if (!confirm("Start again with all patients?")) return;
  forgetGame();
  location.reload();
}

function forgetGame() {
  isRestarting = true;
  save({ finished: finale.finished });
}

/** Restores what showChip() needs, before the emulator tells about the chips. */
function resumePatients({ cured: oldCured, dead: oldDead, score: oldScore, chips: oldChips }) {
  Object.assign(score, oldScore);
  oldCured.forEach((isCured, i) => {
    cured[i] = isCured;
    if (isCured) markRescued(i);
  });
  for (const chip of oldDead) {
    dead.add(chip);
    workbench.markBurnt(chip);
    markDead(chip);
  }
  oldChips.forEach(({ program, eeprom }, i) => {
    if (program !== undefined) memories[i] = { flash: fromBase64(program), eeprom: fromBase64(eeprom) };
  });
}

/** Restores the workbench. The emulator runs now. */
function resumeWorkbench(game) {
  const { supply, powered, rescuer: board, celebration } = workbench;
  for (const name of Object.keys(powered)) {
    supply.outputs[name].setVolts(game.volts[name]);
    powered[name].plug.slider.isOn = game.plugs[name];
    if (game.exploded[name]) {
      exploded[name] = WEAK_PARTS.filter(({ part }) => game.exploded[name].includes(part));
      powered[name].scorch.visible = true;
    }
    updatePower(name);
  }

  Object.assign(controls, game.controls);
  board.eraseSwitch.slider.isOn = !controls.isEraseAllowed;
  board.modeSwitch.slider.isOn = controls.isHvsp;
  board.serial.isOn = controls.hasTerminal;
  rescuer.postMessage(controls);
  terminal.setConnected(controls.hasTerminal);
  terminal.text = "";
  terminal.write(game.text);

  if (game.endings) finale.play(game.endings, true);
  else if (game.isYaafrWorking) workbench.showBrokenYaafr(YAAFR_CHIP).then(() => workbench.brokenYaafr.setWorking(true));
  if (game.hasGrave) celebration.showGrave();
  workbench.restore(game);
  score.start = performance.now() - game.playSeconds * 1000;
  showCount();
}

// The page

const events = {
  moved(index, from, to) {
    if (index === YAAFR_CHIP && cured[index] && finishYaafr && to === "home") finishYaafrRescue();
    if (demoBoards[from]) {
      stopDemoBoard(from);
      demoBoards[from].chip = undefined;
    }
    if (demoBoards[to]) {
      demoBoards[to].chip = index;
      startDemoBoard(to);
    }
    if (workbench.inserted === inserted && index !== inserted) return;
    inserted = workbench.inserted;
    connectChip();
    oldColor = cured[inserted] && !ledHistory.length ? null : ledColor(ledHistory.at(-1) ?? { red: 0, green: 0 });
    ledHistory = [];
  },
  plug: updatePower,
  knob(board) {
    showVolts(board);
    updatePower(board);
  },
  serial(isOn) {
    controls.hasTerminal = isOn;
    terminal.setConnected(isOn);
    rescuer.postMessage(controls);
  },
  start(isPressed) {
    if (isPressed && namingStep() === "rescue") showHint("START makes Yaafr forget the name. Choose the device again on the laptop, and then click on 'rescue'.");
    ledHistory = [];
    oldColor = null;
    rescuer.postMessage({ start: isPressed });
  },
  erase(isAllowed) {
    controls.isEraseAllowed = isAllowed;
    rescuer.postMessage(controls);
    showHint(isAllowed ? "SW2 is on ERASE: Yaafr can erase a locked chip. Push START." : "SW2 is on PRESERVE: Yaafr keeps the program.");
  },
  mode(isHvsp) {
    controls.isHvsp = isHvsp;
    rescuer.postMessage(controls);
    showHint(isHvsp ? "SW5 is on HVSP. Older firmware needs this for chips of 8 and 14 pins." : "SW5 is on HVPP: this firmware uses it for all chips.");
  },
  button: pressDemoButton,
  duck: () => showHint(nextStep()),
  laptop: () => terminal.focus(),
};

function createTerminal() {
  const command = (text) => ({ label: text, text: () => `${text}\r` });
  return new Terminal((input) => rescuer.postMessage({ input }), [
    command("help"), command("detect"), command("repair"), command("rescue"), command("fuses E2 DF FF"),
    command("read flash 0000"), command("device ATmega32"), command("device auto"), command("erase"),
    {
      label: "game-of-life.hex",
      title: "Send 'hex flash' and the file. The flash must be empty.",
      text: () => `hex flash\r${intelHex(programs["game-of-life"])}`,
    },
  ]);
}

function connectPage(isSoundOn) {
  for (const button of document.querySelectorAll("[data-view]")) {
    button.onclick = () => {
      workbench.flyTo(button.dataset.view);
      if (button.dataset.view === "laptop") terminal.focus();
    };
  }

  const sound = element("sound");
  sound.onclick = () => {
    const on = sound.getAttribute("aria-pressed") !== "true";
    sound.setAttribute("aria-pressed", on);
    workbench.sound.setOn(on);
  };
  if (isSoundOn) sound.click();
  element("restart").onclick = restart;
  element("help").onclick = events.duck;

  for (const type of ["keydown", "keyup"]) {
    addEventListener(type, ({ key, repeat, target }) => {
      const button = PLAYER_KEYS[key.toLowerCase()];
      if (button === undefined || repeat || target.matches("input, textarea")) return;
      workbench.boards.players.press(button, type === "keydown");
      pressDemoButton("players", button, type === "keydown");
    });
  }
}

async function download(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`cannot load ${path} (HTTP ${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

async function start() {
  rescuer = new Worker("rescuer-worker.js", { type: "module" });
  rescuer.onerror = (event) => showError(event.message);
  terminal = createTerminal();
  const names = PATIENTS.flatMap(({ program }) => program ?? []);
  const [firmware, scene] = await Promise.all([
    download("firmware.bin"),
    Workbench.load(element("stage"), terminal.page, PATIENTS, events),
    ...names.map(async (name) => { programs[name] = await download(`demo-board/${name}.bin`); }),
  ]);
  workbench = scene;
  const { game, finished = {} } = load();
  finale = new Finale(finished, { rescueYaafr, celebrate, crown, isEveryoneSaved });
  if (finale.hasSeenAll) workbench.duck.crown();
  if (game) resumePatients(game);
  showCount();
  for (const kind of Object.keys(workbench.boards)) createDemoBoard(kind);

  rescuer.onmessage = ({ data }) => {
    if (data.error) showError(data.error);
    if (data.output) terminal.write(data.output);
    if (data.leds) showLeds(data.leds);
    if (data.scope) showScope(data.scope);
    if (data.chip) showChip(data.chip);
    if (data.memory) memories[data.memory.index] = data.memory;
    if (data.program) runProgram(data.program);
    if (data.chips) data.chips.forEach(showChip);
    if (data.ready) {
      workbench.start();
      window.laptop = workbench.laptop;
      console.info(`Another laptop? Type: laptop.style = "clam". The styles are: ${workbench.laptop.styles.join(", ")}`);
      score.start = performance.now();
      if (game) {
        try {
          resumeWorkbench(game);
        } catch (error) {
          forgetGame(); // The saved game is damaged
          throw error;
        }
      }
      connectPage(game?.isSoundOn ?? true);
      addEventListener("pagehide", saveGame);
      document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });
    }
  };
  const patients = PATIENTS.map(({ device, fuses, lockBits, isSignatureBroken, areFusesBroken, program }, i) => {
    const { fuses: oldFuses, lockBits: oldLockBits } = game?.chips[i] ?? {};
    const saved = game && { fuses: oldFuses, lockBits: oldLockBits, ...(memories[i] && { program: memories[i].flash, eeprom: memories[i].eeprom }) };
    return { device, fuses, lockBits, isSignatureBroken, areFusesBroken, program: programs[program], saved };
  });
  rescuer.postMessage({ firmware, patients });
}

start().catch((error) => showError(error.message));
