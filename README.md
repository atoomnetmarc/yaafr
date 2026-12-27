# What are this?

This is Yaafr, Yet Another AVR Fusebit Rescuer. It restores wrongly fused or locked AVR microcontrollers that support high voltage parallel programming (HVPP) or high voltage serial programming (HVSP).

It is large because of all the ZIF sockets and does not even have any mounting holes. It also has two IDC headers to connect programming clips or other adapters, so you can rescue non-DIP AVR microcontrollers.

![](Kicad/Yet%20Another%20AVR%20Fusebit%20Rescuer.jpg)

These projects inspired this circuit:

[RescueAVR](https://github.com/felias-fogg/RescueAVR) by Bernhard.\
[AVR Fuse Rescue Shield for Arduino Uno](https://github.com/4x1md/avr_frs_shield) by Dmitry Melnichansky.\
[Arduino-based AVR High Voltage Programmer](https://mightyohm.com/blog/2008/09/arduino-based-avr-high-voltage-programmer/) by Jeff Keyzer.\
[Atmega Fusebit Doctor](https://web.archive.org/web/20180225102717/http://mdiy.pl/atmega-fusebit-doctor-hvpp/?lang=en) by Paweł Kisielewski.

Firmware update 2.11 from the Atmega Fusebit Doctor for the ATmega328P is tested and works. The [original site](https://files.elektroda.pl/437268,atmega-hvpp-fusebit-doctor_update11.html) does not exist anymore, but [SukkoPera](https://github.com/SukkoPera) was so kind to archive the remains: https://github.com/SukkoPera/avr-fusebit-doctor/

Firmware from RescueAVR in FBD_MODE also works, but may not support all the chips (such as the AT90S1200).

# Status

This project works for me: I can rescue all my locked AVRs. The checklists below show what I tested and what works.

I made the schematic carefully, but the PCB is not fully tested.

You can switch AGND and AVCC on and off, because many datasheets say in one place that they must be connected and in the next that they must not. However, rescues seem to work just fine when you always leave the switches on, even when the connection is not needed.

# Checklists

## Functionality

| Thing                                         | Tested and working?       |
| --                                            | --                        |
| 40-pin DIP style A                            | :ballot_box_with_check:   |
| 40-pin DIP style B                            | :ballot_box_with_check:   |
| 28-pin DIP style A                            | :ballot_box_with_check:   |
| 20-pin DIP style A                            | :ballot_box_with_check:   |
| 20-pin DIP style B                            | :ballot_box_with_check:   |
| 14-pin DIP style A                            | :ballot_box_with_check:   |
| 8-pin DIP style A                             | :ballot_box_with_check:   |
| AVR Atmega fusebit doctor firmware 2.11       | :ballot_box_with_check:   |
| RescueAVR firmware                            | :ballot_box_with_check:   |
| [Yaafr firmware](Firmware/README.md)          | :ballot_box_with_check:   |
| Serial connection                             | :ballot_box_with_check:   |
| Fusebit doctor compatible expansion header    | :ballot_box_with_check:   |
| HVPP expansion header                         | :black_square_button:     |
| HVSP expansion header                         | :black_square_button:     |

## 40-pin DIP style A (AT90S8535)

![](img/at90s8535-hvpp.png)![](img/at90s8535-pinout.png)

| Model         | Signature         | Working                   |
| --            | --                | --                        |
| AT90S8535     | 0x1E 0x93 0x03    | :ballot_box_with_check:   |
| ATmega8535    | 0x1E 0x93 0x08    | :ballot_box_with_check:   |
| ATmega163     | 0x1E 0x94 0x02    | :ballot_box_with_check:   |
| ATmega323     | 0x1E 0x95 0x01    | :ballot_box_with_check:   |
| ATmega164A    | 0x1E 0x94 0x0F    | :ballot_box_with_check:   |
| ATmega164PA   | 0x1E 0x94 0x0A    | :black_square_button:     |
| ATmega16A     | 0x1E 0x94 0x03    | :ballot_box_with_check:   |
| ATmega32A     | 0x1E 0x95 0x02    | :ballot_box_with_check:   |
| ATmega324A    | 0x1E 0x95 0x15    | :black_square_button:     |
| ATmega324P    | 0x1E 0x95 0x08    | :black_square_button:     |
| ATmega324PA   | 0x1E 0x95 0x11    | :ballot_box_with_check:   |
| ATmega644A    | 0x1E 0x96 0x09    | :black_square_button:     |
| ATmega644PA   | 0x1E 0x96 0x0A    | :ballot_box_with_check:   |
| ATmega1284    | 0x1E 0x97 0x06    | :black_square_button:     |
| ATmega1284P   | 0x1E 0x97 0x05    | :ballot_box_with_check:   |
| AT90S4434     | 0x1E 0x92 0x02    | :black_square_button:     |

## 40-pin DIP style B (AT90S8515)

![](img/at90s8515-hvpp.png)![](img/at90s8515-pinout.png)

| Model         | Signature         | Working                   |
| --            | --                | --                        |
| AT90S4414     | 0x1E 0x92 0x01    | :ballot_box_with_check:   |
| AT90S8515     | 0x1E 0x93 0x01    | :ballot_box_with_check:   |
| ATmega8515    | 0x1E 0x93 0x06    | :ballot_box_with_check:   |
| ATmega161     | 0x1E 0x94 0x01    | :ballot_box_with_check:   |
| ATmega162     | 0x1E 0x94 0x04    | :ballot_box_with_check:   |

## 28-pin DIP style A (AT90S2333)

![](img/at90s2333-hvpp.png)![](img/at90s2333-pinout.png)

| Model      | Signature         | Working                   |
| --         | --                | --                        |
| AT90S2333  | 0x1E 0x91 0x05    | :ballot_box_with_check:   |
| AT90S4433  | 0x1E 0x92 0x03    | :ballot_box_with_check:   |
| ATmega8    | 0x1E 0x93 0x07    | :ballot_box_with_check:   |
| ATmega48   | 0x1E 0x92 0x05    | :ballot_box_with_check:   |
| ATmega48P  | 0x1E 0x92 0x0A    | :ballot_box_with_check:   |
| ATmega48PA | 0x1E 0x92 0x0A    | :ballot_box_with_check:   |
| ATmega88   | 0x1E 0x93 0x0A    | :black_square_button:     |
| ATmega88P  | 0x1E 0x93 0x0F    | :black_square_button:     |
| ATmega88PA | 0x1E 0x93 0x0F    | :ballot_box_with_check:   |
| ATmega168  | 0x1E 0x94 0x06    | :ballot_box_with_check:   |
| ATmega168P | 0x1E 0x94 0x0B    | :black_square_button:     |
| ATmega328  | 0x1E 0x95 0x14    | :black_square_button:     |
| ATmega328P | 0x1E 0x95 0x0F    | :ballot_box_with_check:   |
| ATtiny48   | 0x1E 0x92 0x09    | :ballot_box_with_check:   |
| ATtiny88   | 0x1E 0x93 0x11    | :ballot_box_with_check:   |

Adapter for TQFP32: https://github.com/atoomnetmarc/Fusebit-Doctor-TQFP32-adapter

## 20-pin DIP style A (AT90S1200)

![](img/at90s1200-hvpp.png)![](img/at90s1200-pinout.png)

| Model         | Signature         | Working                   |
| --            | --                | --                        |
| AT90S1200     | 0x1E 0x90 0x01    | :ballot_box_with_check:   |
| AT90S2313     | 0x1E 0x91 0x01    | :ballot_box_with_check:   |
| ATtiny2313    | 0x1E 0x91 0x0A    | :ballot_box_with_check:   |
| ATtiny2313A   | 0x1E 0x91 0x0A    | :ballot_box_with_check:   |
| ATtiny4313    | 0x1E 0x92 0x0D    | :ballot_box_with_check:   |

## 20-pin DIP style B (ATtiny26)

![](img/attiny26-hvpp.png)![](img/attiny26-pinout.png)

| Model         | Signature         | Working                   |
| --            | --                | --                        |
| ATtiny26      | 0x1E 0x91 0x09    | :ballot_box_with_check:   |
| ATtiny261A    | 0x1E 0x91 0x0C    | :ballot_box_with_check:   |
| ATtiny461     | 0x1E 0x92 0x08    | :ballot_box_with_check:   |
| ATtiny461A    | 0x1E 0x92 0x08    | :ballot_box_with_check:   |
| ATtiny861A    | 0x1E 0x93 0x0D    | :ballot_box_with_check:   |

## 14-pin DIP style A (ATtiny24)

![](img/attiny24-hvsp.png)![](img/attiny24-pinout.png)

| Model     | Signature         | Working                   |
| --        | --                | --                        |
| ATtiny24  | 0x1E 0x91 0x0B    | :black_square_button:     |
| ATtiny24A | 0x1E 0x91 0x0B    | :ballot_box_with_check:   |
| ATtiny44  | 0x1E 0x92 0x07    | :black_square_button:     |
| ATtiny84  | 0x1E 0x93 0x0C    | :black_square_button:     |

## 8-pin DIP style A (AT90S2323)

![](img/at90s2323-hvsp.png)![](img/at90s2323-pinout.png)

| Model     | Signature         | Working                   |
| --        | --                | --                        |
| AT90S2323 | 0x1E 0x91 0x02    | :ballot_box_with_check:   |
| AT90S2343 | 0x1E 0x91 0x03    | :ballot_box_with_check:   |
| ATtiny22  | 0x1E 0x91 0x06    | :black_square_button:     |
| ATtiny12  | 0x1E 0x90 0x05    | :ballot_box_with_check:   |
| ATtiny15  | 0x1E 0x90 0x06    | :ballot_box_with_check:   |
| ATtiny13  | 0x1E 0x90 0x07    | :ballot_box_with_check:   |
| ATtiny13A | 0x1E 0x90 0x07    | :ballot_box_with_check:   |
| ATtiny25  | 0x1E 0x91 0x08    | :ballot_box_with_check:   |
| ATtiny45  | 0x1E 0x92 0x06    | :ballot_box_with_check:   |
| ATtiny85  | 0x1E 0x93 0x0B    | :ballot_box_with_check:   |

# Development

[FIRMWARE.md](FIRMWARE.md) describes the design of the open source firmware, and [Firmware/](Firmware/README.md) contains it. The [simulator](Simulator/README.md) runs firmware for this board on a PC.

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
- Run `prettier --write` on new or modified markdown files after editing, except on this README.
- Run [`Simulator/run.sh`](Simulator/run.sh) after a change in the firmware or the simulator.

# Errata

## PCB V1.1

- No known errata, but this PCB version has not been made.

## PCB V1.0

- The 10.16mm wide 28-pin ZIF socket X3 seems to be unobtanium. PCB V1.1 has a 7.62mm wide 'narrow' 28-pin ZIF socket instead.

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)


