/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The Yaafr board and the device in its socket. board.h describes the functions.
 *
 * The connections between the ATmega328P and the sockets come from the PCB file in the Kicad directory.
 *
 * Sources:
 * - 0838H: Atmel AT90S1200 datasheet, revision 0838H (03/02).
 * - 0839I: Atmel AT90S2313 datasheet, revision 0839I (06/02).
 * - 0841E: Atmel AT90S4414/8515 datasheet, revision 0841E (04/99).
 * - 0841G: Atmel AT90S8515 datasheet, revision 0841G (09/01).
 * - 0945I: Atmel ATmega103 datasheet, revision 0945I (02/07).
 * - 1004D: Atmel AT90S2323/2343 datasheet, revision 1004D (09/01).
 * - 1006F: Atmel ATtiny11/12 datasheet, revision 1006F (06/07).
 * - 1041E: Atmel AT90S4434/8535 datasheet, revision 1041E (04/99).
 * - 1041H: Atmel AT90S8535 datasheet, revision 1041H (11/01).
 * - 1042D: Atmel AT90S2333/4433 datasheet, revision 1042D (04/99).
 * - 1042H: Atmel AT90S4433 datasheet, revision 1042H (04/03).
 * - 1142E: Atmel ATmega163 datasheet, revision 1142E (02/03).
 * - 1187H: Atmel ATtiny15L datasheet, revision 1187H (09/07).
 * - 1228D: Atmel ATmega161 datasheet, revision 1228D (02/07).
 * - 1273B: Atmel ATtiny22L datasheet, revision 1273B (02/00).
 * - 1457G: Atmel ATmega323 datasheet, revision 1457G (09/03).
 * - 1477K: Atmel ATtiny26 datasheet, revision 1477K (08/10).
 * - 2466T: Atmel ATmega16 datasheet, revision 2466T (07/10).
 * - 2467X: Atmel ATmega128 datasheet, revision 2467X (06/11).
 * - 2486AA: Atmel ATmega8 datasheet, revision 2486AA (02/2013).
 * - 2490R: Atmel ATmega64 datasheet, revision 2490R (02/2013).
 * - 2502K: Atmel ATmega8535 datasheet, revision 2502K (10/06).
 * - 2503Q: Atmel ATmega32 datasheet, revision 2503Q (02/11).
 * - 2512K: Atmel ATmega8515 datasheet, revision 2512K (01/10).
 * - 2513L: Atmel ATmega162 datasheet, revision 2513L (03/2013).
 * - 2535J: Atmel ATtiny13 datasheet, revision 2535J (08/10).
 * - 2543L: Atmel ATtiny2313 datasheet, revision 2543L (08/10).
 * - 2545T: Atmel ATmega48/88/168 datasheet, revision 2545T (05/2011).
 * - 2549Q: Atmel ATmega640/1280/1281/2560/2561 datasheet, revision 2549Q (02/2014).
 * - 2552K: Atmel ATmega329/3290/649/6490 datasheet, revision 2552K (04/11).
 * - 2570N: Atmel ATmega325/3250/645/6450 datasheet, revision 2570N (05/11).
 * - 2586Q: Atmel ATtiny25/45/85 datasheet, revision 2586Q (08/2013).
 * - 2588F: Atmel ATtiny261/461/861 datasheet, revision 2588F (06/2013).
 * - 4317K: Atmel AT90PWM2/3/2B/3B datasheet, revision 4317K (03/2013).
 * - 7593J: Atmel ATmega32U6/AT90USB64/128 datasheet, revision 7593J (03/09).
 * - 7593L: Atmel AT90USB64/128 datasheet, revision 7593L (09/12).
 * - 7647O: Atmel ATmega16M1/32M1/64M1/32C1/64C1 datasheet, revision 7647O (01/15).
 * - 7679H: Atmel AT90CAN32/64/128 datasheet, revision 7679H (08/08).
 * - 7707F: Atmel AT90USB82/162 datasheet, revision 7707F (11/10).
 * - 7710H: Atmel AT90PWM216/316 datasheet, revision 7710H (07/2013).
 * - 7734Q: Atmel AT90PWM81/161 datasheet, revision 7734Q (02/12).
 * - 7766J: Atmel ATmega16U4/32U4 datasheet, revision 7766J (04/2016).
 * - 7799D: Atmel ATmega8U2/16U2/32U2 datasheet, revision 7799D (11/10).
 * - 8006H: Atmel ATtiny24/44/84 datasheet, revision 8006H (10/09).
 * - 8008H: Atmel ATtiny48/88 datasheet, revision 8008H (04/11).
 * - 8018P: Atmel ATmega169P datasheet, revision 8018P (08/10).
 * - 8019K: Atmel ATmega165P datasheet, revision 8019K (11/10).
 * - 8021H: Atmel ATmega329P/3290P datasheet, revision 8021H (07/2015).
 * - 8023F: Atmel ATmega325P/3250P datasheet, revision 8023F (07/09).
 * - 8025M: Atmel ATmega48P/88P/168P datasheet, revision 8025M (06/11).
 * - 8048C: Atmel ATtiny43U datasheet, revision 8048C (02/12).
 * - 8197C: Atmel ATtiny261A/461A/861A datasheet, revision 8197C (05/11).
 * - 8246B: Atmel ATtiny2313A/4313 datasheet, revision 8246B (09/11).
 * - 8265D: Atmel ATtiny87/167 datasheet, revision 8265D (01/2014).
 * - 8271G: Atmel ATmega48A/PA/88A/PA/168A/PA/328/P datasheet, revision 8271G (02/2013).
 * - 8272G: Atmel ATmega164A/PA/324A/PA/644A/PA/1284/P datasheet, revision 8272G (01/2015).
 * - 8284F: Atmel ATmega169A/PA/329A/PA/3290A/PA/649A/P/6490A/P datasheet, revision 8284F (07/2014).
 * - 8285F: Atmel ATmega165A/PA/325A/PA/3250A/PA/645A/P/6450A/P datasheet, revision 8285F (08/2014).
 * - 8303H: Atmel ATtiny1634 datasheet, revision 8303H (02/2014).
 * - 8371A: Atmel ATtiny828 datasheet, revision 8371A (08/12).
 * - 8495H: Atmel ATtiny441/841 datasheet, revision 8495H (05/2014).
 * - 42176F: Atmel ATmega48PB/88PB/168PB datasheet, revision 42176F (02/2016).
 * - 42397C: Atmel ATmega328PB datasheet, revision 42397C (10/2015).
 * - 42546C: Atmel ATmega324PB datasheet, revision 42546C (10/2016).
 * - DS40002071A: Microchip ATmega164P/324P/644P datasheet, revision A (10/2018).
 *
 */

