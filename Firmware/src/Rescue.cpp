/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The rescue and the repair of a device.
 *
 */

#include "Rescue.h"

#include <avr/eeprom.h>
#include <string.h>

#include "Serial.h"

static uint16_t EEMEM rescueCount; // An erased EEPROM contains 0xFFFF.

void PrintBytes(const uint8_t *bytes, uint8_t count) {
    for (uint8_t i = 0; i < count; i++) {
        PRINT(" %02X", bytes[i]);
    }
}

uint8_t FuseByteCount(const AvrIspProgrammerHvDevice_t *device) {
    return device->fuseMask[2] ? 3 : device->fuseMask[1] ? 2
                                                         : 1;
}

const AvrIspProgrammerHvDevice_t *OpenTarget(void) {
    uint8_t signature[3];
    const AvrIspProgrammerHvDevice_t *device = FindTarget(signature);

    PRINT("Signature:");
    PrintBytes(signature, 3);
    PRINT("\r\n");
    if (device == NULL) {
        PRINT("No known device\r\n");
        return NULL;
    }
    PRINT("Device: %s%S\r\n", device->name, chosenDevice >= 0 ? PSTR(" (chosen)") : PSTR(""));
    return device;
}

/**
 * Tells in plain language why a device does not answer on ISP.
 */
static void PrintDiagnosis(const AvrIspProgrammerHvDevice_t *device, const uint8_t fuses[3]) {
    uint8_t isIspOff = 0;
    PRINT("Diagnosis:\r\n");
    if (AvrIspProgrammerHvIsIspOff(device, fuses, AVR_ISP_PROGRAMMER_HV_RSTDISBL)) {
        PRINT("- The RESET pin is off (RSTDISBL). ISP is not possible.\r\n");
        isIspOff = 1;
    }
    if (AvrIspProgrammerHvIsIspOff(device, fuses, AVR_ISP_PROGRAMMER_HV_DWEN)) {
        PRINT("- debugWIRE uses the RESET pin (DWEN). ISP is not possible.\r\n");
        isIspOff = 1;
    }
    if (AvrIspProgrammerHvIsIspOff(device, fuses, AVR_ISP_PROGRAMMER_HV_SPIEN)) {
        PRINT("- ISP is off (SPIEN).\r\n");
        isIspOff = 1;
    }
    if (AvrIspProgrammerHvIsLocked(device)) {
        PRINT("- The device is locked. Only a chip erase can unlock it.\r\n");
    }

    // The SCK period is more than 4 clock cycles (8271G, page 299, 28.8 "Serial Downloading"). CKDIV8 can divide the clock by 8.
    switch (AvrIspProgrammerHvGetClock(device, fuses)) {
        case AVR_ISP_PROGRAMMER_HV_CLOCK_SLOW:
            PRINT("- The clock is very slow: 32 - 512 kHz. ISP must be slower than 1 kHz.\r\n");
            break;
        case AVR_ISP_PROGRAMMER_HV_CLOCK_WATCH:
            PRINT("- ISP needs a 32 kHz crystal, and must be slower than 1 kHz.\r\n");
            break;
        case AVR_ISP_PROGRAMMER_HV_CLOCK_EXTERNAL:
            PRINT("- ISP needs a clock signal on XTAL1.\r\n");
            break;
        case AVR_ISP_PROGRAMMER_HV_CLOCK_CRYSTAL:
            PRINT("- ISP needs a crystal or a clock signal on XTAL1.\r\n");
            break;
        case AVR_ISP_PROGRAMMER_HV_CLOCK_RC:
            PRINT("- ISP needs a resistor and a capacitor on XTAL1.\r\n");
            break;
        case AVR_ISP_PROGRAMMER_HV_CLOCK_RESERVED:
            PRINT("- The clock setting does not exist. ISP can fail.\r\n");
            break;
        default:
            if (!isIspOff) {
                PRINT("- The fuse bits allow ISP.\r\n");
            }
    }
}

void PrintBits(const AvrIspProgrammerHvDevice_t *device) {
    uint8_t fuses[3];
    AvrIspProgrammerHvReadFuseBits(device, fuses);
    PRINT("Fuse bits:");
    PrintBytes(fuses, FuseByteCount(device));
    PRINT(", default:");
    PrintBytes(device->fuses, FuseByteCount(device));
    PRINT("\r\nLock bits: %02X, %S\r\n", AvrIspProgrammerHvReadLockBits(device), AvrIspProgrammerHvIsLocked(device) ? PSTR("locked") : PSTR("not locked"));
    PrintDiagnosis(device, fuses);
}

uint8_t EraseTarget(const AvrIspProgrammerHvDevice_t *device) {
    uint8_t ok = AvrIspProgrammerHvErase(device) && !AvrIspProgrammerHvIsLocked(device);
    PRINT("Chip erase: %S\r\n", ok ? PSTR("OK") : PSTR("FAILED"));
    return ok;
}

uint8_t WriteFuses(const AvrIspProgrammerHvDevice_t *device, const uint8_t fuses[3]) {
    uint8_t ok = AvrIspProgrammerHvWriteFuseBits(device, fuses);
    PRINT("Write fuse bits:");
    PrintBytes(fuses, FuseByteCount(device));
    PRINT(" %S\r\n", ok ? PSTR("OK") : PSTR("FAILED"));
    return ok;
}

static void CountRescue(void) {
    uint16_t count = eeprom_read_word(&rescueCount) + 1;
    if (count == 0) {
        count = 1;
    }
    eeprom_update_word(&rescueCount, count);
    PRINT("Rescued devices: %u\r\n", count);
}

LedState_t Rescue(void) {
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device == NULL) {
        return LED_NO_DEVICE;
    }
    PrintBits(device);

    if (AvrIspProgrammerHvIsLocked(device)) {
        if (!IsEraseAllowed()) {
            PRINT("Only a chip erase can unlock this device. Allow it with SW2.\r\n");
            return LED_LOCKED;
        }
        if (!EraseTarget(device)) {
            return LED_FAILED;
        }
    } else {
        uint8_t fuses[3];
        AvrIspProgrammerHvReadFuseBits(device, fuses);
        if (memcmp(fuses, device->fuses, sizeof(fuses)) == 0) {
            PRINT("Nothing to rescue\r\n");
            return LED_FIXED;
        }
    }
    if (!WriteFuses(device, device->fuses)) {
        return LED_FAILED;
    }
    CountRescue();
    return LED_FIXED;
}

LedState_t Repair(void) {
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device == NULL) {
        return LED_NO_DEVICE;
    }
    PrintBits(device);

    uint8_t fuses[3];
    AvrIspProgrammerHvReadFuseBits(device, fuses);
    if (AvrIspProgrammerHvGetClock(device, fuses) != AvrIspProgrammerHvGetClock(device, device->fuses)) {
        PRINT("A repair does not change the clock. 'rescue' does.\r\n");
    }
    if (AvrIspProgrammerHvRepairFuseBits(device, fuses) == 0) {
        PRINT("Nothing to repair\r\n");
        return LED_FIXED;
    }
    if (AvrIspProgrammerHvIsLocked(device)) {
        PRINT("A locked device needs 'rescue'\r\n");
        return LED_LOCKED;
    }
    if (!WriteFuses(device, fuses)) {
        return LED_FAILED;
    }
    CountRescue();
    return LED_FIXED;
}
