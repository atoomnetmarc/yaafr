# Supported devices

Yaafr knows 117 devices. The command `device` of the [firmware](Firmware/README.md) lists them.

Devices with the same signature, such as the ATmega16 and the ATmega16A, count as one. The firmware treats them in the same way.

## Devices for the sockets

These tables show which devices are tested on hardware.

### 40-pin DIP style A (AT90S8535)

![](img/at90s8535-hvpp.png)![](img/at90s8535-pinout.png)

| Model       | Signature      | Working                 |
| ----------- | -------------- | ----------------------- |
| AT90S8535   | 0x1E 0x93 0x03 | :ballot_box_with_check: |
| ATmega8535  | 0x1E 0x93 0x08 | :ballot_box_with_check: |
| ATmega163   | 0x1E 0x94 0x02 | :ballot_box_with_check: |
| ATmega323   | 0x1E 0x95 0x01 | :ballot_box_with_check: |
| ATmega164A  | 0x1E 0x94 0x0F | :ballot_box_with_check: |
| ATmega164PA | 0x1E 0x94 0x0A | :black_square_button:   |
| ATmega16A   | 0x1E 0x94 0x03 | :ballot_box_with_check: |
| ATmega32A   | 0x1E 0x95 0x02 | :ballot_box_with_check: |
| ATmega324A  | 0x1E 0x95 0x15 | :black_square_button:   |
| ATmega324P  | 0x1E 0x95 0x08 | :black_square_button:   |
| ATmega324PA | 0x1E 0x95 0x11 | :ballot_box_with_check: |
| ATmega644A  | 0x1E 0x96 0x09 | :black_square_button:   |
| ATmega644PA | 0x1E 0x96 0x0A | :ballot_box_with_check: |
| ATmega1284  | 0x1E 0x97 0x06 | :black_square_button:   |
| ATmega1284P | 0x1E 0x97 0x05 | :ballot_box_with_check: |
| AT90S4434   | 0x1E 0x92 0x02 | :black_square_button:   |

### 40-pin DIP style B (AT90S8515)

![](img/at90s8515-hvpp.png)![](img/at90s8515-pinout.png)

| Model      | Signature      | Working                 |
| ---------- | -------------- | ----------------------- |
| AT90S4414  | 0x1E 0x92 0x01 | :ballot_box_with_check: |
| AT90S8515  | 0x1E 0x93 0x01 | :ballot_box_with_check: |
| ATmega8515 | 0x1E 0x93 0x06 | :ballot_box_with_check: |
| ATmega161  | 0x1E 0x94 0x01 | :ballot_box_with_check: |
| ATmega162  | 0x1E 0x94 0x04 | :ballot_box_with_check: |

### 28-pin DIP style A (AT90S2333)

![](img/at90s2333-hvpp.png)![](img/at90s2333-pinout.png)

| Model      | Signature      | Working                 |
| ---------- | -------------- | ----------------------- |
| AT90S2333  | 0x1E 0x91 0x05 | :ballot_box_with_check: |
| AT90S4433  | 0x1E 0x92 0x03 | :ballot_box_with_check: |
| ATmega8    | 0x1E 0x93 0x07 | :ballot_box_with_check: |
| ATmega48   | 0x1E 0x92 0x05 | :ballot_box_with_check: |
| ATmega48P  | 0x1E 0x92 0x0A | :ballot_box_with_check: |
| ATmega48PA | 0x1E 0x92 0x0A | :ballot_box_with_check: |
| ATmega88   | 0x1E 0x93 0x0A | :black_square_button:   |
| ATmega88P  | 0x1E 0x93 0x0F | :black_square_button:   |
| ATmega88PA | 0x1E 0x93 0x0F | :ballot_box_with_check: |
| ATmega168  | 0x1E 0x94 0x06 | :ballot_box_with_check: |
| ATmega168P | 0x1E 0x94 0x0B | :black_square_button:   |
| ATmega328  | 0x1E 0x95 0x14 | :black_square_button:   |
| ATmega328P | 0x1E 0x95 0x0F | :ballot_box_with_check: |
| ATtiny48   | 0x1E 0x92 0x09 | :ballot_box_with_check: |
| ATtiny88   | 0x1E 0x93 0x11 | :ballot_box_with_check: |

Adapter for TQFP32: https://github.com/atoomnetmarc/Fusebit-Doctor-TQFP32-adapter

### 20-pin DIP style A (AT90S1200)

![](img/at90s1200-hvpp.png)![](img/at90s1200-pinout.png)

