/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The commands on the serial port.
 *
 */

#pragma once

void InitializeCommands(void);

/**
 * Handles a received character.
 */
void FeedCommandLine(char c);

/**
 * Does the same as the command "rescue".
 */
void RunRescue(void);
