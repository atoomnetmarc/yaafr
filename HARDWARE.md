# Hardware

[`Kicad/`](Kicad/) contains the schematic, the PCB and the gerber files. The [parts list](Kicad/bom/ibom.html) is a web page: download it and open it in a browser.

## Status

The schematic is made carefully, but the PCB is not fully tested.

| Thing                                      | Tested and working?     |
| ------------------------------------------ | ----------------------- |
| 40-pin DIP style A                         | :ballot_box_with_check: |
| 40-pin DIP style B                         | :ballot_box_with_check: |
| 28-pin DIP style A                         | :ballot_box_with_check: |
| 20-pin DIP style A                         | :ballot_box_with_check: |
| 20-pin DIP style B                         | :ballot_box_with_check: |
| 14-pin DIP style A                         | :ballot_box_with_check: |
| 8-pin DIP style A                          | :ballot_box_with_check: |
| AVR Atmega fusebit doctor firmware 2.11    | :ballot_box_with_check: |
| RescueAVR firmware                         | :ballot_box_with_check: |
| [Yaafr firmware](Firmware/README.md)       | :ballot_box_with_check: |
| Serial connection                          | :ballot_box_with_check: |
| Fusebit doctor compatible expansion header | :ballot_box_with_check: |
| HVPP expansion header                      | :black_square_button:   |
| HVSP expansion header                      | :black_square_button:   |

## Power

The board needs a regulated 12 V supply on J1, with the positive pole on the centre pin. This voltage also goes to the RESET pin of the device, so a higher voltage can damage the device.

## Switches

| Switch      | Function                                                                             |
| ----------- | ------------------------------------------------------------------------------------ |
| SW1         | START: rescue the device                                                             |
| SW2         | Allow the firmware to erase the device, or preserve the program                      |
| SW3 and SW4 | Connect AVCC (SW3) and AGND (SW4) of the device                                      |
| SW5         | HVPP or HVSP. With the Yaafr firmware, it stays in the HVPP position for all devices |

Many datasheets say in one place that AGND and AVCC must be connected, and in the next that they must not. Rescues work fine when you always leave these switches on, even when the connection is not needed.

## Expansion headers

The headers connect programming clips and other adapters, for devices that do not fit in a socket.

| Header | Use                                    |
| ------ | -------------------------------------- |
| J2     | Adapters for the Atmega Fusebit Doctor |
| J4     | HVPP                                   |
| J5     | HVSP                                   |

There is an [adapter for TQFP32](https://github.com/atoomnetmarc/Fusebit-Doctor-TQFP32-adapter).

## Other firmware

The board also runs firmware of other projects:

- **Atmega Fusebit Doctor**: version 2.11 for the ATmega328P works. The [original site](https://files.elektroda.pl/437268,atmega-hvpp-fusebit-doctor_update11.html) does not exist anymore, but [SukkoPera](https://github.com/SukkoPera) keeps an [archive](https://github.com/SukkoPera/avr-fusebit-doctor/).
- **[RescueAVR](https://github.com/felias-fogg/RescueAVR)**: works in FBD_MODE, but possibly not with all devices, such as the AT90S1200.

## Errata

### PCB V1.1

- No known errata, but this PCB version has not been made.

### PCB V1.0

- The 10.16mm wide 28-pin ZIF socket X3 seems to be unobtanium. PCB V1.1 has a 7.62mm wide 'narrow' 28-pin ZIF socket instead.
