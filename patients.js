// The chips that wait for a rescue.
//
// `socket` is the socket of Yaafr, or the adapter for a TQFP-32 chip in socket X3.
// `fuses` are the fuse bytes in the chip, and `isCured` tells when the chip is good again. `program` is the program in its flash,
// and `demoBoard` is the board that can run it.

const isIspOn = (highFuse) => (highFuse & 0x20) === 0;

export const PATIENTS = [
  {
    device: "ATtiny85", pins: 8, socket: "X7", program: "game-of-life", demoBoard: "matrix",
    fuses: [0xe2, 0x5f, 0xff],
    note: ["I needed one more", "I/O pin, so I switched", "RESET off. Oops."],
    tip: "RSTDISBL is on, so ISP is impossible. Push START. Or type 'repair' on the laptop: that keeps the 8 MHz clock.",
    isCured: ({ fuses }) => (fuses[1] & 0x80) !== 0,
  },
  {
    device: "ATmega328P", pins: 28, socket: "X3",
    fuses: [0xe0, 0xd9, 0xff],
    note: ["I clicked on 'external", "clock'. There is no", "external clock."],
    tip: "This chip waits for a clock that never comes. 'repair' does not change the clock, but START does.",
    isCured: ({ fuses }) => (fuses[0] & 0x0f) !== 0,
  },
  {
    device: "ATtiny85", pins: 8, socket: "X7", program: "matrix-text-scroller", demoBoard: "matrix", lockBits: 0xfc,
    fuses: [0xe2, 0xdf, 0xff],
    note: ["It scrolls a text, but", "it refuses my new", "program. Locked?"],
    tip: "This chip is locked. Click on switch SW2, next to START, to allow an erase. Then push START. The program is gone after that.",
    isCured: ({ lockBits }) => lockBits === 0xff,
  },
  {
    device: "AT90S1200", pins: 20, socket: "X4", program: "reaction-time-game", demoBoard: "players",
    fuses: [0x21, 0, 0],
    note: ["Born in 1997. ISP is", "off. My game is still", "in there, please help!"],
    tip: "SPIEN is off. 'repair' and START both switch ISP on, and they keep the game.",
    isCured: ({ fuses }) => isIspOn(fuses[0]),
  },
  {
    device: "ATmega32", pins: 40, socket: "X1", isSignatureBroken: true,
    fuses: [0xe1, 0xb9, 0],
    note: ["It forgot its own name", "(signature FF FF FF).", "I know: ATmega32."],
    tip: "Yaafr cannot read the name of this chip. On the laptop, click on 'device ATmega32' and then on 'rescue'. Do not push START after that, because Yaafr then forgets the name.",
    isCured: ({ fuses }) => isIspOn(fuses[1]),
  },
  {
    device: "ATmega48", pins: "QFP32", socket: "adapter",
    fuses: [0x62, 0x9f, 0xff],
    note: ["I tried debugWIRE. Now", "ISP does not answer.", "And I am so small!"],
    tip: "debugWIRE is on, so ISP is off. 'repair' and START both switch debugWIRE off.",
    isCured: ({ fuses }) => (fuses[1] & 0x40) !== 0,
  },
  {
    device: "ATmega8515", pins: 40, socket: "X2",
    fuses: [0xe9, 0xd9, 0],
    note: ["I selected a watch", "crystal as my clock. I", "do not have a crystal."],
    tip: "This chip waits for a watch crystal. Push START: that selects the clock inside the chip.",
    isCured: ({ fuses }) => (fuses[0] & 0x0f) >= 1 && (fuses[0] & 0x0f) <= 4,
  },
  {
    device: "ATtiny26", pins: 20, socket: "X5",
    fuses: [0xe1, 0xe7, 0],
    note: ["11 sensors, 10 pins.", "So I used RESET too.", "It worked. Once."],
    tip: "RSTDISBL is on, so ISP is impossible. 'repair' and START both switch the RESET pin on.",
    isCured: ({ fuses }) => (fuses[1] & 0x10) !== 0,
  },
  {
    device: "ATtiny84", pins: 14, socket: "X6",
    fuses: [0x62, 0x9f, 0xff],
    note: ["The debugger was so", "handy! Then its battery", "died, and so did ISP."],
    tip: "debugWIRE is on, so ISP is off. 'repair' and START both switch debugWIRE off.",
    isCured: ({ fuses }) => (fuses[1] & 0x40) !== 0,
  },
  {
    device: "ATtiny13", pins: 8, socket: "X7", areFusesBroken: true,
    fuses: [0x6a, 0xfe, 0],
    note: ["Plus and minus were", "swapped. Only for one", "minute. Any hope?"],
    tip: "Red flashes: the rescue failed. Some chips do not come back.",
    isCured: () => false,
  },
  {
    // The chip of Yaafr itself, for the end. It has no card, and waits in the broken Yaafr.
    device: "ATmega328P", pins: 28, socket: "X3", isYaafr: true,
    fuses: [0xe0, 0xd9, 0xff],
    tip: "The chip of your own Yaafr waits for a clock that never comes. Push START on the Yaafr of the neighbours.",
    isCured: ({ fuses }) => (fuses[0] & 0x0f) !== 0,
  },
];

/** The clock of a chip on its demo board: a crystal of 10 MHz for the ATtiny85 and of 8 MHz for the AT90S1200. 0 when the clock does not run. */
export function clockMegahertz(device, fuses) {
  if (device === "AT90S1200") return fuses[0] & 1 ? 8 : 1;
  const source = fuses[0] & 0x0f;
  const megahertz = source === 0 ? 0 : source === 1 ? 16 : source < 8 ? 8 : 10;
  return fuses[0] & 0x80 ? megahertz : megahertz / 8;
}

/** True when the RESET pin of the ATtiny85 resets the chip. */
export const hasResetPin = (fuses) => (fuses[1] & 0x80) !== 0;
