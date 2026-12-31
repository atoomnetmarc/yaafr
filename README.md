# Yaafr

**Wrong fuse bits? Locked chip? Yaafr brings your AVR back to life.**

Try Yaafr in your browser: <https://atoomnetmarc.github.io/yaafr/>. The demo runs the firmware of this repository on a simulated board, with chips that need a rescue. See [how it works](demo/README.md).

You set one wrong fuse bit, and your AVR does not answer to your programmer anymore. Do not throw it away. Put it in Yaafr, push START, and wait for the green light.

![The Yaafr board with its seven sockets](Kicad/Yet%20Another%20AVR%20Fusebit%20Rescuer.jpg)

Yaafr is Yet Another AVR Fusebit Rescuer. It uses high voltage programming, which also works when ISP is off, the RESET pin is off, or the clock is wrong.

# Why Yaafr

- **One button.** No computer necessary. Yaafr finds the device by itself, and writes the default fuse bits.
- **117 devices.** From the AT90S1200 to the ATmega2560. [See the list](DEVICES.md), and which devices are tested on hardware.
- **Seven sockets.** DIP devices of 8 to 40 pins go straight into a ZIF socket. Other packages connect to an expansion header.
- **It keeps your program.** `repair` changes only the fuse bits that switch ISP off. A device that is not locked keeps its flash.
- **It tells you what is wrong.** Connect a serial terminal, and read why your programmer does not work.
- **More than a rescuer.** Read and write the flash, the EEPROM, the fuse bits and the lock bits.
- **Works with avrdude.** Yaafr is also a high voltage programmer for [avrdude](Firmware/README.md#use-avrdude).
- **Open source.** The PCB, the firmware, and even a simulator that tests the firmware without hardware.

![Terminal with the commands detect, repair and read flash](img/firmware-repair.png)

The RESET pin of this ATtiny85 is off. `repair` switches it on again, and the program is still there.

# Quick start

You need a Yaafr board with an ATmega328P, an ISP programmer and a regulated 12 V supply. To build the board, see [HARDWARE.md](HARDWARE.md).

**Install the firmware, one time:**

1. Install [PlatformIO](https://platformio.org/).
2. Run `pio run` in the directory `Firmware`. The output shows where `firmware.hex` is.
3. Leave the sockets empty, and write `firmware.hex` to the ATmega328P with the ISP header.

**Rescue a device:**

1. Put switch SW5 in the HVPP position, for all devices. Switch AGND and AVCC on.
2. Put the device in its socket. [DEVICES.md](DEVICES.md) shows which socket.
3. Put SW2 in the PRESERVE position to keep the program.
4. Push START, and look at the LED:

| LED           | Meaning                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------- |
| Green on      | Rescued. The device has its default fuse bits                                                 |
| Green flashes | The device is locked. Put SW2 in the ERASE position and push START. This destroys the program |
| Red on        | There is no known device in the socket                                                        |
| Red flashes   | The rescue failed                                                                             |

To see more, connect a serial terminal at 38400 baud and type `help`. [Firmware/README.md](Firmware/README.md) explains all commands.

**Program a device with avrdude:**

1. Connect a serial adapter to Yaafr, and close the terminal.
2. Put SW2 in the ERASE position. This allows avrdude to erase and write the device.
3. Run avrdude with the programmer and the name of your device:

```
# HVPP: most devices, for example the ATmega328P
avrdude -c stk500pp -b 38400 -P /dev/ttyUSB0 -p m328p -U flash:w:firmware.hex:i

# HVSP: small devices, for example the ATtiny85
avrdude -c stk500hvsp -b 38400 -P /dev/ttyUSB0 -p t85 -U flash:w:firmware.hex:i
```

[Use avrdude](Firmware/README.md#use-avrdude) shows which programmer each device needs.

# Read more

| Document                                   | Contents                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------- |
| [DEVICES.md](DEVICES.md)                   | The supported devices, their sockets and the test results                 |
| [Firmware/README.md](Firmware/README.md)   | How to use the firmware                                                   |
| [HARDWARE.md](HARDWARE.md)                 | The board, the switches, the expansion headers, other firmware and errata |
| [FIRMWARE.md](FIRMWARE.md)                 | The design of the firmware                                                |
| [Simulator/README.md](Simulator/README.md) | The simulator                                                             |
| [DEVELOPMENT.md](DEVELOPMENT.md)           | The development rules                                                     |
| [CONTRIBUTING.md](CONTRIBUTING.md)         | Bugs and ideas                                                            |

# Thanks

These projects inspired Yaafr:

- [RescueAVR](https://github.com/felias-fogg/RescueAVR) by Bernhard
- [AVR Fuse Rescue Shield for Arduino Uno](https://github.com/4x1md/avr_frs_shield) by Dmitry Melnichansky
- [Arduino-based AVR High Voltage Programmer](https://mightyohm.com/blog/2008/09/arduino-based-avr-high-voltage-programmer/) by Jeff Keyzer
- [Atmega Fusebit Doctor](https://web.archive.org/web/20180225102717/http://mdiy.pl/atmega-fusebit-doctor-hvpp/?lang=en) by Paweł Kisielewski ([firmware archive](https://github.com/SukkoPera/avr-fusebit-doctor/) by SukkoPera)

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
