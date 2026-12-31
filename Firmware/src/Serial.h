/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The serial port, with software flow control.
 *
 */

#pragma once

#include <avr/pgmspace.h>
#include <stdint.h>
#include <stdio.h>

// Text stays in flash.
#define PRINT(format, ...) printf_P(PSTR(format), ##__VA_ARGS__)

/**
 * Starts the serial port, and connects it to stdout.
 */
void InitializeSerial(void);

/**
 * Switches the flow control off for binary data, or on for text.
 */
void SetSerialBinary(uint8_t on);

void SendChar(char c);

/**
 * @returns The next received character, or -1 when there is none.
 */
int ReceiveChar(void);

/**
 * @returns The next received character, or -1 after a silence.
 */
int WaitForChar(uint16_t milliseconds);