| Model       | Signature      | Working                 |
| ----------- | -------------- | ----------------------- |
| AT90S1200   | 0x1E 0x90 0x01 | :ballot_box_with_check: |
| AT90S2313   | 0x1E 0x91 0x01 | :ballot_box_with_check: |
| ATtiny2313  | 0x1E 0x91 0x0A | :ballot_box_with_check: |
| ATtiny2313A | 0x1E 0x91 0x0A | :ballot_box_with_check: |
| ATtiny4313  | 0x1E 0x92 0x0D | :ballot_box_with_check: |

### 20-pin DIP style B (ATtiny26)

![](img/attiny26-hvpp.png)![](img/attiny26-pinout.png)

| Model      | Signature      | Working                 |
| ---------- | -------------- | ----------------------- |
| ATtiny26   | 0x1E 0x91 0x09 | :ballot_box_with_check: |
| ATtiny261A | 0x1E 0x91 0x0C | :ballot_box_with_check: |
| ATtiny461  | 0x1E 0x92 0x08 | :ballot_box_with_check: |
| ATtiny461A | 0x1E 0x92 0x08 | :ballot_box_with_check: |
| ATtiny861A | 0x1E 0x93 0x0D | :ballot_box_with_check: |

### 14-pin DIP style A (ATtiny24)

![](img/attiny24-hvsp.png)![](img/attiny24-pinout.png)

| Model     | Signature      | Working                 |
| --------- | -------------- | ----------------------- |
| ATtiny24  | 0x1E 0x91 0x0B | :black_square_button:   |
| ATtiny24A | 0x1E 0x91 0x0B | :ballot_box_with_check: |
| ATtiny44  | 0x1E 0x92 0x07 | :black_square_button:   |
| ATtiny84  | 0x1E 0x93 0x0C | :black_square_button:   |

### 8-pin DIP style A (AT90S2323)

![](img/at90s2323-hvsp.png)![](img/at90s2323-pinout.png)

| Model     | Signature      | Working                 |
| --------- | -------------- | ----------------------- |
| AT90S2323 | 0x1E 0x91 0x02 | :ballot_box_with_check: |
| AT90S2343 | 0x1E 0x91 0x03 | :ballot_box_with_check: |
| ATtiny22  | 0x1E 0x91 0x06 | :black_square_button:   |
| ATtiny12  | 0x1E 0x90 0x05 | :ballot_box_with_check: |
| ATtiny15  | 0x1E 0x90 0x06 | :ballot_box_with_check: |
| ATtiny13  | 0x1E 0x90 0x07 | :ballot_box_with_check: |
| ATtiny13A | 0x1E 0x90 0x07 | :ballot_box_with_check: |
| ATtiny25  | 0x1E 0x91 0x08 | :ballot_box_with_check: |
| ATtiny45  | 0x1E 0x92 0x06 | :ballot_box_with_check: |
| ATtiny85  | 0x1E 0x93 0x0B | :ballot_box_with_check: |

## Devices for the expansion headers

