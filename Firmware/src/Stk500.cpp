/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The STK500 protocol, version 2, for avrdude.
 *
 * Sources:
 * - 2545T: Atmel ATmega48/88/168 datasheet, revision 2545T (05/2011).
 * - 2591C: Atmel application note AVR068 "STK500 Communication Protocol", revision 2591C (06/06), and its file command.h with the values of the constants.
 *
 */

#include "Stk500.h"

#include <string.h>

#include "Panel.h"
#include "Serial.h"
#include "Target.h"

// The values come from command.h (2591C). An HVSP command is the HVPP command plus 0x10.
#define STK_TOKEN              0x0E
#define STK_SIGN_ON            0x01
#define STK_GET_PARAMETER      0x03
#define STK_LOAD_ADDRESS       0x06
#define STK_ENTER_PROGMODE     0x20
#define STK_LEAVE_PROGMODE     0x21
#define STK_CHIP_ERASE         0x22
#define STK_PROGRAM_FLASH      0x23
#define STK_READ_FLASH         0x24
#define STK_PROGRAM_EEPROM     0x25
#define STK_READ_EEPROM        0x26
#define STK_PROGRAM_FUSE       0x27
#define STK_READ_FUSE          0x28
#define STK_PROGRAM_LOCK       0x29
#define STK_READ_LOCK          0x2A
#define STK_READ_SIGNATURE     0x2B
#define STK_READ_OSCCAL        0x2C
#define STK_SET_CONTROL_STACK  0x2D
#define STK_FIRST_HVSP         0x30
#define STK_LAST_HVSP          0x3C
#define STK_OK                 0x00
#define STK_FAILED             0xC0
#define STK_UNKNOWN            0xC9
#define STK_CHECKSUM_ERROR     0xB0
#define STK_PARAMETER_SW_MAJOR 0x91
#define STK_PARAMETER_VTARGET  0x94

#define STK_HEADER_SIZE     5 // The start, the sequence number, the size (2 bytes) and the token.
#define STK_PARAMETERS_SIZE 5 // The command and its parameters. The data of a page comes after them.
#define STK_BYTE_TIMEOUT_MS 50
#define STK_SILENCE_MS      2000

/**
 * Receives the rest of a message header. The first byte is already in the header.
 *
 * @returns 1 for a correct header. 0 for other input, for example an arrow key: it also starts with 0x1B.
 */
static uint8_t StkReceiveHeader(uint8_t header[STK_HEADER_SIZE]) {
    for (uint8_t i = 1; i < STK_HEADER_SIZE; i++) {
        int c = WaitForChar(STK_BYTE_TIMEOUT_MS);
        // The size of the body is less than 512 bytes.
        if (c < 0 || (i == 2 && c > 1) || (i == 4 && c != STK_TOKEN)) {
            return 0;
        }
        header[i] = c;
    }
    return 1;
}

/**
 * Receives the body and the checksum of a message (2591C, page 2, Table 3-1 "Common message format fields"). The data of a page goes to memory.page.
 *
 * @returns 1 for a correct message, otherwise 0.
 */
static uint8_t StkReceiveBody(const uint8_t header[STK_HEADER_SIZE], uint8_t parameters[STK_PARAMETERS_SIZE]) {
    uint16_t size = header[2] << 8 | header[3];
    uint8_t checksum = 0;
    for (uint8_t i = 0; i < STK_HEADER_SIZE; i++) {
        checksum ^= header[i];
    }
    for (uint16_t i = 0; i <= size; i++) {
        int c = WaitForChar(STK_BYTE_TIMEOUT_MS);
        if (c < 0) {
            return 0;
        }
        checksum ^= c;
        if (i < size && i < STK_PARAMETERS_SIZE) {
            parameters[i] = c;
        } else if (i < size && i - STK_PARAMETERS_SIZE < sizeof(memory.page)) {
            memory.page[i - STK_PARAMETERS_SIZE] = c;
        }
    }
    return checksum == 0 && size > 0 && size <= STK_PARAMETERS_SIZE + sizeof(memory.page);
}

static uint8_t stkChecksum;

static void StkSend(uint8_t value) {
    stkChecksum ^= value;
    SendChar(value);
}

/**
 * Starts an answer. The data comes after it, and StkRun() sends the checksum.
 */
static void StkStartAnswer(uint8_t sequenceNumber, uint8_t command, uint8_t status, uint16_t dataSize) {
    uint16_t size = dataSize + 2;
    stkChecksum = 0;
    StkSend(STK_MESSAGE_START);
    StkSend(sequenceNumber);
    StkSend(size >> 8);
    StkSend(size);
    StkSend(STK_TOKEN);
    StkSend(command);
    StkSend(status);
}

