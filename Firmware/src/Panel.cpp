/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The LEDs and switch SW2 of the board.
 *
 */

#include "Panel.h"

#include <avr/io.h>

#include <AvrIspProgrammerImplementationSpecific.h>

#define PIN_ERASE       PC4 // SW2. Low: a chip erase is allowed.
#define PIN_LED_FAIL    PIN_XA0_SII
#define PIN_LED_SUCCESS PIN_XA1_SDI

LedState_t ledState;

void InitializePanel(void) {
    PORTC |= _BV(PIN_ERASE);
}

void ShowLeds(uint8_t flashOn) {
    SetPin(&PORTC, PIN_LED_SUCCESS, ledState == LED_FIXED || (ledState == LED_LOCKED && flashOn));
    SetPin(&PORTC, PIN_LED_FAIL, ledState == LED_NO_DEVICE || (ledState == LED_FAILED && flashOn));
}

uint8_t IsEraseAllowed(void) {
    return bit_is_clear(PINC, PIN_ERASE);
}
