// Runs a chip on a demo board, with the emulator of AVR-demo-board.
//
// Receives { board: "matrix" | "players", flash, megahertz } to start, { stop: true } and { button, pressed }.
// Posts { levels: Float32Array } for each update, { round } from round.js, { crashed: true } and { error: string }.

import createEmulator from "./demo-board/emulator.js";
import { Rounds } from "./demo-board/round.js";

const STEP_MS = 16;
const MAX_LAG_MS = 100; // The program runs slower when the computer is later than this
const LEDS = { matrix: 128, players: 6 };

let run = null; // The chip that runs

function step(current) {
  if (current !== run) return;
  const { emulator, board, cyclesPerMs, rounds } = current;
  const now = performance.now();
  current.time = Math.max(current.time, now - MAX_LAG_MS);
  let ms = 0;
  while (current.time < now && performance.now() - now < STEP_MS) {
    if (!emulator._demo_run(cyclesPerMs)) {
      postMessage({ crashed: true });
      return;
    }
    current.time++;
    ms++;
    rounds?.update(++current.simulatedMs, emulator._demo_player_leds());
  }
  if (ms) {
    const levels = (rounds ? emulator._demo_player_levels() : emulator._demo_matrix_levels()) / 4;
    postMessage({ levels: emulator.HEAPF32.slice(levels, levels + LEDS[board]) });
  }
  setTimeout(step, current.time < performance.now() - STEP_MS ? 0 : STEP_MS, current);
}

async function start({ board, flash, megahertz }) {
  const current = { board, cyclesPerMs: megahertz * 1000, simulatedMs: 0 };
  run = current;
  current.emulator = await createEmulator();
  const init = board === "matrix" ? "_demo_init_matrix" : "_demo_init_players";
  if (current.emulator[init]() !== 0) throw new Error("cannot start the emulator of the demo board");
  const { HEAPU8, _demo_flash } = current.emulator;
  HEAPU8.set(flash.subarray(0, board === "matrix" ? 8192 : 1024), _demo_flash());
  if (board === "players") current.rounds = new Rounds((round) => postMessage({ round }));
  current.time = performance.now();
  step(current);
}

function press({ button, pressed }) {
  if (!run?.rounds) return;
  run.emulator._demo_press(button, pressed);
  if (pressed) run.rounds.press(run.simulatedMs, button);
}

onmessage = ({ data }) => {
  if (data.board) start(data).catch((error) => postMessage({ error: error.message }));
  else if (data.stop) run = null;
  else press(data);
};
