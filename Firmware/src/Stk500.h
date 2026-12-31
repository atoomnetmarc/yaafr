/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The STK500 protocol, version 2, for avrdude.
 *
 * Sources:
 * - 2591C: Atmel application note AVR068 "STK500 Communication Protocol", revision 2591C (06/06), and its file command.h with the values of the constants.
 *
 */

#pragma once

#define STK_MESSAGE_START 0x1B

/**
 * Handles the messages of the host. Call this after the first STK_MESSAGE_START.
 */
void HandleStk500(void);
