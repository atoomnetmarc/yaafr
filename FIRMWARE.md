# Firmware design

This document describes the design of the open source firmware for Yaafr. [Firmware/README.md](Firmware/README.md) describes how to use it.

The Atmega Fusebit Doctor firmware works on this board too, but its source is not available. This document calls it the closed firmware.

The [device tables](DEVICES.md) show which devices are tested on hardware with the new firmware. The [simulator](Simulator/README.md) compares it with the datasheets and with the closed firmware.

The target is the device in the socket. HVPP is high voltage parallel programming, and HVSP is high voltage serial programming.

# Parts

| Part         | Place                                                                    | Contents                                                                                     |
| ------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Library      | [AVR_ISP_Programmer](https://github.com/atoomnetmarc/AVR_ISP_Programmer) | The HVSP and HVPP protocols, and the properties of each device                               |
| Command line | [SerialCLI](https://github.com/atoomnetmarc/SerialCLI)                   | The input of commands on the serial port                                                     |
| Firmware     | [`Firmware/`](Firmware/README.md), a PlatformIO project                  | The pins of this board, the rescue, the switches, the LEDs, the commands and the serial port |

The library knows how to talk to a device. The firmware knows this board and decides what to do. Its source files are:

| File in `Firmware/src` | Contents                                           |
| ---------------------- | -------------------------------------------------- |
| `main.cpp`             | The start, and the choice between text and avrdude |
| `Serial.cpp`           | The serial port                                    |
| `Panel.cpp`            | The LEDs and SW2                                   |
| `Target.cpp`           | The device in the socket, and its flash and EEPROM |
| `Rescue.cpp`           | The rescue, the repair and the diagnosis           |
| `Commands.cpp`         | The commands of the terminal                       |
| `Stk500.cpp`           | The protocol of avrdude                            |

# Rescue

1. Detect the device. See [Detection](#detection).
2. Print the signature, the fuse bits and the lock bits on the serial port.
3. When the device is locked, erase the chip. Lock bits prevent a change of the fuse bits, and a chip erase clears them (2545T, page 285, Table 28-1 "Lock bit byte", and page 292, 28.7.3 "Chip erase"). When switch SW2 does not allow an erase, stop and report this.
4. Write the default fuse bits, read them back and compare. When the device is not locked and already has its default fuse bits, write nothing.
5. Show the result with the LEDs and on the serial port.

The closed firmware also erases a device that is not locked. The new firmware keeps the program in that device.

# Diagnosis and repair

The firmware reads the fuse bits and tells why a device does not answer on ISP:

- RSTDISBL or DWEN is programmed, or SPIEN is not programmed. The command `repair` changes only these bits, so the program and the other fuse bits stay.
- CKSEL, RCEN or the lack of an internal oscillator makes an external clock necessary. `repair` does not change this, because the device can work in its own circuit. A rescue selects the default clock.
- The clock is slow. The SCK period is more than 4 clock cycles (8271G, page 299, 28.8 "Serial Downloading"), and CKDIV8 can divide the clock by 8. The limit is then 4 kHz for 128 kHz, and 1 kHz for 32 kHz. The diagnosis gives 1 kHz, because the library does not tell these clocks apart.

The library contains the positions of these bits and the clock sources of each device. `test/avrdude.py` in the library compares them with avrdude.

# Flash and EEPROM

The commands `read`, `write` and `hex` read and write the memories of the target. They are for tests and for small programs, and make an ISP programmer unnecessary for a device without ISP.

- The firmware does not erase the memory by itself. Writing can only change a 1 to a 0. The firmware reads back what it writes, so it reports a memory that is not erased.
- The flash of most devices has pages. The firmware reads the page, changes the given bytes and writes the page. The other bytes keep their value.
- The firmware writes the EEPROM byte by byte.
- `hex` answers each Intel HEX record with one character, so a program can also send the file record by record.
- The serial port is faster than the memory of some devices. The firmware stops the terminal with XOFF when its receive buffer has 128 characters, and continues with XON when the buffer is empty. The buffer has 512 characters, because a terminal sends more characters after XOFF.

# Detection

Switch SW5 stays in the HVPP position. In the HVSP position it connects ~OE to XTAL1, and HVPP does not work.

The firmware tries each protocol with each way to enter programming mode, until it reads a known signature. It switches the target off between two attempts. These attempts do not erase or write anything.

The protocols, in this order:

1. HVPP.
2. HVPP for a device with XA1 and BS2 on one pin.
3. HVSP.
4. HVSP with 16 clock pulses for each bit, for the ATtiny15.

HVPP goes first, because an HVSP device gets no clock pulses during HVPP and does nothing.

The ways to enter programming mode, in this order:

1. 12 V follows 40 us after VCC.
2. 12 V follows after 100 us and 6 clock pulses.
3. 12 V comes at the same time as VCC. This is for a device with a disabled RESET pin, or with a clock source that does not accept the pulses.

The detection can find a device in another way than its own. The library then enters programming mode again, in the way of the device. When the device does not answer to that, the library uses the way that works.

The signature gives the device, and the device gives the protocol and the default fuse bits. When the signature is broken, the user names the device with a command.

# Pins

These connections come from the PCB file. The microcontroller is an ATmega328P. PB6 and PB7 are data lines, so there is no crystal and the firmware runs on the internal oscillator.

| Signal                      | Pin       | Remark                   |
| --------------------------- | --------- | ------------------------ |
| DATA0 - DATA7               | PB0 - PB7 |                          |
| RDY/~BSY, SCI               | PC0       |                          |
| BS1, SDO                    | PC1       |                          |
| XA0, SII                    | PC2       | Shared with an LED       |
| XA1, SDI                    | PC3       | Shared with an LED       |
| ERASE                       | PC4       | SW2, low allows an erase |
| PAGEL                       | PC5       | Clock of the ATtiny15    |
| RXD, TXD                    | PD0, PD1  |                          |
| ~OE                         | PD2       |                          |
| XTAL1                       | PD3       |                          |
| ~WR                         | PD4       |                          |
| 5 V of the target           | PD5       | Low is on                |
| BS2                         | PD6       |                          |
| 12 V on RESET of the target | PD7       | High is on               |

The board has these special cases:

- **20-pin sockets**: XA1 of the device connects to BS2 (PD6), not to XA1 (PC3) (0838H, page 38, Table 14 "Pin Name Mapping"). On the ATtiny2313 and the ATtiny26, this pin is also BS2, and PAGEL shares a pin with BS1 (2543L, page 161, Table 71 "Pin Name Mapping"; 1477K, page 110, Table 54 "Pin Name Mapping").
- **14-pin socket for the ATtiny24**: PA2 connects to ~WR. PA2 must be low to enter programming mode (8006H, page 167, Table 19-14 "Pin Values Used to Enter Programming Mode").
- **8-pin socket**: the clock pin PB3 of the ATtiny15 connects to PAGEL, not to SCI (1187H, page 1, "Pin Configuration").
- **RESET of the target**: the board can make it 0 V or 12 V, not 5 V.

# Differences between devices

The library stores these differences as data.

## Enter programming mode

- ATtiny13, ATtiny24, ATtiny25, ATtiny48, ATtiny2313, ATtiny4313, ATmega48 and ATmega328: 12 V follows 20 - 60 us after VCC.
  - 2535J, page 109, 17.7.1 "High-Voltage Serial Programming Algorithm"
  - 8006H, page 168, 19.7.1 "Enter High-voltage Serial Programming Mode"
  - 2586Q, page 156, 20.7.1 "Enter High-voltage Serial Programming Mode"
  - 2543L, page 163, "Enter Programming Mode"
  - 2545T, page 291, 28.7.1 "Enter programming mode"
  - 8008H, page 193, 21.2.1 "Enter Programming Mode"
  - 8246B, page 186, 21.2.1 "Enter Programming Mode"
  - 8271G, page 292, 28.7.1 "Enter Programming Mode"
- ATtiny12, AT90S2323, and AT90S2343 when RCEN is not programmed: at least 4 clock pulses before the 12 V (1006F, page 51, and 1004D, page 39, "High-voltage Serial Programming Algorithm").
- ATmega8, and also ATmega16, ATmega32, ATmega162, ATmega324, ATmega8515, ATmega8535 and ATtiny261: at least 6 clock pulses before the 12 V. When RSTDISBL is programmed, VCC and 12 V come at the same time (2486AA, page 221, "Enter Programming Mode").
- ATtiny26: at least 60 us after VCC, 5 V on RESET before the 12 V (1477K, page 112, "Enter Programming Mode"). The board cannot make the 5 V, so the firmware skips it. The closed firmware skips it too, and rescues a real ATtiny26 (hardware test: [device tables](DEVICES.md)). With 12 V 20 us after VCC, the device answers, but most attempts give wrong flash reads. With 60 us or more, all reads are correct (hardware test with one device, 24 and 228 attempts).

## HVSP clock

- ATtiny15: 16 pulses for each bit (1187H, page 56, "High-voltage Serial Programming Algorithm").
- Other devices: 1 pulse for each bit (2586Q, page 157, Figure 20-5 "High-voltage Serial Programming Waveforms").

## Programming time

- The AT90S devices have no busy signal for a chip erase and for fuse bits. ~WR stays low for 5 - 15 ms for a chip erase, and for 1.0 - 1.8 ms for fuse bits (0841G, page 85, Table 30 "Parallel Programming Characteristics").
- ATmega103: no busy signal for a chip erase. ~WR stays low for 30 ms (0945I, page 107, Table 40 "Minimum WR Pulse Width for Chip Erase").
- The other devices have a busy signal. The longest time is 30 ms, for a chip erase of the ATmega163 (1142E, page 153, Table 59 "Parallel Programming Characteristics").

## Flash and EEPROM

- The AT90S devices, ATtiny12, ATtiny15 and ATtiny22 write each byte with its own pulse (0838H, page 39, "Programming the Flash"; 1006F, page 52, Table 23 "High-voltage Serial Programming Instruction Set").
- The other devices have a page buffer for the flash. Most devices latch the low byte and the high byte together (2545T, page 293, 28.7.4 "Programming the flash", step E).
- ATmega161, ATmega163 and ATtiny24 latch the low byte and the high byte separately (1142E, page 147, "Programming the Flash", steps D and F; 8006H, page 171, Table 19-16 "High-voltage Serial Programming Instruction Set").
- ATmega161, ATmega163 and ATmega323 have a page buffer for the flash, but not for the EEPROM (1142E, page 149, "Programming the EEPROM").
- ATmega2560 and ATmega2561: the flash address has a third byte, which BS2 selects (2549Q, page 332, 30.7.4 "Programming the Flash", step H).
- On the 20-pin devices, PAGEL is the same pin as BS1. The end of a high level on this pin latches the data. For this reason, the firmware loads the high address after the data (2543L, page 165, "Programming the Flash").

## Fuse bits and lock bits

- AT90S1200, AT90S2313, AT90S2323, AT90S2343, AT90S4414, AT90S8515 and AT90S8535: the fuse bits and the lock bits are read as one byte. The lock bits have other positions for reading than for writing (0841G, page 84, "Reading the Fuse and Lock Bits").
- AT90S2333 and AT90S4433: separate bytes (1042H, page 91, "Reading the Fuse and Lock Bits").
- The other devices have separate bytes, and 1, 2 or 3 fuse bytes.

# avrdude

The firmware answers the protocol of the Atmel STK500, version 2 (2591C). avrdude has two programmers for it: `stk500pp` for HVPP and `stk500hvsp` for HVSP.

- **Recognition**: a message starts with 0x1B, a sequence number, the size of the body and 0x0E (2591C, page 2, Table 3-1 "Common message format fields"). An arrow key also starts with 0x1B, but the rest is different. The firmware ignores it.
- **Flow control**: messages are binary data, so XON and XOFF are off. The host waits for each answer (2591C, page 2, 3 "Message Format"), and one message fits in the receive buffer.
- **Commands**: an HVSP command has the number of the HVPP command plus 0x10 (2591C, `command.h`). The firmware accepts both for each device, because it detects the device itself.
- **Control stack and times**: the host sends the pins and the times of the device. The firmware ignores them, because the library knows them.
- **Flash and EEPROM**: a byte 0xFF in a page keeps its value in the device. avrdude fills a page with 0xFF.
- **SW2**: in the PRESERVE position, the firmware refuses a chip erase, and also refuses to write the flash and the EEPROM. Writing without an erase can change a 1 to a 0, and damages the program. The commands of the terminal do not have this second limit.
- **Lock bits**: when lock bits 1 and 2 are both programmed, reading the flash and the EEPROM is not possible (2545T, page 285, Table 28-2 "Lock bit protection modes"). An ATtiny13 then gives the address as data (hardware test). The firmware refuses to read, so that a wrong backup does not look correct.
- **Silence**: after 2 seconds without a message, the firmware switches the target off. The next command switches it on again, but only when the same device is in the socket.
- **Calibration byte**: it is the high byte of address 0 in the signature address space (2545T, page 288, 28.4 "Calibration byte"). The firmware can only read it. The datasheet has no command to write it.

# Contradictions in the datasheets

- **ATtiny4313 and ATtiny2313A**: Table 20-5 gives 0010 as the default of CKSEL3..0 (8246B, page 180), but "Default Clock Source" says that the device is shipped with 0100 (8246B, page 27). The firmware writes 0100. The closed firmware does this too.
- **ATtiny24 and ATtiny261**: the table of the high fuse byte gives bit 6 for DWEN and also for SPIEN (8006H, page 160, Table 19-4; 8197C, page 169, Table 18-4). The firmware uses bit 5 for SPIEN, the only free bit. The instruction set of the ATtiny24 confirms this (8006H, page 173, note to Table 19-16).
- **AT90S2343**: the default of RCEN differs between versions (1004D, page 37, "Fuse Bits in AT90S/LS2343"). The firmware selects the internal oscillator, the default of the AT90LS2343-1. The device then works without an external clock.
- **AT90S2323 and AT90S2343**: it is not clear if the programming time starts before or after ~WR goes high (1004D, page 40, Table 16 "High-voltage Serial Programming Instruction Set"). The firmware waits both times.

The closed firmware writes other default fuse bits for the ATmega323: F1 99. The datasheet gives F2 9F (1457G, pages 187 and 188, "Fuse Bits").

# Hardware test

Do these tests in this order, and stop when one fails. The steps go from no risk to the largest change.

1. **Power**: measure VCC and 12 V of the target with an oscilloscope and an empty socket, during the command `detect`. 12 V must follow 40 us after VCC in the first attempt. The voltages must drop to 0 V in the 50 ms between two attempts. This time is an estimate.
2. **Signature**: run `detect` for one device in each socket. This does not change the target.
3. **Fuse bits**: run `fuses default` for the same devices.
4. **Lock bits**: run `lock FC` and `rescue` for the same devices. Use `lock F9` for the AT90S devices, the ATtiny12 and the ATtiny15.
5. **Flash and EEPROM**: run `erase`, `write flash 0 A5 5A` and `write eeprom 0 A5` for the same devices.
6. **avrdude**: read the signature, the calibration byte and the flash, and write the flash and the EEPROM of one HVPP and one HVSP device.
7. **All devices**: run `rescue` for each device in the [tables of the sockets](DEVICES.md#devices-for-the-sockets).

# Limitations

- The firmware supports 117 devices. [DEVICES.md](DEVICES.md) shows which devices are tested on hardware, and which only in the simulator. The closed firmware supports 145 devices.

# Sources

- 0838H: Atmel AT90S1200 datasheet, revision 0838H (03/02).
- 0841G: Atmel AT90S8515 datasheet, revision 0841G (09/01).
- 0945I: Atmel ATmega103 datasheet, revision 0945I (02/07).
- 1004D: Atmel AT90S2323/2343 datasheet, revision 1004D (09/01).
- 1006F: Atmel ATtiny11/12 datasheet, revision 1006F (06/07).
- 1042H: Atmel AT90S4433 datasheet, revision 1042H (04/03).
- 1142E: Atmel ATmega163 datasheet, revision 1142E (02/03).
- 1187H: Atmel ATtiny15L datasheet, revision 1187H (09/07).
- 1457G: Atmel ATmega323 datasheet, revision 1457G (09/03).
- 1477K: Atmel ATtiny26 datasheet, revision 1477K (08/10).
- 2486AA: Atmel ATmega8 datasheet, revision 2486AA (02/2013).
- 2535J: Atmel ATtiny13 datasheet, revision 2535J (08/10).
- 2543L: Atmel ATtiny2313 datasheet, revision 2543L (08/10).
- 2545T: Atmel ATmega48/88/168 datasheet, revision 2545T (05/2011).
- 2549Q: Atmel ATmega640/1280/1281/2560/2561 datasheet, revision 2549Q (02/2014).
- 2586Q: Atmel ATtiny25/45/85 datasheet, revision 2586Q (08/2013).
- 2591C: Atmel application note AVR068 "STK500 Communication Protocol", revision 2591C (06/06), with the file `command.h` from AVR068.zip.
- 8006H: Atmel ATtiny24/44/84 datasheet, revision 8006H (10/09).
- 8008H: Atmel ATtiny48/88 datasheet, revision 8008H (04/11).
- 8197C: Atmel ATtiny261A/461A/861A datasheet, revision 8197C (05/11).
- 8246B: Atmel ATtiny2313A/4313 datasheet, revision 8246B (09/11).
- 8271G: Atmel ATmega48A/PA/88A/PA/168A/PA/328/P datasheet, revision 8271G (02/2013).
