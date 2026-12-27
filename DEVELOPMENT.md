# Development

- [FIRMWARE.md](FIRMWARE.md) describes the design of the firmware, and [Firmware/](Firmware/README.md) contains it.
- The [simulator](Simulator/README.md) runs firmware for this board on a PC.
- [HARDWARE.md](HARDWARE.md) describes the board.

## Rules

- Base every hardware fact in documentation and code on a primary source: a datasheet, a reference manual, or a hardware test.
- Cite the source next to the fact: document number with revision, page, and section title.
- Use only Atmel-branded documents, not Microchip-branded revisions.
- List each cited document under "Sources" in the file that cites it.
- Mark a fact without a source as unverified. Do not design on undocumented behavior.
- Use the PCB file in [`Kicad/`](Kicad/) as the source for the connections of the board.
- Treat the behavior of closed firmware as a hint, not as a source. When it differs from the datasheet, do a hardware test first.
- Run `clang-format -i` on new or modified source files after editing.
- Run `clang-tidy` on new or modified source files, and fix the warnings.
- Run `prettier --write` on new or modified markdown files after editing.
- Run [`Simulator/run.sh`](Simulator/run.sh) after a change in the firmware or the simulator.
