/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The commands on the serial port.
 *
 */

#include "Commands.h"

#include <ctype.h>
#include <stdlib.h>
#include <string.h>

#include <SerialCli.h>

#include "Rescue.h"
#include "Serial.h"

#define KEY_CTRL_C 0x03

/**
 * Parses hexadecimal bytes.
 *
 * @returns 1 when all arguments are bytes, otherwise 0.
 */
static uint8_t ParseBytes(char **arguments, uint8_t count, uint8_t *bytes) {
    for (uint8_t i = 0; i < count; i++) {
        char *end;
        unsigned long value = strtoul(arguments[i], &end, 16);
        if (end == arguments[i] || *end != '\0' || value > 0xFF) {
            return 0;
        }
        bytes[i] = value;
    }
    return 1;
}

static void CommandRescue(int, char **) {
    ledState = Rescue();
}

static void CommandRepair(int, char **) {
    ledState = Repair();
}

static void CommandDetect(int, char **) {
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device != NULL) {
        PrintBits(device);
    }
}

static void CommandDevice(int argc, char **argv) {
    if (argc == 1) {
        for (uint8_t i = 0; i < AVR_ISP_PROGRAMMER_HV_DEVICE_COUNT; i++) {
            const AvrIspProgrammerHvDevice_t *device = GetDevice(i);
            PRINT("%-12s", device->name);
            PrintBytes(device->signature, 3);
            PRINT("%S\r\n", i == chosenDevice ? PSTR(" (chosen)") : PSTR(""));
        }
        return;
    }
    if (strcasecmp_P(argv[1], PSTR("auto")) == 0) {
        chosenDevice = -1;
        PRINT("The signature gives the device\r\n");
        return;
    }
    for (uint8_t i = 0; i < AVR_ISP_PROGRAMMER_HV_DEVICE_COUNT; i++) {
        if (strcasecmp(argv[1], GetDevice(i)->name) == 0) {
            chosenDevice = i;
            PRINT("The firmware ignores the signature until 'device auto'\r\n");
            return;
        }
    }
    PRINT("Unknown device\r\n");
}

static void CommandErase(int, char **) {
    if (!IsEraseAllowed()) {
        PRINT("Allow a chip erase with SW2\r\n");
        return;
    }
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device != NULL) {
        EraseTarget(device);
    }
}

static void CommandFuses(int argc, char **argv) {
    uint8_t fuses[3] = {0xFF, 0xFF, 0xFF};
    uint8_t count = argc - 1;
    uint8_t useDefault = argc == 2 && strcasecmp_P(argv[1], PSTR("default")) == 0;

    if (!useDefault && (count > 3 || !ParseBytes(&argv[1], count, fuses))) {
        PRINT("Usage: fuses [default | low [high [extended]]]\r\n");
        return;
    }
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device == NULL) {
        return;
    }
    if (count > 0) {
        if (!useDefault && count != FuseByteCount(device)) {
            PRINT("This device has %u fuse bytes\r\n", FuseByteCount(device));
            return;
        }
        if (AvrIspProgrammerHvIsLocked(device)) {
            PRINT("The device is locked. Erase it first.\r\n");
            return;
        }
        WriteFuses(device, useDefault ? device->fuses : fuses);
    }
    PrintBits(device);
}

static void CommandLock(int argc, char **argv) {
    uint8_t lockBits;
    if (argc != 2 || !ParseBytes(&argv[1], 1, &lockBits)) {
        PRINT("Usage: lock byte\r\n");
        return;
    }
    const AvrIspProgrammerHvDevice_t *device = OpenTarget();
    if (device != NULL) {
        uint8_t ok = AvrIspProgrammerHvWriteLockBits(device, lockBits);
        PRINT("Write lock bits: %S\r\n", ok ? PSTR("OK") : PSTR("FAILED"));
        PrintBits(device);
    }
}

/**
 * Parses "flash" or "eeprom", and switches the target on.
 *
 * @returns 1 when the memory is accessible, otherwise 0.
 */
