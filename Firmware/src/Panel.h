/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The LEDs and switch SW2 of the board.
 *
 */

#pragma once

#include <stdint.h>

typedef enum {
    LED_OFF,
    LED_FIXED,     // Green on.
    LED_NO_DEVICE, // Red on.
    LED_LOCKED,    // Green flashes.
    LED_FAILED,    // Red flashes.
} LedState_t;

extern LedState_t ledState;

void InitializePanel(void);

/**
 * Shows the LED state. The LEDs share their pins with signals of the target, so the target must be off.
 */
void ShowLeds(uint8_t flashOn);

/**
 * @returns 1 when SW2 allows a chip erase, otherwise 0.
 */
uint8_t IsEraseAllowed(void);