static uint8_t stkIsTargetOn;
static uint8_t stkSignature[3]; // The signature of the device that the host programs.

/**
 * Switches the target on again after a silence, for example in the terminal mode of avrdude.
 *
 * @returns 1 when the same device is in programming mode, otherwise 0.
 */
static uint8_t StkResumeTarget(void) {
    if (!stkIsTargetOn) {
        uint8_t signature[3];
        memory.device = FindTarget(signature);
        stkIsTargetOn = memory.device != NULL && memcmp(memory.device->signature, stkSignature, sizeof(stkSignature)) == 0;
    }
    return stkIsTargetOn;
}

static uint8_t StkEnterProgrammingMode(void) {
    uint8_t signature[3];
    memory.device = FindTarget(signature);
    stkIsTargetOn = memory.device != NULL;
    if (stkIsTargetOn) {
        memcpy(stkSignature, memory.device->signature, sizeof(stkSignature));
    }
    return stkIsTargetOn;
}

/**
 * Writes memory.page. A byte 0xFF keeps the value in the device: avrdude uses it for a byte that is not in the file, also after the end of the EEPROM.
 *
 * @returns 1 when the data reads back correctly, otherwise 0.
 */
static uint8_t StkProgramMemory(uint32_t address, uint16_t count) {
    if (count > sizeof(memory.page)) {
        return 0;
    }
    if (memory.isEeprom) {
        for (uint16_t i = 0; i < count; i++) {
            if (memory.page[i] != 0xFF && (address + i >= MemorySize() || !AvrIspProgrammerHvWriteEeprom(memory.device, address + i, memory.page[i]))) {
                return 0;
            }
        }
        return 1;
    }
    uint16_t pageSize = 2 * memory.device->flashPageWords;
    if (address % pageSize != 0 || count % pageSize != 0 || address >= MemorySize() || count > MemorySize() - address) {
        return 0;
    }
    for (uint16_t i = 0; i < count; i++) {
        if (memory.page[i] == 0xFF) {
            memory.page[i] = ReadMemory(address + i);
        }
    }
    for (uint16_t i = 0; i < count; i += pageSize) {
        if (!AvrIspProgrammerHvWriteFlashPage(memory.device, address + i, &memory.page[i])) {
            return 0;
        }
    }
    return 1;
}

/**
 * @returns 1 when lock bits 1 and 2 are both programmed, otherwise 0. The flash and the EEPROM then read as wrong data (2545T, page 285, Table 28-2 "Lock bit protection modes").
 */
static uint8_t StkIsReadLocked(void) {
    return (AvrIspProgrammerHvReadLockBits(memory.device) & memory.device->fuseLockMask) == 0;
}

static uint8_t StkProgramFuse(uint8_t number, uint8_t value) {
    uint8_t fuses[3];
    if (number >= sizeof(fuses)) {
        return 0;
    }
    AvrIspProgrammerHvReadFuseBits(memory.device, fuses);
    fuses[number] = value;
    return AvrIspProgrammerHvWriteFuseBits(memory.device, fuses);
}

/**
 * Reads the byte that a command for the fuse bits, the lock bits, the signature or the calibration byte selects.
 */
static uint8_t StkReadByte(uint8_t command, uint8_t address) {
    if (command == STK_READ_FUSE) {
        uint8_t fuses[3];
        AvrIspProgrammerHvReadFuseBits(memory.device, fuses);
        return address < sizeof(fuses) ? fuses[address] : 0xFF;
    }
    if (command == STK_READ_LOCK) {
        return AvrIspProgrammerHvReadLockBits(memory.device);
    }
    // The signature is in the low bytes, and the calibration is in the high bytes (2545T, page 297, 28.7.13 "Reading the signature bytes", and page 298, 28.7.14 "Reading the calibration byte").
    AvrIspProgrammerHvLoadCommand(memory.device->interface, 0x08);
    AvrIspProgrammerHvLoad(memory.device->interface, 0, 0, address);
    return AvrIspProgrammerHvRead(memory.device->interface, command == STK_READ_OSCCAL, 0);
}

/**
 * Executes a command and sends the answer (2591C, page 15, 5.3 "Parallel Programming Mode Commands", and page 21, 5.4 "High Voltage Serial Programming Commands").
 *
 * The firmware ignores the control stack and the times in the commands. The library knows the pins and the times of each device.
 */