static uint8_t OpenMemory(const char *name) {
    memory.isEeprom = strcasecmp_P(name, PSTR("eeprom")) == 0;
    if (!memory.isEeprom && strcasecmp_P(name, PSTR("flash")) != 0) {
        PRINT("Choose flash or eeprom\r\n");
        return 0;
    }
    memory.isPageChanged = 0;
    memory.isFailed = 0;
    memory.device = OpenTarget();
    if (memory.device == NULL) {
        return 0;
    }
    if (AvrIspProgrammerHvIsLocked(memory.device)) {
        PRINT("The device is locked. Erase it first.\r\n");
        return 0;
    }
    return 1;
}

static void PrintWriteResult(void) {
    PRINT("Write: %S\r\n", memory.isFailed ? PSTR("FAILED. Is the memory erased?") : PSTR("OK"));
}

/**
 * Parses a hexadecimal address.
 *
 * @returns 1 when the argument is an address, otherwise 0.
 */
static uint8_t ParseAddress(const char *argument, uint32_t *address) {
    char *end;
    *address = strtoul(argument, &end, 16);
    return end != argument && *end == '\0';
}

static void CommandRead(int argc, char **argv) {
    uint32_t address;
    if (argc != 3 || !ParseAddress(argv[2], &address)) {
        PRINT("Usage: read flash|eeprom address\r\n");
        return;
    }
    if (!OpenMemory(argv[1])) {
        return;
    }
    PRINT("%05lX:", address);
    for (uint8_t i = 0; i < 16 && address < MemorySize(); i++) {
        PRINT(" %02X", ReadMemory(address++));
    }
    PRINT("\r\n");
}

static void CommandWrite(int argc, char **argv) {
    uint8_t bytes[8];
    uint32_t address;
    uint8_t count = argc - 3;
    if (argc < 4 || count > sizeof(bytes) || !ParseAddress(argv[2], &address) || !ParseBytes(&argv[3], count, bytes)) {
        PRINT("Usage: write flash|eeprom address byte... (1 - 8 bytes)\r\n");
        return;
    }
    if (!OpenMemory(argv[1])) {
        return;
    }
    if (address >= MemorySize() || count > MemorySize() - address) {
        PRINT("The memory has %lX bytes\r\n", MemorySize());
        return;
    }
    for (uint8_t i = 0; i < count; i++) {
        WriteMemory(address + i, bytes[i]);
    }
    WritePage();
    PrintWriteResult();
}

/**
 * Receives an Intel HEX record: the count, the address (2 bytes), the type, the data and the checksum.
 *
 * @returns 1 for a correct record, 0 for a wrong record and -1 after Ctrl-C.
 */
static int8_t ReceiveRecord(uint8_t *record, uint8_t size) {
    int c;
    do {
        c = ReceiveChar();
        if (c == KEY_CTRL_C) {
            return -1;
        }
    } while (c != ':');

    uint8_t sum = 0;
    // The first byte gives the length. The other bytes are 2 for the address, 1 for the type and 1 for the checksum.
    for (uint8_t i = 0; i == 0 || i < record[0] + 5; i++) {
        char digits[3] = "";
        for (uint8_t j = 0; j < 2; j++) {
            do {
                c = ReceiveChar();
            } while (c < 0);
            if (c == KEY_CTRL_C) {
                return -1;
            }
            digits[j] = c;
        }
        char *argument = digits;
        if (!isxdigit(digits[0]) || !isxdigit(digits[1]) || !ParseBytes(&argument, 1, &record[i]) || record[0] > size - 5) {
            return 0;
        }
        sum += record[i];
    }
    return sum == 0;
}

/**
 * Writes the data of Intel HEX records, until the end of file record. Answers each record with '.', or with '!' for an error.
 */
