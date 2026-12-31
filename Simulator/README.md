# Simulator

This simulator runs firmware for the Yaafr board on a PC, without hardware. [simavr](https://github.com/buserror/simavr) runs the ATmega328P, and `board.c` simulates the board and the target. The target is the device in the socket.

It checks the [firmware of this repository](../Firmware/README.md), and shows how the closed firmware of the Atmega Fusebit Doctor behaves.

# Usage

Install GCC, avr-binutils, avrdude, curl, simavr, libelf and PlatformIO. Then run all checks in this directory:

```
./run.sh
```

`AVRDUDE=path ./run.sh` uses another avrdude. avrdude 8.3 and older cannot write flash pages of 256 bytes, so the script skips these checks.

The script builds the firmware of this repository. It also downloads the Atmega Fusebit Doctor firmware 2.11 from the [archive](https://github.com/SukkoPera/avr-fusebit-doctor/). Its license does not allow commercial use, so the file is not in this repository.

Run one device to see the serial output of the firmware and the log of the target. `own` is the firmware of this repository, and `closed` is the Atmega Fusebit Doctor firmware:

```
./run.sh own ATtiny85
./run.sh closed ATmega48 locked preserve
./run.sh own ATmega48 "input=detect|fuses 62 DF FF|"
./run.sh own ATmega48 'shell=avrdude -c stk500pp -p m48 -b 38400 -P $PORT -v'
```

| Option             | Meaning                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `locked`           | The device is locked                                                                                          |
| `preserve`         | Switch SW2 does not allow a chip erase                                                                        |
| `hvpp`, `hvsp`     | The position of SW5. Without this option, SW5 is in the position that the closed firmware needs               |
| `reset-disabled`   | The device enters programming mode only when VCC and 12 V come at the same time                               |
| `broken-signature` | The device answers FF FF FF as its signature                                                                  |
| `broken-fuses`     | The fuse bits do not change                                                                                   |
| `input=text`       | Connect a terminal, and type this text. The character \| is the Enter key. See below                          |
| `shell=command`    | Connect the serial port to a shell command, which finds it in `$PORT`. The simulation stops after the command |
| `start`            | The firmware starts after a push on START. Without this option, it starts when the power comes on             |
| `strict`           | Refuse a sequence or a programming time that the datasheet does not allow. `own` always uses this             |

A line of the input that starts with `:` is a paste, until the next `|`. A paste comes at almost the full speed of the serial port, and only XOFF stops it. In a paste, `~` ends a line.

The device `none` is an empty socket. `board.c` contains the list of devices.

# Limitations

- The simulated devices follow the datasheets. `board.c` cites them. A real device can behave differently.
- All fuse bits of a device are 0 at the start. The flash and the EEPROM are erased.
- The simulator does not know voltages, currents and rise times. It does not show that two outputs drive the same line.
- With `strict`, the simulator checks the time and the clock pulses between VCC and 12 V, the time before the first command, and the programming time. It does not check the timing of single pulses. The log shows the time of each event.
- The simulated target does not run the program in its flash.

# Behavior of the Atmega Fusebit Doctor firmware

These results come from the simulator, with a clock of 1 MHz. At this clock, the serial port runs at 4800 baud, as the [archive](https://github.com/SukkoPera/avr-fusebit-doctor/) describes.

1. **Choose the protocol.** With the target off, the firmware makes XTAL1 high for a short time while ~OE is an input. When SW5 connects them, it uses HVSP. Otherwise, it uses HVPP. It does not try the other protocol.
2. **Enter programming mode.** All devices get the same sequence. The firmware makes the Prog_enable pins and ~WR low, and switches the 5 V on. After 13 us, it puts 12 V on RESET. The Prog_enable pins are the pins that select programming mode. In HVPP, 10 pulses on XTAL1 follow about 9 ms later.
3. **Wait for RDY/~BSY.** In HVPP, the firmware waits without end when this line stays low.
4. **Read the signature.** In HVPP, it first uses XA1. When the signature is unknown, it reads again with BS2 at the same level as XA1. The serial port calls this the "T2313 pinout". The target stays in programming mode between the two attempts.
5. **Erase the chip.** The firmware does this when SW2 allows it, even when the device is not locked.
6. **Write the default fuse bits, and read them back.** The firmware does not write a locked device.

In HVSP, the firmware sends two clocks at the same time: 1 pulse for each bit on SCI, and 16 pulses for each bit on PAGEL. The ATtiny15 needs the 16 pulses (1187H, page 56, "High-voltage Serial Programming Algorithm"). Its clock pin PB3 connects to PAGEL in the 8-pin socket (1187H, page 1, "Pin Configuration"). In this way, one sequence works for all HVSP devices.

# Sources

- 1187H: Atmel ATtiny15L datasheet, revision 1187H (09/07).