These devices are tested only in the [simulator](Simulator/README.md), not on hardware. Connect them with a programming clip or an adapter. [HARDWARE.md](HARDWARE.md#expansion-headers) describes the headers.

| Model       | Signature      |
| ----------- | -------------- |
| AT90CAN32   | 0x1E 0x95 0x81 |
| AT90CAN64   | 0x1E 0x96 0x81 |
| AT90CAN128  | 0x1E 0x97 0x81 |
| AT90PWM2    | 0x1E 0x93 0x81 |
| AT90PWM2B   | 0x1E 0x93 0x83 |
| AT90PWM81   | 0x1E 0x93 0x88 |
| AT90PWM161  | 0x1E 0x94 0x8B |
| AT90PWM216  | 0x1E 0x94 0x83 |
| AT90USB82   | 0x1E 0x93 0x82 |
| AT90USB162  | 0x1E 0x94 0x82 |
| AT90USB646  | 0x1E 0x96 0x82 |
| AT90USB1286 | 0x1E 0x97 0x82 |
| ATmega8U2   | 0x1E 0x93 0x89 |
| ATmega16M1  | 0x1E 0x94 0x84 |
| ATmega16U2  | 0x1E 0x94 0x89 |
| ATmega16U4  | 0x1E 0x94 0x88 |
| ATmega32C1  | 0x1E 0x95 0x86 |
| ATmega32M1  | 0x1E 0x95 0x84 |
| ATmega32U2  | 0x1E 0x95 0x8A |
| ATmega32U4  | 0x1E 0x95 0x87 |
| ATmega32U6  | 0x1E 0x95 0x88 |
| ATmega48PB  | 0x1E 0x92 0x10 |
| ATmega64    | 0x1E 0x96 0x02 |
| ATmega64C1  | 0x1E 0x96 0x86 |
| ATmega64M1  | 0x1E 0x96 0x84 |
| ATmega88PB  | 0x1E 0x93 0x16 |
| ATmega103   | 0x1E 0x97 0x01 |
| ATmega128   | 0x1E 0x97 0x02 |
| ATmega165A  | 0x1E 0x94 0x10 |
| ATmega165P  | 0x1E 0x94 0x07 |
| ATmega168PB | 0x1E 0x94 0x15 |
| ATmega169A  | 0x1E 0x94 0x11 |
| ATmega169P  | 0x1E 0x94 0x05 |
| ATmega324PB | 0x1E 0x95 0x17 |
| ATmega325   | 0x1E 0x95 0x05 |
| ATmega325P  | 0x1E 0x95 0x0D |
| ATmega328PB | 0x1E 0x95 0x16 |
| ATmega329   | 0x1E 0x95 0x03 |
| ATmega329P  | 0x1E 0x95 0x0B |
| ATmega640   | 0x1E 0x96 0x08 |
| ATmega645   | 0x1E 0x96 0x05 |
| ATmega645P  | 0x1E 0x96 0x0D |
| ATmega649   | 0x1E 0x96 0x03 |
| ATmega649P  | 0x1E 0x96 0x0B |
| ATmega1280  | 0x1E 0x97 0x03 |
| ATmega1281  | 0x1E 0x97 0x04 |
| ATmega2560  | 0x1E 0x98 0x01 |
| ATmega2561  | 0x1E 0x98 0x02 |
| ATmega3250  | 0x1E 0x95 0x06 |
| ATmega3250P | 0x1E 0x95 0x0E |
| ATmega3290  | 0x1E 0x95 0x04 |
| ATmega3290P | 0x1E 0x95 0x0C |
| ATmega6450  | 0x1E 0x96 0x06 |
| ATmega6450P | 0x1E 0x96 0x0E |
| ATmega6490  | 0x1E 0x96 0x04 |
| ATmega6490P | 0x1E 0x96 0x0C |
| ATtiny43U   | 0x1E 0x92 0x0C |
| ATtiny87    | 0x1E 0x93 0x87 |
| ATtiny167   | 0x1E 0x94 0x87 |
| ATtiny441   | 0x1E 0x92 0x15 |
| ATtiny828   | 0x1E 0x93 0x14 |
| ATtiny841   | 0x1E 0x93 0x15 |
| ATtiny1634  | 0x1E 0x94 0x12 |

## Devices that do not work

The board gives 5 V. That is more than these devices can have:

| Devices                                       | Maximum | Source                                            |
| --------------------------------------------- | ------- | ------------------------------------------------- |
| ATmega8HVA, ATmega16HVA                       | 4.5 V   | 8024A, page 165, "Absolute Maximum Ratings"       |
| ATmega16HVB, ATmega32HVB                      | 4.5 V   | 8042E, page 225, "Absolute maximum ratings"       |
| ATmega32HVE2, ATmega64HVE2                    | 4.5 V   | 8096C, page 7, "Absolute Maximum Ratings"         |
| ATmega128RFA1                                 | 3.6 V   | 8266F, page 512, 35.1 "Absolute Maximum Ratings"  |
| ATmega64RFR2, ATmega128RFR2, ATmega256RFR2    | 3.6 V   | 8393C, page 553, 35.1 "Absolute Maximum Ratings"  |
| ATmega644RFR2, ATmega1284RFR2, ATmega2564RFR2 | 3.6 V   | 42073B, page 550, 35.1 "Absolute Maximum Ratings" |

## Sources

[HighVoltageDevices.h](https://github.com/atoomnetmarc/AVR_ISP_Programmer/blob/main/include/AvrIspProgrammer/HighVoltageDevices.h) of the library cites the datasheets of the supported devices.

- 8024A: Atmel ATmega8HVA/16HVA datasheet, revision 8024A (04/2008).
- 8042E: Atmel ATmega16HVB/32HVB datasheet, revision 8042E (09/2013).
- 8096C: Atmel ATmega32HVE2/64HVE2 datasheet, revision 8096C (01/2013).
- 8266F: Atmel ATmega128RFA1 datasheet, revision 8266F (09/2014).
- 8393C: Atmel ATmega64RFR2/128RFR2/256RFR2 datasheet, revision 8393C (09/2014).
- 42073B: Atmel ATmega644RFR2/1284RFR2/2564RFR2 datasheet, revision 42073B (09/2014).