static void CommandHex(int argc, char **argv) {
    if (argc != 2) {
        PRINT("Usage: hex flash|eeprom\r\n");
        return;
    }
    if (!OpenMemory(argv[1])) {
        return;
    }
    PRINT("Paste the file. Ctrl-C stops.\r\n");

    static uint8_t record[5 + 32];
    uint32_t base = 0;
    uint8_t isCorrupt = 0;
    while (1) {
        int8_t result = ReceiveRecord(record, sizeof(record));
        if (result < 0) {
            PRINT("\r\nStopped. The memory is not complete.\r\n");
            return;
        }
        uint8_t count = record[0];
        uint8_t type = record[3];
        uint16_t value = record[4] << 8 | record[5];
        uint32_t address = base + (uint16_t)(record[1] << 8 | record[2]);
        uint8_t wasFailed = memory.isFailed;
        memory.isFailed = 0;

        if (result == 1 && type == 0x00) {
            if (memory.isEeprom) {
                // The linker puts the EEPROM at 0x810000.
                address &= 0xFFFF;
            }
            result = address < MemorySize() && count <= MemorySize() - address;
            for (uint8_t i = 0; result && i < count; i++) {
                WriteMemory(address + i, record[4 + i]);
            }
        } else if (result == 1 && type == 0x01) {
            WritePage();
        } else if (result == 1 && type == 0x02) {
            base = (uint32_t)value << 4;
        } else if (result == 1 && type == 0x04) {
            base = (uint32_t)value << 16;
        }

        SendChar(result == 1 && !memory.isFailed ? '.' : '!');
        isCorrupt |= result != 1;
        memory.isFailed |= wasFailed;
        if (result == 1 && type == 0x01) {
            break;
        }
    }
    PRINT("\r\n");
    if (isCorrupt) {
        PRINT("Write: FAILED. The file has a wrong record, or does not fit.\r\n");
    } else {
        PrintWriteResult();
    }
}

/**
 * Runs a command. The target is off before and after it.
 */
template <void (*Command)(int, char **)>
static void Run(int argc, char **argv) {
    ledState = LED_OFF;
    ShowLeds(0);
    Command(argc, argv);
    AvrIspProgrammerHvExit();
}

static const char helpTitle[] PROGMEM = "Yaafr";
static cli::SerialCli commandLine([](const char *data, size_t length) { fwrite(data, 1, length, stdout); }, helpTitle);

void InitializeCommands(void) {
    commandLine.registerCommand({CLI_TEXT("rescue"), Run<CommandRescue>, CLI_TEXT("Unlock and write default fuse bits")});
    commandLine.registerCommand({CLI_TEXT("repair"), Run<CommandRepair>, CLI_TEXT("Only switch ISP on again")});
    commandLine.registerCommand({CLI_TEXT("detect"), Run<CommandDetect>, CLI_TEXT("Show the device and its bits")});
    commandLine.registerCommand({CLI_TEXT("fuses"), Run<CommandFuses>, CLI_TEXT("Show or write: default | low high ext")});
    commandLine.registerCommand({CLI_TEXT("lock"), Run<CommandLock>, CLI_TEXT("Write the lock bits")});
    commandLine.registerCommand({CLI_TEXT("erase"), Run<CommandErase>, CLI_TEXT("Chip erase")});
    commandLine.registerCommand({CLI_TEXT("read"), Run<CommandRead>, CLI_TEXT("Show 16 bytes: flash|eeprom address")});
    commandLine.registerCommand({CLI_TEXT("write"), Run<CommandWrite>, CLI_TEXT("flash|eeprom address byte...")});
    commandLine.registerCommand({CLI_TEXT("hex"), Run<CommandHex>, CLI_TEXT("Write Intel HEX: flash|eeprom")});
    commandLine.registerCommand({CLI_TEXT("device"), Run<CommandDevice>, CLI_TEXT("List, or choose: auto | name")});
}

void FeedCommandLine(char c) {
    commandLine.feed(c);
}

void RunRescue(void) {
    Run<CommandRescue>(0, nullptr);
}
