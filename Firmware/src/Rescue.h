/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The rescue and the repair of a device. These functions print what they do.
 *
 */

#pragma once

#include "Panel.h"
#include "Target.h"

void PrintBytes(const uint8_t *bytes, uint8_t count);

uint8_t FuseByteCount(const AvrIspProgrammerHvDevice_t *device);

/**
 * Does the same as FindTarget(), and prints the result.
 */
const AvrIspProgrammerHvDevice_t *OpenTarget(void);

/**
 * Prints the fuse bits, the lock bits and the diagnosis.
 */
void PrintBits(const AvrIspProgrammerHvDevice_t *device);

/**
 * @returns 1 when the device is erased and not locked, otherwise 0.
 */
uint8_t EraseTarget(const AvrIspProgrammerHvDevice_t *device);

uint8_t WriteFuses(const AvrIspProgrammerHvDevice_t *device, const uint8_t fuses[3]);

/**
 * Erases a locked device, and writes the default fuse bits.
 */
LedState_t Rescue(void);

/**
 * Changes only the fuse bits that switch ISP off. The program in the device stays.
 */
LedState_t Repair(void);
