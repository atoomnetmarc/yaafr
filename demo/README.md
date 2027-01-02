# Yaafr browser demo

This demo runs the Yaafr firmware on an emulated ATmega328P in the browser. The page shows a workbench in three.js, with chips that need a rescue. The visitor installs nothing.

The firmware is real. The board and the chips are the model of the [simulator](../Simulator/README.md). The magic smoke is not real.

| Object | What the visitor can do |
| ------ | ----------------------- |
| Patients | Drag a chip to a socket or a demo board, or click on it. Each card tells what is wrong |
| Yaafr | Push START, move SW2 and SW5, and pull the power plug or the serial plug |
| Power supply | Turn the knobs of the outputs for Yaafr, the matrix board and the game board. A wrong voltage breaks things |
| TQFP-32 adapter | Put the ATmega48 in it, and put the adapter in socket X3 |
| Laptop | Type commands in the serial terminal, also with the keys of the laptop, or click on the cheat sheet. Push the power button |
| Oscilloscope | See the 5 V, the 12 V, RDY/SCI and XA1/SDI of the last rescue. Its probes are on header J2 |
| Demo boards | Connect the power plug, and run the program of a rescued ATtiny85 or AT90S1200. The keys `A` and `L` are the buttons of the game |
| Rubber duck | Ask what to do next |

# Patients

| Chip | Problem | Solution |
| ---- | ------- | -------- |
| ATtiny85 | The RESET pin is off | START, or `repair` to keep the clock of 8 MHz |
| ATmega328P | It waits for an external clock | START |
| ATtiny85 | It is locked | SW2 in the position ERASE, and START |
| AT90S1200 | ISP is off | START or `repair` |
| ATmega32 | The signature is broken, and ISP is off | `device ATmega32`, and then `rescue` or `repair` |
| ATmega48 | debugWIRE is on | START or `repair` |
| ATmega8515 | It waits for a watch crystal | START |
| ATtiny26 | The RESET pin is off | START or `repair` |
| ATtiny84 | debugWIRE is on | START or `repair` |
| ATtiny13 | The fuse bits are broken | None |

The chips keep their flash, so a rescued chip runs its own program on a demo board. An erased chip is empty. To load a program, use `game-of-life.hex` on the cheat sheet.

# The end

After nine rescues, the visitor chooses one or more endings. The button "Celebrate" opens the choice again.

| Ending | What happens |
| ------ | ------------ |
| Party | Colored lights, confetti, music and a dancing duck |
| Diploma | A picture with the time, the damage and a title. The visitor can save it |
| Parade | The patients walk behind the duck. The ATtiny13 gets a gravestone when it is dead |
| One more patient... | Yaafr itself stops. The visitor rescues its ATmega328P with a second Yaafr |

The duck wears a crown after all four endings. The name on the diploma stays in the browser.

# Saved game

The browser keeps the game in its local storage. After a reload, the visitor continues with the same chips, memories, voltages and camera. The firmware starts again, as after a power cut. "Start again" removes the game, but not the last finished score and the endings that the visitor saw, so "Celebrate" stays available. The name on the diploma is not saved.

# Laptop

The laptop is a QuBit-V Q5, a RISC-V quantum computer that does not exist. Its power button does not change the firmware. A click on the start screen skips it.

Choose another appearance in the console of the browser: `laptop.style = "clam"`. `laptop.styles` gives the names: `cyberdeck` (default), `thinkpad`, `future`, `clam` and `t14`. The browser keeps the choice.

| File in `www/scene/` | Purpose |
| -------------------- | ------- |
| `laptop.js` | Screen, power and typing |
| `laptop-styles.js` | The appearances |
| `laptop-boot.js` | The pictures of the start and the stop |
| `keyboard.js` | The layouts and the moving keys |

# Power supply

The outputs start at the correct voltage: 12 V for Yaafr, and 9 V for the demo boards.

| Voltage | Result |
| ------- | ------ |
| Less than 7 V | The board does not work: the L7805 needs 2 V more than its output of 5 V |
| Less than 11.5 V on Yaafr | The chip does not go into programming mode: this is the minimum of VPP, the programming enable voltage |
| More than 13 V on Yaafr | The chip burns when Yaafr puts this voltage on its RESET pin: this is the absolute maximum rating |
| More than 16 V | The capacitor of 100 uF 16 V at the power input of the board explodes |
| More than 35 V | The L7805 explodes too: this is the absolute maximum rating of its input |

The limits come from the datasheets of the chips and of the ST L7800 series, and from the schematics of the boards. The model does not include the voltage across the diode at the power input. Real parts often survive a bit more than their maximum.

The rubber duck replaces a broken part when the voltage is safe again.

# Build and run

You need PlatformIO, avr-gcc with avr-libc, [Emscripten](https://emscripten.org/), Python 3, curl and Node.js. Clone these next to this repository:

- [AVR-demo-board](https://github.com/atoomnetmarc/AVR-demo-board)
- The `EOL` branch of [simavr](https://github.com/buserror/simavr/tree/EOL)

Or set `AVR_DEMO_BOARD` to the absolute path of another checkout, and `SIMAVR` to the absolute path of the folder `simavr` in another checkout. `EMCC` and `PIO` set other commands. Run in this folder:

```
./build.sh
node test.mjs
python3 -m http.server -d dist
```

Open <http://localhost:8000>. The folder `dist` is a static site.

Run `./assemble.sh` after a change in `www`.

# How it works

| File | Purpose |
| ---- | ------- |
| `build.sh` | Builds the firmware, the emulator and the demo boards, downloads three.js, and calls `assemble.sh` |
| `assemble.sh` | Puts the site in `dist` |
| `src/demo.c` | Connects simavr and the simulator to the page |
| `model/build.sh` | Makes the models and pictures of the boards in `www/assets` from the KiCad files. Needs KiCad 10 and ImageMagick |
| `test.mjs` | Tests the emulator with all patients |
| `www/main.js` | Connects the page, the workbench and the emulators |
| `www/finale.js` | The choice of the endings, and the diploma |
| `www/storage.js` | Saves the game in the browser |
| `www/patients.js` | The chips and their problems |
| `www/rescuer-worker.js` | Runs the firmware in a web worker |
| `www/demo-board-worker.js` | Runs a chip on a demo board, with the emulator of AVR-demo-board |
| `www/terminal.js` | The serial terminal |
| `www/scene/` | The 3D scene |

# Licenses

The files in this folder have the license of this repository, Apache-2.0. simavr is GPL-3.0, so the compiled files `emulator.wasm` are available under the GPL-3.0. Their source is this repository, AVR-demo-board and the `EOL` branch of simavr. [three.js](https://threejs.org) has the MIT license. The models of the parts come from the [KiCad libraries](https://www.kicad.org/libraries/license/). The folder `dist/licenses` contains the license texts.