#include "board.h"

#include <simavr/avr_ioport.h>
#include <string.h>

// Addresses of the port registers of the ATmega328P in the data memory (8271G, page 625, "Register Summary").
enum { PINB_ADDRESS = 0x23,
       DDRB_ADDRESS,
       PORTB_ADDRESS,
       DDRC_ADDRESS = 0x27,
       PORTC_ADDRESS,
       DDRD_ADDRESS = 0x2A,
       PORTD_ADDRESS,
       PORT_REGISTER_COUNT = PORTD_ADDRESS - PINB_ADDRESS + 1 };

// The comments give the datasheet. HighVoltageDevices.h of AVR_ISP_Programmer gives the pages.
static const Device_t Devices[] = {
    {"ATmega8535", HVPP, {0x1E, 0x93, 0x08}, {0xFF, 0xFF, 0x00}, 0x03, 0, 0, ENTER_CLOCKS, 8, 32, 0, 512, 4},         // 2502K
    {"ATmega165P", HVPP, {0x1E, 0x94, 0x07}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 8019K
    {"ATmega165A", HVPP, {0x1E, 0x94, 0x10}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 8285F
    {"ATmega645P", HVPP, {0x1E, 0x96, 0x0D}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},      // 8285F
    {"ATmega6450P", HVPP, {0x1E, 0x96, 0x0E}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},     // 8285F
    {"ATmega169P", HVPP, {0x1E, 0x94, 0x05}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 8018P
    {"ATmega169A", HVPP, {0x1E, 0x94, 0x11}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 8284F
    {"ATmega649P", HVPP, {0x1E, 0x96, 0x0B}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},      // 8284F
    {"ATmega6490P", HVPP, {0x1E, 0x96, 0x0C}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},     // 8284F
    {"ATmega325", HVPP, {0x1E, 0x95, 0x05}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},          // 2570N
    {"ATmega3250", HVPP, {0x1E, 0x95, 0x06}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 2570N
    {"ATmega645", HVPP, {0x1E, 0x96, 0x05}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},         // 2570N
    {"ATmega6450", HVPP, {0x1E, 0x96, 0x06}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},        // 2570N
    {"ATmega325P", HVPP, {0x1E, 0x95, 0x0D}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 8023F
    {"ATmega3250P", HVPP, {0x1E, 0x95, 0x0E}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},        // 8023F
    {"ATmega329", HVPP, {0x1E, 0x95, 0x03}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},          // 2552K
    {"ATmega3290", HVPP, {0x1E, 0x95, 0x04}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 2552K
    {"ATmega649", HVPP, {0x1E, 0x96, 0x03}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},         // 2552K
    {"ATmega6490", HVPP, {0x1E, 0x96, 0x04}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},        // 2552K
    {"ATmega329P", HVPP, {0x1E, 0x95, 0x0B}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 8021H
    {"ATmega3290P", HVPP, {0x1E, 0x95, 0x0C}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},        // 8021H
    {"ATmega64", HVPP, {0x1E, 0x96, 0x02}, {0xFF, 0xFF, 0x03}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},        // 2490R
    {"ATmega128", HVPP, {0x1E, 0x97, 0x02}, {0xFF, 0xFF, 0x03}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},      // 2467X
    {"ATmega640", HVPP, {0x1E, 0x96, 0x08}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 4096, 8},       // 2549Q
    {"ATmega1280", HVPP, {0x1E, 0x97, 0x03}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},     // 2549Q
    {"ATmega1281", HVPP, {0x1E, 0x97, 0x04}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},     // 2549Q
    {"ATmega2560", HVPP, {0x1E, 0x98, 0x01}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 256, 128, 0, 4096, 8},     // 2549Q
    {"ATmega2561", HVPP, {0x1E, 0x98, 0x02}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 256, 128, 0, 4096, 8},     // 2549Q
    {"AT90CAN32", HVPP, {0x1E, 0x95, 0x81}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 32, 128, 0, 1024, 8},       // 7679H
    {"AT90CAN64", HVPP, {0x1E, 0x96, 0x81}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},       // 7679H
    {"AT90CAN128", HVPP, {0x1E, 0x97, 0x81}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},     // 7679H
    {"AT90PWM2", HVPP, {0x1E, 0x93, 0x81}, {0xFF, 0xFF, 0xF7}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},             // 4317K
    {"AT90PWM2B", HVPP, {0x1E, 0x93, 0x83}, {0xFF, 0xFF, 0xF7}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},            // 4317K
    {"AT90PWM216", HVPP, {0x1E, 0x94, 0x83}, {0xFF, 0xFF, 0xF7}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},          // 7710H
    {"AT90PWM81", HVPP, {0x1E, 0x93, 0x88}, {0xFF, 0xFF, 0xFF}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},            // 7734Q
    {"AT90PWM161", HVPP, {0x1E, 0x94, 0x8B}, {0xFF, 0xFF, 0xFF}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},          // 7734Q
    {"ATmega16M1", HVPP, {0x1E, 0x94, 0x84}, {0xFF, 0xFF, 0x3F}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},          // 7647O
    {"ATmega32M1", HVPP, {0x1E, 0x95, 0x84}, {0xFF, 0xFF, 0x3F}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 7647O
    {"ATmega64M1", HVPP, {0x1E, 0x96, 0x84}, {0xFF, 0xFF, 0x3F}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},        // 7647O
    {"ATmega32C1", HVPP, {0x1E, 0x95, 0x86}, {0xFF, 0xFF, 0x3F}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 7647O
    {"ATmega64C1", HVPP, {0x1E, 0x96, 0x86}, {0xFF, 0xFF, 0x3F}, 0x03, 0, 0, ENTER_FAST, 64, 128, 0, 2048, 8},        // 7647O
    {"AT90USB1286", HVPP, {0x1E, 0x97, 0x82}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},    // 7593L
    {"AT90USB646", HVPP, {0x1E, 0x96, 0x82}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},      // 7593L
    {"ATmega32U6", HVPP, {0x1E, 0x95, 0x88}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},       // 7593J
    {"AT90USB162", HVPP, {0x1E, 0x94, 0x82}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 7707F
    {"AT90USB82", HVPP, {0x1E, 0x93, 0x82}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 8, 64, 0, 512, 4},          // 7707F
    {"ATmega8U2", HVPP, {0x1E, 0x93, 0x89}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 8, 64, 0, 512, 4},          // 7799D
    {"ATmega16U2", HVPP, {0x1E, 0x94, 0x89}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 7799D
    {"ATmega32U2", HVPP, {0x1E, 0x95, 0x8A}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},       // 7799D
    {"ATmega16U4", HVPP, {0x1E, 0x94, 0x88}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 7766J
    {"ATmega32U4", HVPP, {0x1E, 0x95, 0x87}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},       // 7766J
    {"ATmega48PB", HVPP, {0x1E, 0x92, 0x10}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 256, 4},           // 42176F
    {"ATmega88PB", HVPP, {0x1E, 0x93, 0x16}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},           // 42176F
    {"ATmega168PB", HVPP, {0x1E, 0x94, 0x15}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},         // 42176F
    {"ATmega328PB", HVPP, {0x1E, 0x95, 0x16}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},        // 42397C
    {"ATmega324PB", HVPP, {0x1E, 0x95, 0x17}, {0xFF, 0xFF, 0x0F}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},        // 42546C
    {"ATtiny828", HVPP, {0x1E, 0x93, 0x14}, {0xF3, 0xFF, 0xF7}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 256, 4},            // 8371A
    {"ATtiny1634", HVPP_20_PINS, {0x1E, 0x94, 0x12}, {0xDF, 0xFF, 0x1F}, 0x03, 0, 0, ENTER_FAST, 16, 16, 0, 256, 4},  // 8303H
    {"ATtiny43U", HVPP_20_PINS, {0x1E, 0x92, 0x0C}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 4, 32, 0, 64, 4},   // 8048C
    {"ATtiny87", HVPP_20_PINS, {0x1E, 0x93, 0x87}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 8, 64, 0, 512, 4},   // 8265D
    {"ATtiny167", HVPP_20_PINS, {0x1E, 0x94, 0x87}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4}, // 8265D
    {"ATtiny441", HVSP_14_PINS, {0x1E, 0x92, 0x15}, {0xDF, 0xFF, 0xFF}, 0x03, 0, 0, ENTER_FAST, 4, 8, 1, 256, 4},     // 8495H
    {"ATtiny841", HVSP_14_PINS, {0x1E, 0x93, 0x15}, {0xDF, 0xFF, 0xFF}, 0x03, 0, 0, ENTER_FAST, 8, 8, 1, 512, 4},     // 8495H
    {"ATmega103", HVPP, {0x1E, 0x97, 0x01}, {0x2B, 0x00, 0x00}, 0x06, 2, 0, ENTER_ANY, 128, 128, 1, 4096, 1},         // 0945I
    {"ATmega163", HVPP, {0x1E, 0x94, 0x02}, {0xEF, 0x07, 0x00}, 0x03, 0, 0, ENTER_ANY, 16, 64, 1, 512, 1},            // 1142E
    {"ATmega323", HVPP, {0x1E, 0x95, 0x01}, {0xCF, 0xEF, 0x00}, 0x03, 0, 0, ENTER_ANY, 32, 64, 0, 1024, 1},           // 1457G
    {"ATmega164A", HVPP, {0x1E, 0x94, 0x0F}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},        // 8272G
    {"ATmega164PA", HVPP, {0x1E, 0x94, 0x0A}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},       // 8272G
    {"ATmega16", HVPP, {0x1E, 0x94, 0x03}, {0xFF, 0xFF, 0x00}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},          // 2466T
    {"ATmega32", HVPP, {0x1E, 0x95, 0x02}, {0xFF, 0xFF, 0x00}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},         // 2503Q
    {"ATmega324A", HVPP, {0x1E, 0x95, 0x15}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},       // 8272G
    {"ATmega324P", HVPP, {0x1E, 0x95, 0x08}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},       // DS40002071A
    {"ATmega324PA", HVPP, {0x1E, 0x95, 0x11}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 32, 64, 0, 1024, 4},      // 8272G
    {"ATmega644A", HVPP, {0x1E, 0x96, 0x09}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},      // 8272G
    {"ATmega644PA", HVPP, {0x1E, 0x96, 0x0A}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 64, 128, 0, 2048, 8},     // 8272G
    {"ATmega1284", HVPP, {0x1E, 0x97, 0x06}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},     // 8272G
    {"ATmega1284P", HVPP, {0x1E, 0x97, 0x05}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_CLOCKS, 128, 128, 0, 4096, 8},    // 8272G
    {"AT90S4434", HVPP, {0x1E, 0x92, 0x02}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 4, 1, 0, 256, 1},              // 1041E
    {"AT90S8535", HVPP, {0x1E, 0x93, 0x03}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 8, 1, 0, 512, 1},              // 1041H
    {"AT90S4414", HVPP, {0x1E, 0x92, 0x01}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 4, 1, 0, 256, 1},              // 0841E
    {"AT90S8515", HVPP, {0x1E, 0x93, 0x01}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 8, 1, 0, 512, 1},              // 0841G
    {"ATmega8515", HVPP, {0x1E, 0x93, 0x06}, {0xFF, 0xFF, 0x00}, 0x03, 0, 0, ENTER_CLOCKS, 8, 32, 0, 512, 4},         // 2512K
    {"ATmega161", HVPP, {0x1E, 0x94, 0x01}, {0x77, 0x00, 0x00}, 0x03, 0, 0, ENTER_ANY, 16, 64, 1, 512, 1},            // 1228D
    {"ATmega162", HVPP, {0x1E, 0x94, 0x04}, {0xFF, 0xFF, 0x1E}, 0x03, 0, 0, ENTER_CLOCKS, 16, 64, 0, 512, 4},         // 2513L
    {"AT90S2333", HVPP, {0x1E, 0x91, 0x05}, {0x3F, 0x00, 0x00}, 0x06, 1, 0, ENTER_ANY, 2, 1, 0, 128, 1},              // 1042D
    {"AT90S4433", HVPP, {0x1E, 0x92, 0x03}, {0x3F, 0x00, 0x00}, 0x06, 1, 0, ENTER_ANY, 4, 1, 0, 256, 1},              // 1042H
    {"ATmega8", HVPP, {0x1E, 0x93, 0x07}, {0xFF, 0xFF, 0x00}, 0x03, 0, 0, ENTER_CLOCKS, 8, 32, 0, 512, 4},            // 2486AA
    {"ATmega48", HVPP, {0x1E, 0x92, 0x05}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 256, 4},             // 2545T
    {"ATmega48P", HVPP, {0x1E, 0x92, 0x0A}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 256, 4},            // 8025M
    {"ATmega88", HVPP, {0x1E, 0x93, 0x0A}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},             // 2545T
    {"ATmega88P", HVPP, {0x1E, 0x93, 0x0F}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},            // 8025M
    {"ATmega168", HVPP, {0x1E, 0x94, 0x06}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},           // 2545T
    {"ATmega168P", HVPP, {0x1E, 0x94, 0x0B}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 16, 64, 0, 512, 4},          // 8025M
    {"ATmega328", HVPP, {0x1E, 0x95, 0x14}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},          // 8271G
    {"ATmega328P", HVPP, {0x1E, 0x95, 0x0F}, {0xFF, 0xFF, 0x07}, 0x03, 0, 0, ENTER_FAST, 32, 64, 0, 1024, 4},         // 8271G
    {"ATtiny48", HVPP, {0x1E, 0x92, 0x09}, {0xF3, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 64, 4},              // 8008H
    {"ATtiny88", HVPP, {0x1E, 0x93, 0x11}, {0xF3, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 64, 4},              // 8008H
    {"AT90S1200", HVPP_20_PINS, {0x1E, 0x90, 0x01}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 1, 1, 0, 64, 1},       // 0838H
    {"AT90S2313", HVPP_20_PINS, {0x1E, 0x91, 0x01}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 2, 1, 0, 128, 1},      // 0839I
    {"ATtiny2313", HVPP_20_PINS, {0x1E, 0x91, 0x0A}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 2, 16, 0, 128, 4},   // 2543L
    {"ATtiny4313", HVPP_20_PINS, {0x1E, 0x92, 0x0D}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 256, 4},   // 8246B
    {"ATtiny26", HVPP_20_PINS, {0x1E, 0x91, 0x09}, {0xFF, 0x1F, 0x00}, 0x03, 0, 0, ENTER_60_US, 2, 16, 0, 128, 4},    // 1477K
    {"ATtiny261A", HVPP_20_PINS, {0x1E, 0x91, 0x0C}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 2, 16, 0, 128, 4}, // 8197C
    {"ATtiny461", HVPP_20_PINS, {0x1E, 0x92, 0x08}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 4, 32, 0, 256, 4},  // 2588F
    {"ATtiny861A", HVPP_20_PINS, {0x1E, 0x93, 0x0D}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_CLOCKS, 8, 32, 0, 512, 4}, // 8197C
    {"ATtiny24", HVSP_14_PINS, {0x1E, 0x91, 0x0B}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 2, 16, 1, 128, 4},     // 8006H
    {"ATtiny44", HVSP_14_PINS, {0x1E, 0x92, 0x07}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 1, 256, 4},     // 8006H
    {"ATtiny84", HVSP_14_PINS, {0x1E, 0x93, 0x0C}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 8, 32, 1, 512, 4},     // 8006H
    {"AT90S2323", HVSP, {0x1E, 0x91, 0x02}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_CLOCKS, 2, 1, 0, 128, 1},           // 1004D
    {"AT90S2343", HVSP, {0x1E, 0x91, 0x03}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_CLOCKS, 2, 1, 0, 128, 1},           // 1004D
    {"ATtiny22", HVSP, {0x1E, 0x91, 0x06}, {0x21, 0x00, 0x00}, 0x06, 1, 1, ENTER_ANY, 2, 1, 0, 128, 1},               // 1273B
    {"ATtiny12", HVSP, {0x1E, 0x90, 0x05}, {0xFF, 0x00, 0x00}, 0x06, 0, 0, ENTER_CLOCKS, 1, 1, 0, 64, 1},             // 1006F
    {"ATtiny15", HVSP_ATTINY15, {0x1E, 0x90, 0x06}, {0xF3, 0x00, 0x00}, 0x06, 0, 0, ENTER_30_US, 1, 1, 0, 64, 1},     // 1187H
    {"ATtiny13", HVSP, {0x1E, 0x90, 0x07}, {0xFF, 0x1F, 0x00}, 0x03, 0, 0, ENTER_FAST, 1, 16, 0, 64, 4},              // 2535J
    {"ATtiny25", HVSP, {0x1E, 0x91, 0x08}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 2, 16, 0, 128, 4},             // 2586Q
    {"ATtiny45", HVSP, {0x1E, 0x92, 0x06}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 4, 32, 0, 256, 4},             // 2586Q
    {"ATtiny85", HVSP, {0x1E, 0x93, 0x0B}, {0xFF, 0xFF, 0x01}, 0x03, 0, 0, ENTER_FAST, 8, 32, 0, 512, 4},             // 2586Q
};

Controls_t controls;

static avr_t *avr;
static FILE *logFile;
static int strict; // Refuse what the datasheet does not allow.

static Chip_t *chip; // NULL: the socket is empty.
static Signals_t signals;

// State of the programming mode of the target.
static int programmingMode;
static uint8_t command;
static uint32_t address;
static uint8_t data[2];           // The low and the high byte.
static uint8_t pageBuffer[0x100]; // The write of a page erases it.
static int eepromLatch;           // The byte in the EEPROM page buffer, or -1.
static avr_cycle_count_t busyUntil;
static int writeBs1, writeBs2;
static double writeStart; // The time of the falling edge of ~WR.

// State of the HVSP shift registers of the target.
static unsigned sdi, sii;
static int bitCount, clockCount, sdo;
static uint8_t sdoByte;

double Microseconds(void) {
    return avr->cycle * 1e6 / avr->frequency;
}

#define LOG(...)                                             \
    do {                                                     \
        if (logFile != NULL) {                               \
            fprintf(logFile, "%12.0f us  ", Microseconds()); \
            fprintf(logFile, __VA_ARGS__);                   \
            fputc('\n', logFile);                            \
        }                                                    \
    } while (0)

static void SetBusy(int milliseconds) {
    busyUntil = avr->cycle + (avr_cycle_count_t)avr->frequency * milliseconds / 1000;
}

int IsSerialDevice(const Device_t *device) {
    return device->wiring >= HVSP;
}

static int IsSerial(void) {
    return IsSerialDevice(chip->device);
}

static int IsLocked(void) {
    return (chip->lockByte & chip->device->lockMask) != chip->device->lockMask;
}

/**
 * Reading is not possible when both lock bits are programmed (2545T, page 285, Table 28-2 "Lock bit protection modes").
 */
static int IsReadLocked(void) {
    return (chip->lockByte & chip->device->lockMask) == 0;
}

static int IsBusy(void) {
    return avr->cycle < busyUntil;
}

/**
 * The byte that the target puts on the data bus (2545T, page 297, 28.7.12 "Reading the fuse and lock bits" and 28.7.13 "Reading the signature bytes").
 */
static uint8_t ReadByte(int bs1, int bs2) {
    if ((command == 0x02 || command == 0x03) && IsReadLocked()) {
        return 0xFF;
    }
    if (command == 0x02) {
        return chip->flash[(2 * address + bs1) % (chip->device->flashKilobytes * 1024)];
    }
    if (command == 0x03 && !bs1) {
        return chip->eeprom[address % chip->device->eepromSize];
    }
    if (command == 0x08 && !bs1 && (uint8_t)address < sizeof(chip->device->signature)) {
        return chip->isSignatureBroken ? 0xFF : chip->device->signature[(uint8_t)address];
    }
    if (command == 0x08 && bs1) {
        return 0xC0 + (uint8_t)address; // Calibration bytes (2545T, page 298, 28.7.14 "Reading the calibration byte"). The values are arbitrary.
    }
    if (command == 0x04 && chip->device->fusesInLockByte) {
        // 0841G, page 84, "Reading the Fuse and Lock Bits".
        uint8_t lockBits = (chip->lockByte & 0x02) << 6 | (chip->lockByte & 0x04) << 4;
        return bs1 ? ((chip->fuses[0] | ~chip->device->fuseMask[0]) & 0x3F) | lockBits : 0xFF;
    }
    if (command == 0x04) {
        if (bs1 && !bs2) {
            return chip->lockByte;
        }
        int fuse = !bs2 ? 0 : bs1 ? 1
                                  : 2;
        return chip->fuses[fuse] | ~chip->device->fuseMask[fuse];
    }
    return 0xFF;
}

/**
 * Loads a command, an address or data (2545T, page 291, Table 28-13 "XA1 and XA0 coding").
 */
static void Load(int action, int bs1, int bs2, uint8_t value) {
    if (action == 2) {
        command = value;
    } else if (action == 0) {
        // 2549Q, page 329, Table 30-10 "BS2 and BS1 Encoding".
        int shift = bs2 ? 16 : bs1 ? 8
                                   : 0;
        address = (address & ~(0xFFu << shift)) | (uint32_t)value << shift;
    } else if (action == 1) {
        data[bs1] = value;
    }
}

/**
 * Latches the loaded data in the page buffer (2545T, page 293, 28.7.4 "Programming the flash", step E). A second latch of the same byte can only change a 1 to a 0.
 */
static void Latch(int bs1) {
    if (command == 0x10 && chip->device->flashPageWords > 1) {
        uint8_t *word = &pageBuffer[2 * (address % chip->device->flashPageWords)];
        if (!chip->device->latchesBytes || !bs1) {
            word[0] &= data[0];
        }
        if (bs1) {
            word[1] &= data[1];
        }
    } else if (command == 0x11) {
        eepromLatch = data[0];
    }
}

/**
 * Writes the flash or the EEPROM. It can only change a 1 to a 0.
 */
static void WriteMemory(int bs1) {
    if (IsLocked()) {
        LOG("Target: write memory, ignored: locked");
        return;
    }
    if (command == 0x11) {
        chip->eeprom[address % chip->device->eepromSize] &= chip->device->eepromPageSize > 1 ? (uint8_t)eepromLatch : data[0];
        eepromLatch = -1;
    } else if (chip->device->flashPageWords == 1) {
        chip->flash[(2 * address + bs1) % (chip->device->flashKilobytes * 1024)] &= data[bs1];
    } else {
        int pageSize = 2 * chip->device->flashPageWords;
        int start = 2 * address % (chip->device->flashKilobytes * 1024) / pageSize * pageSize;
        for (int i = 0; i < pageSize; i++) {
            chip->flash[start + i] &= pageBuffer[i];
        }
        memset(pageBuffer, 0xFF, sizeof(pageBuffer));
    }
    LOG("Target: write %s, address %04X", command == 0x11 ? "EEPROM" : "flash", address);
}

/**
 * The falling edge of ~WR.
 */
static void WriteStart(int bs1, int bs2) {
    writeBs1 = bs1;
    writeBs2 = bs2;
    writeStart = Microseconds();
}

/**
 * Checks the programming time that the programmer gives to a device without a busy signal (0841G, page 85, Table 30 "Parallel Programming Characteristics").
 */
static int IsPulseWrong(double minimum, double maximum) {
    double width = Microseconds() - writeStart;
    if (!strict || !chip->device->timedPulses || (width >= minimum && width <= maximum)) {
        return 0;
    }
    LOG("Target: ~WR low for %.0f us, ignored: not %.0f - %.0f us", width, minimum, maximum);
    return 1;
}

/**
 * The rising edge of ~WR: executes the loaded command (2545T, page 291, Table 28-14 "Command byte bit coding"; pages 296 and 297, 28.7.8 - 28.7.11).
 *
 * The busy times are examples. They do not come from a datasheet.
 */
static void WriteEnd(void) {
    if (strict && IsBusy()) {
        LOG("Target: write pulse, ignored: busy");
        return;
    }
    if (command == 0x80) {
        // The ATmega103: 0945I, page 107, Table 40 "Minimum WR Pulse Width for Chip Erase".
        if (chip->device->timedPulses == 2 ? IsPulseWrong(22000, 1e9) : IsPulseWrong(5000, 15000)) {
            return;
        }
        LOG("Target: chip erase");
        chip->lockByte = 0xFF;
        memset(chip->flash, 0xFF, sizeof(chip->flash));
        memset(chip->eeprom, 0xFF, sizeof(chip->eeprom));
        SetBusy(chip->device->timedPulses ? 0 : 10);
    } else if (command == 0x40) {
        int fuse = writeBs2 ? 2 : writeBs1 ? 1
                                           : 0;
        if (IsPulseWrong(1000, 1800)) {
            return;
        }
        LOG("Target: write fuse byte %d = %02X%s", fuse, data[0], IsLocked() ? ", ignored: locked" : "");
        if (!IsLocked() && !chip->areFusesBroken && chip->device->fuseMask[fuse]) {
            chip->fuses[fuse] = data[0];
        }
        SetBusy(chip->device->timedPulses ? 0 : 5);
    } else if (command == 0x10 || command == 0x11) {
        WriteMemory(writeBs1);
        SetBusy(4);
    } else if (command == 0x20) {
        LOG("Target: write lock bits = %02X", data[0]);
        chip->lockByte &= data[0];
        SetBusy(5);
    } else {
        LOG("Target: write pulse, command %02X", command);
    }
}

/**
 * A complete HVSP instruction: 11 bits, with the byte in bit 9 to 2. The meaning of SII: 2586Q, page 158, Table 20-16 "High-voltage Serial Programming Instruction Set".
 */
static void SerialInstruction(void) {
    uint8_t value = sdi >> 2;
    uint8_t instruction = sii >> 2;
    LOG("Target: SDI %02X SII %02X", value, instruction);

    switch (instruction) {
        case 0x0C:
        case 0x1C:
        case 0x2C:
        case 0x3C:
        case 0x4C:
            Load(instruction >> 5, instruction >> 4 & 1, 0, value);
            break;
        case 0x6D:
        case 0x7D:
            Latch(instruction >> 4 & 1);
            break;
        case 0x64:
            WriteStart(0, 0);
            break;
        case 0x74:
            WriteStart(1, 0);
            break;
        case 0x66:
            WriteStart(0, 1);
            break;
        case 0x6C:
        case 0x7C:
        case 0x6E:
            // ~WR high after a write, or ~OE high after a read.
            if (writeStart > 0) {
                WriteEnd();
                writeStart = 0;
            }
            break;
        case 0x68:
            sdoByte = ReadByte(0, 0);
            break;
        case 0x78:
            sdoByte = ReadByte(1, 0);
            break;
        case 0x6A:
            sdoByte = ReadByte(0, 1);
            break;
        case 0x7A:
            sdoByte = ReadByte(1, 1);
            break;
    }
}

/**
 * A rising edge on SCI.
 */
static void SerialClock(const Signals_t *now) {
    int clocksPerBit = chip->device->wiring == HVSP_ATTINY15 ? 16 : 1;
    clockCount++;

    // The ATtiny15 samples the input at edge 8 and changes SDO at edge 9 of the 16 (1187H, page 59, Table 26 "High-voltage Serial Programming Characteristics").
    if (clockCount == (clocksPerBit + 1) / 2) {
        sdi = sdi << 1 | (now->xa1Sdi == 1);
        sii = sii << 1 | (now->xa0Sii == 1);
    }
    if (clockCount == clocksPerBit / 2 + 1) {
        sdo = bitCount < 8 ? sdoByte >> (7 - bitCount) & 1 : 1;
    }
    if (clockCount < clocksPerBit) {
        return;
    }

    clockCount = 0;
    if (++bitCount == 11) {
        SerialInstruction();
        bitCount = 0;
        sdi = sii = 0;
        sdo = 1;
    }
}

/**
 * A positive pulse on XTAL1: loads a command, an address or data (2545T, page 291, Table 28-13 "XA1 and XA0 coding").
 */
static void ParallelLoad(const Signals_t *now, int xa1) {
    static const char *const actions[] = {"address", "data", "command", "nothing"};
    int action = (xa1 == 1) << 1 | (now->xa0Sii == 1);
    LOG("Target: load %s %s %02X", actions[action], now->bs1Sdo == 1 ? "high" : "low", now->data);

    Load(action, now->bs1Sdo == 1, chip->device->wiring == HVPP && now->bs2 == 1, now->data);
}

/**
 * Checks what happened between VCC and the 12 V. FIRMWARE.md gives the sources.
 */
static int IsEntryAllowed(double time, int clocks) {
    if (chip->isResetDisabled) {
        return time < 5;
    }
    switch (chip->device->entry) {
        case ENTER_ANY:
            return time >= 0.1;
        case ENTER_FAST:
            return time >= 20 && time <= 60;
        case ENTER_30_US:
            return time >= 30;
        case ENTER_CLOCKS:
            return clocks >= (IsSerial() ? 4 : 6);
        case ENTER_60_US:
            return time >= 60;
    }
    return 0;
}

static int AreProgEnablePinsLow(const Signals_t *now) {
    int xa1 = chip->device->wiring == HVPP_20_PINS ? now->bs2 : now->xa1Sdi;
    return now->bs1Sdo == 0 && now->xa0Sii == 0 && xa1 == 0 && (chip->device->wiring != HVSP_14_PINS || now->wr == 0);
}

/**
 * RESET becomes 12 V.
 */
static void EnterProgrammingMode(const Signals_t *now, double time, int clocks) {
    if (!now->power || !AreProgEnablePinsLow(now)) {
        LOG("Target: Prog_enable pins are wrong, no programming mode");
        return;
    }
    if ((strict || chip->isResetDisabled) && !IsEntryAllowed(time, clocks)) {
        LOG("Target: %d clock pulses, 12 V after %.0f us, no programming mode", clocks, time);
        return;
    }
    LOG("Target: programming mode");
    programmingMode = 1;
    command = 0;
    memset(pageBuffer, 0xFF, sizeof(pageBuffer));
    eepromLatch = -1;
    bitCount = clockCount = 0;
    writeStart = 0;
    sdo = 1;
}

/**
 * Handles the changes of the signals since the previous instruction of the firmware.
 */
static void UpdateTarget(const Signals_t *before, const Signals_t *now) {
    static double powerTime;
    static double highVoltageTime;
    static int clocks; // The number of clock pulses since VCC.

    if (now->power != before->power) {
        LOG("Board: 5 V %s", now->power ? "on" : "off");
        powerTime = Microseconds();
        clocks = 0;
    }
    if (now->highVoltage != before->highVoltage) {
        LOG("Board: 12 V %s, %.0f us after the last change of the 5 V", now->highVoltage ? "on" : "off", Microseconds() - powerTime);
        highVoltageTime = Microseconds();
    }
    if (strict && !now->power && (now->oe == 1 || now->wr == 1 || now->bs1Sdo == 1 || now->xtal1 == 1 || now->rdySci == 1 || now->pagel == 1)) {
        LOG("Board: ERROR: a signal is high while the 5 V is off");
    }
    if (chip == NULL) {
        return;
    }

    int sci = chip->device->wiring == HVSP_ATTINY15 ? now->pagel : now->rdySci;
    int sciBefore = chip->device->wiring == HVSP_ATTINY15 ? before->pagel : before->rdySci;
    int clock = IsSerial() ? sci == 1 && sciBefore != 1 : now->xtal1 == 1 && before->xtal1 != 1;
    clocks += clock;

    if (!now->power || !now->highVoltage) {
        programmingMode = 0;
    } else if (!before->highVoltage) {
        EnterProgrammingMode(now, Microseconds() - powerTime, clocks);
    }
    if (!programmingMode) {
        return;
    }
    // 2545T, page 291, 28.7.1 "Enter programming mode", steps 4 and 5.
    double time = Microseconds() - highVoltageTime;
    if (strict && ((time < 10 && !AreProgEnablePinsLow(now)) || (time < 300 && clock))) {
        LOG("Target: signals too early, no programming mode");
        programmingMode = 0;
        return;
    }

    if (IsSerial()) {
        if (clock) {
            SerialClock(now);
        }
        return;
    }

    if (clock) {
        ParallelLoad(now, chip->device->wiring == HVPP_20_PINS ? now->bs2 : now->xa1Sdi);
    }
    // When BS1 and PAGEL are one pin, the end of the pulse latches the high byte after its load.
    if (chip->device->wiring == HVPP_20_PINS ? now->bs1Sdo != 1 && before->bs1Sdo == 1 : now->pagel == 1 && before->pagel != 1) {
        Latch(chip->device->wiring == HVPP_20_PINS || now->bs1Sdo == 1);
    }
    if (now->wr == 0 && before->wr == 1) {
        WriteStart(now->bs1Sdo == 1, now->bs2 == 1);
    }
    // The firmware can keep ~WR low while it enters programming mode. That is not a write pulse.
    if (now->wr == 1 && before->wr == 0 && writeStart > 0) {
        WriteEnd();
        writeStart = 0;
    }
    if (now->oe == 0 && (before->oe != 0 || now->bs1Sdo != before->bs1Sdo || now->bs2 != before->bs2)) {
        LOG("Target: read %02X, BS1 %d, BS2 %d", ReadByte(now->bs1Sdo == 1, now->bs2 == 1), now->bs1Sdo == 1, now->bs2 == 1);
    }
}

static int Output(int ddrAddress, int portAddress, int bit) {
    return avr->data[ddrAddress] >> bit & 1 ? avr->data[portAddress] >> bit & 1 : FLOATING;
}

static Signals_t ReadSignals(void) {
    return (Signals_t){
        .rdySci = Output(DDRC_ADDRESS, PORTC_ADDRESS, 0),
        .bs1Sdo = Output(DDRC_ADDRESS, PORTC_ADDRESS, 1),
        .xa0Sii = Output(DDRC_ADDRESS, PORTC_ADDRESS, 2),
        .xa1Sdi = Output(DDRC_ADDRESS, PORTC_ADDRESS, 3),
        .pagel = Output(DDRC_ADDRESS, PORTC_ADDRESS, 5),
        .oe = Output(DDRD_ADDRESS, PORTD_ADDRESS, 2),
        .xtal1 = Output(DDRD_ADDRESS, PORTD_ADDRESS, 3),
        .wr = Output(DDRD_ADDRESS, PORTD_ADDRESS, 4),
        .bs2 = Output(DDRD_ADDRESS, PORTD_ADDRESS, 6),
        .power = Output(DDRD_ADDRESS, PORTD_ADDRESS, 5) == 0,
        .highVoltage = Output(DDRD_ADDRESS, PORTD_ADDRESS, 7) == 1,
        .data = avr->data[PORTB_ADDRESS],
        .dataDirection = avr->data[DDRB_ADDRESS],
    };
}

/**
 * Sets the level of an input pin. A pin that nobody drives has the level of its pull-up resistor.
 */
static void SetInput(char port, int bit, int portAddress, int level) {
    if (level == FLOATING) {
        level = avr->data[portAddress] >> bit & 1;
    }
    avr_raise_irq(avr_io_getirq(avr, AVR_IOCTL_IOPORT_GETIRQ(port), bit), level);
}

static void SetInputs(const Signals_t *now) {
    int parallel = programmingMode && !IsSerial();
    int serial = programmingMode && IsSerial();

    uint8_t bus = parallel && now->oe == 0 ? ReadByte(now->bs1Sdo == 1, now->bs2 == 1) : now->data;
    for (int bit = 0; bit < 8; bit++) {
        if (!(now->dataDirection >> bit & 1)) {
            SetInput('B', bit, PORTB_ADDRESS, bus >> bit & 1);
        }
    }
    if (now->rdySci == FLOATING) {
        SetInput('C', 0, PORTC_ADDRESS, parallel ? !IsBusy() : FLOATING);
    }
    if (now->bs1Sdo == FLOATING) {
        SetInput('C', 1, PORTC_ADDRESS, serial ? !IsBusy() && sdo : FLOATING);
    }
    SetInput('C', 4, PORTC_ADDRESS, controls.isEraseAllowed ? 0 : FLOATING);

    // A terminal keeps RXD high. Without a terminal, R27 pulls it low.
    SetInput('D', 0, PORTD_ADDRESS, controls.hasTerminal);

    // SW5 connects ~OE to XTAL1 in the HVSP position.
    if (now->oe == FLOATING) {
        SetInput('D', 2, PORTD_ADDRESS, controls.sw5Hvsp ? now->xtal1 : FLOATING);
    }
    if (now->xtal1 == FLOATING) {
        SetInput('D', 3, PORTD_ADDRESS, controls.sw5Hvsp ? now->oe : FLOATING);
    }
}

const Signals_t *GetSignals(void) {
    return &signals;
}

void UpdateBoard(void) {
    // Most instructions do not change a pin. Without a change there is nothing to do.
    static uint8_t registers[PORT_REGISTER_COUNT];
    static Controls_t lastControls;
    static const Chip_t *lastChip;
    static int wasBusy;
    if (memcmp(registers, &avr->data[PINB_ADDRESS], sizeof(registers)) == 0 && memcmp(&lastControls, &controls, sizeof(controls)) == 0 && lastChip == chip && wasBusy == IsBusy()) {
        return;
    }

    Signals_t now = ReadSignals();
    UpdateTarget(&signals, &now);
    SetInputs(&now);
    signals = now;
    memcpy(registers, &avr->data[PINB_ADDRESS], sizeof(registers));
    lastControls = controls;
    lastChip = chip;
    wasBusy = IsBusy();
}

void InitializeBoard(avr_t *mcu, FILE *log, int isStrict) {
    avr = mcu;
    logFile = log;
    strict = isStrict;
    signals = ReadSignals();
}

void InsertChip(Chip_t *newChip) {
    chip = newChip;
    programmingMode = 0;
    busyUntil = 0;
}

void InitializeChip(Chip_t *newChip, const Device_t *device) {
    memset(newChip, 0, sizeof(*newChip));
    newChip->device = device;
    newChip->lockByte = 0xFF;
    memset(newChip->flash, 0xFF, sizeof(newChip->flash));
    memset(newChip->eeprom, 0xFF, sizeof(newChip->eeprom));
}

const Device_t *FindDevice(const char *name) {
    for (size_t i = 0; i < sizeof(Devices) / sizeof(Devices[0]); i++) {
        if (strcmp(name, Devices[i].name) == 0) {
            return &Devices[i];
        }
    }
    return NULL;
}