static void StkExecute(uint8_t sequenceNumber, const uint8_t parameters[STK_PARAMETERS_SIZE]) {
    static uint32_t address; // In words for the flash, and in bytes for the EEPROM.
    uint8_t command = parameters[0];
    if (command >= STK_FIRST_HVSP && command <= STK_LAST_HVSP) {
        command -= 0x10;
    }
    memory.isEeprom = command == STK_PROGRAM_EEPROM || command == STK_READ_EEPROM;
    uint16_t count = parameters[1] << 8 | parameters[2];
    uint32_t start = memory.isEeprom ? address : address * 2; // The multiplication removes bit 31, which only tells that the flash is large.
    uint8_t ok = 1;

    if (command >= STK_CHIP_ERASE && command <= STK_READ_OSCCAL && !StkResumeTarget()) {
        StkStartAnswer(sequenceNumber, parameters[0], STK_FAILED, 0);
        return;
    }

    switch (command) {
        case STK_SIGN_ON:
            StkStartAnswer(sequenceNumber, parameters[0], STK_OK, 9);
            StkSend(8);
            for (const char *c = PSTR("STK500_2"); pgm_read_byte(c) != '\0'; c++) {
                StkSend(pgm_read_byte(c));
            }
            return;
        case STK_GET_PARAMETER:
            StkStartAnswer(sequenceNumber, parameters[0], STK_OK, 1);
            // Protocol version 2, and a target voltage of 5.0 V.
            StkSend(parameters[1] == STK_PARAMETER_SW_MAJOR ? 2 : parameters[1] == STK_PARAMETER_VTARGET ? 50
                                                                                                         : 0);
            return;
        case STK_READ_FLASH:
        case STK_READ_EEPROM:
            ok = !StkIsReadLocked() && start < MemorySize() && count <= MemorySize() - start;
            if (!ok) {
                break;
            }
            StkStartAnswer(sequenceNumber, parameters[0], STK_OK, count + 1);
            for (uint16_t i = 0; i < count; i++) {
                StkSend(ReadMemory(start + i));
            }
            StkSend(STK_OK);
            address += memory.isEeprom ? count : count / 2;
            return;
        case STK_READ_FUSE:
        case STK_READ_LOCK:
        case STK_READ_SIGNATURE:
        case STK_READ_OSCCAL:
            StkStartAnswer(sequenceNumber, parameters[0], STK_OK, 1);
            StkSend(StkReadByte(command, parameters[1]));
            return;
        case STK_LOAD_ADDRESS:
            address = (uint32_t)count << 16 | (uint16_t)(parameters[3] << 8 | parameters[4]);
            break;
        case STK_SET_CONTROL_STACK:
            break;
        case STK_ENTER_PROGMODE:
            ok = StkEnterProgrammingMode();
            break;
        case STK_LEAVE_PROGMODE:
            AvrIspProgrammerHvExit();
            stkIsTargetOn = 0;
            break;
        case STK_CHIP_ERASE:
            ok = IsEraseAllowed() && AvrIspProgrammerHvErase(memory.device) && !AvrIspProgrammerHvIsLocked(memory.device);
            break;
        case STK_PROGRAM_FLASH:
        case STK_PROGRAM_EEPROM:
            // Writing changes the program too, also without a chip erase.
            ok = IsEraseAllowed() && StkProgramMemory(start, count);
            address += memory.isEeprom ? count : count / 2;
            break;
        case STK_PROGRAM_FUSE:
            ok = StkProgramFuse(parameters[1], parameters[2]);
            break;
        case STK_PROGRAM_LOCK:
            ok = AvrIspProgrammerHvWriteLockBits(memory.device, parameters[2]);
            break;
        default:
            StkStartAnswer(sequenceNumber, parameters[0], STK_UNKNOWN, 0);
            return;
    }
    StkStartAnswer(sequenceNumber, parameters[0], ok ? STK_OK : STK_FAILED, 0);
}

/**
 * Answers messages, until the host leaves programming mode or is silent. The target is off before and after it.
 *
 * @param header The header of the first message.
 */
static void StkRun(uint8_t header[STK_HEADER_SIZE]) {
    uint8_t parameters[STK_PARAMETERS_SIZE] = {0};
    // The LEDs share their pins with the target.
    ledState = LED_OFF;
    ShowLeds(0);
    SetSerialBinary(1);
    do {
        if (StkReceiveBody(header, parameters)) {
            StkExecute(header[1], parameters);
        } else {
            StkStartAnswer(header[1], STK_CHECKSUM_ERROR, STK_CHECKSUM_ERROR, 0);
        }
        SendChar(stkChecksum);
    } while (parameters[0] != STK_LEAVE_PROGMODE && parameters[0] != STK_LEAVE_PROGMODE + 0x10 && WaitForChar(STK_SILENCE_MS) == STK_MESSAGE_START && StkReceiveHeader(header));
    SetSerialBinary(0);
    AvrIspProgrammerHvExit();
    stkIsTargetOn = 0;
}

void HandleStk500(void) {
    uint8_t header[STK_HEADER_SIZE] = {STK_MESSAGE_START};
    if (StkReceiveHeader(header)) {
        StkRun(header);
    }
}
