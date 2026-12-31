/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rescues AVR devices with wrong fuse bits or lock bits.
 *
 * Without a terminal, the firmware rescues the device after a reset (START). With a terminal, it waits for commands. It also answers the STK500 protocol of avrdude.
 *
 * Sources:
 * - 8271G: Atmel ATmega48A/PA/88A/PA/168A/PA/328/P datasheet, revision 8271G (02/2013).
 *
 */

#include <avr/io.h>
#include <avr/power.h>
#include <util/delay.h>

#include <AvrIspProgrammer/HighVoltage.h>

#include "Commands.h"
#include "Panel.h"
#include "Serial.h"
#include "Stk500.h"

#define PIN_RXD PD0

#define FLASH_PERIOD_MS 250

int main(void) {
    // START is the reset button. PORF shows that the power came on (8271G, page 54, 11.9.1 "MCUSR - MCU Status Register").
    uint8_t isStartPushed = (MCUSR & (_BV(PORF) | _BV(EXTRF))) == _BV(EXTRF);
    MCUSR = 0;

    clock_prescale_set(clock_div_1);

    AvrIspProgrammerHvExit();
    InitializePanel();

    // R27 pulls RXD low when there is no terminal. Read the pin before the serial port uses it.
    _delay_ms(10);
    uint8_t hasTerminal = bit_is_set(PIND, PIN_RXD);

    InitializeSerial();
    PRINT("\r\nYaafr, Yet Another AVR Fusebit Rescuer\r\n");

    if (isStartPushed || !hasTerminal) {
        RunRescue();
    }
    if (hasTerminal) {
        InitializeCommands();
        PRINT("Type 'help' for the commands\r\n");
    }

    // Timer 1 gives the flash period of the LEDs.
    OCR1A = F_CPU / 1024 * FLASH_PERIOD_MS / 1000 - 1;
    TCCR1B = _BV(WGM12) | _BV(CS12) | _BV(CS10);
    uint8_t flashOn = 0;

    while (1) {
        if (bit_is_set(TIFR1, OCF1A)) {
            TIFR1 = _BV(OCF1A);
            flashOn = !flashOn;
            ShowLeds(flashOn);
        }
        int c = ReceiveChar();
        if (c == STK_MESSAGE_START) {
            HandleStk500();
        } else if (hasTerminal && c >= 0) {
            FeedCommandLine(c);
        }
    }
}
