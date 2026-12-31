/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The device in the socket, and its flash and EEPROM.
 *
 */

#include "Target.h"

int8_t chosenDevice = -1;

Memory_t memory;

const AvrIspProgrammerHvDevice_t *GetDevice(uint8_t number) {
    return AvrIspProgrammerHvGetDevice(number);
}

const AvrIspProgrammerHvDevice_t *FindTarget(uint8_t signature[3]) {
    if (chosenDevice < 0) {
        return AvrIspProgrammerHvDetect(signature);
    }
    const AvrIspProgrammerHvDevice_t *device = GetDevice(chosenDevice);
    AvrIspProgrammerHvEnter(device->interface, device->entry);
    AvrIspProgrammerHvReadSignature(device->interface, signature);
    return device;
}

uint32_t MemorySize(void) {
    return memory.isEeprom ? memory.device->eepromSize : memory.device->flashKilobytes * 1024UL;
}

uint8_t ReadMemory(uint32_t address) {
    return memory.isEeprom ? AvrIspProgrammerHvReadEeprom(memory.device, address) : AvrIspProgrammerHvReadFlash(memory.device, address);
}

void WritePage(void) {
    if (memory.isPageChanged && !AvrIspProgrammerHvWriteFlashPage(memory.device, memory.pageAddress, memory.page)) {
        memory.isFailed = 1;
    }
    memory.isPageChanged = 0;
}

void WriteMemory(uint32_t address, uint8_t value) {
    if (memory.isEeprom) {
        if (!AvrIspProgrammerHvWriteEeprom(memory.device, address, value)) {
            memory.isFailed = 1;
        }
        return;
    }
    uint16_t offset = address % (2 * memory.device->flashPageWords);
    if (memory.isPageChanged && memory.pageAddress != address - offset) {
        WritePage();
    }
    if (!memory.isPageChanged) {
        // The other bytes of the page keep their value.
        memory.pageAddress = address - offset;
        for (uint16_t i = 0; i < 2 * memory.device->flashPageWords; i++) {
            memory.page[i] = AvrIspProgrammerHvReadFlash(memory.device, memory.pageAddress + i);
        }
        memory.isPageChanged = 1;
    }
    memory.page[offset] = value;
}
