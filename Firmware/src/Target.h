/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The device in the socket, and its flash and EEPROM.
 *
 */

#pragma once

#include <stdint.h>

#include <AvrIspProgrammer/HighVoltage.h>

extern int8_t chosenDevice; // The number of the device that the user chose, or -1 for detection.

/**
 * @returns The properties of a device. The next call overwrites them.
 */
const AvrIspProgrammerHvDevice_t *GetDevice(uint8_t number);

/**
 * Switches the target on and finds the device.
 *
 * @returns The device, in programming mode, or NULL when there is no known device.
 */
const AvrIspProgrammerHvDevice_t *FindTarget(uint8_t signature[3]);

/**
 * Collects bytes for the flash or the EEPROM. The flash waits for a complete page.
 */
typedef struct {
    const AvrIspProgrammerHvDevice_t *device;
    uint8_t isEeprom;
    uint8_t isPageChanged;
    uint8_t isFailed;
    uint32_t pageAddress;
    uint8_t page[256];
} Memory_t;

extern Memory_t memory;

uint32_t MemorySize(void);

uint8_t ReadMemory(uint32_t address);

/**
 * Writes a byte. Call WritePage() after the last byte.
 */
void WriteMemory(uint32_t address, uint8_t value);

void WritePage(void);
