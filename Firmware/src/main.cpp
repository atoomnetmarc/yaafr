/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rescues AVR devices with wrong fuse bits or lock bits.
 *
 * Without a terminal, the firmware rescues the device after a reset (START). With a terminal, it waits for commands.
 *
 * Sources:
 * - 8271G: Atmel ATmega48A/PA/88A/PA/168A/PA/328/P datasheet, revision 8271G (02/2013).
 *
 */

#include <avr/eeprom.h>
#include <avr/interrupt.h>
#include <avr/io.h>
#include <avr/pgmspace.h>
#include <avr/power.h>
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <util/atomic.h>

#include <AvrIspProgrammer/HighVoltage.h>
#include <SerialCli.h>

#define BAUD 38400
#include <util/setbaud.h>

#define PIN_RXD         PD0
#define PIN_ERASE       PC4 // SW2. Low: a chip erase is allowed.
#define PIN_LED_FAIL    PIN_XA0_SII
#define PIN_LED_SUCCESS PIN_XA1_SDI

#define FLASH_PERIOD_MS 250

// Software flow control. A terminal can send more characters after XOFF, so there is much space above the limit.
#define XON                  0x11
#define XOFF                 0x13
#define RECEIVE_BUFFER_SIZE  512
#define RECEIVE_BUFFER_LIMIT 128

#define KEY_CTRL_C 0x03

// Text stays in flash.
#define PRINT(format, ...) printf_P(PSTR(format), ##__VA_ARGS__)

typedef enum {
    LED_OFF,
    LED_FIXED,     // Green on.
    LED_NO_DEVICE, // Red on.
    LED_LOCKED,    // Green flashes.
    LED_FAILED,    // Red flashes.
} LedState_t;

static LedState_t ledState;

static int8_t chosenDevice = -1; // The number of the device that the user chose, or -1 for detection.

static uint16_t EEMEM rescueCount; // An erased EEPROM contains 0xFFFF.

static uint8_t receiveBuffer[RECEIVE_BUFFER_SIZE];
static uint16_t receiveStart; // The position of the oldest character.
static volatile uint16_t receiveCount;
static volatile uint8_t isSenderStopped;

ISR(USART_RX_vect) {
    uint8_t c = UDR0;
    if (receiveCount < RECEIVE_BUFFER_SIZE) {
        receiveBuffer[(receiveStart + receiveCount) % RECEIVE_BUFFER_SIZE] = c;
        receiveCount++;
    }
    // When the transmitter is busy, the next character tries again.
    if (!isSenderStopped && receiveCount >= RECEIVE_BUFFER_LIMIT && bit_is_set(UCSR0A, UDRE0)) {
        UDR0 = XOFF;
        isSenderStopped = 1;
    }
}

static void SendChar(char c) {
    // The interrupt sends too, so check and write without an interruption.
    for (uint8_t isSent = 0; !isSent;) {
        ATOMIC_BLOCK(ATOMIC_FORCEON) {
            if (bit_is_set(UCSR0A, UDRE0)) {
                UDR0 = c;
                isSent = 1;
            }
        }
    }
}

/**
 * @returns The next received character, or -1 when there is none.
 */
static int ReceiveChar(void) {
    int c = -1;
    uint8_t mustResume = 0;
    ATOMIC_BLOCK(ATOMIC_FORCEON) {
        if (receiveCount > 0) {
            c = receiveBuffer[receiveStart];
            receiveStart = (receiveStart + 1) % RECEIVE_BUFFER_SIZE;
            receiveCount--;
        }
        if (isSenderStopped && receiveCount == 0) {
            isSenderStopped = 0;
            mustResume = 1;
        }
    }
    if (mustResume) {
        SendChar(XON);
    }
    return c;
}

static void InitializeSerial(void) {
    static FILE serial; // NOLINT(misc-non-copyable-objects): avr-libc needs a FILE of the program itself.
    UBRR0 = UBRR_VALUE;
    UCSR0A = USE_2X ? _BV(U2X0) : 0;
    UCSR0B = _BV(RXCIE0) | _BV(RXEN0) | _BV(TXEN0);
    fdev_setup_stream(
        &serial, [](char c, FILE *) {
            SendChar(c);
            return 0;
        },
        nullptr, _FDEV_SETUP_WRITE);
    stdout = &serial;
    sei();
}

/**
 * Shows the LED state. The LEDs share their pins with signals of the target, so the target must be off.
 */
static void ShowLeds(uint8_t flashOn) {
    SetPin(&PORTC, PIN_LED_SUCCESS, ledState == LED_FIXED || (ledState == LED_LOCKED && flashOn));
    SetPin(&PORTC, PIN_LED_FAIL, ledState == LED_NO_DEVICE || (ledState == LED_FAILED && flashOn));
}

static uint8_t IsEraseAllowed(void) {
    return bit_is_clear(PINC, PIN_ERASE);
}

static void PrintBytes(const uint8_t *bytes, uint8_t count) {
    for (uint8_t i = 0; i < count; i++) {
        PRINT(" %02X", bytes[i]);
    }
}

static uint8_t FuseByteCount(const AvrIspProgrammerHvDevice_t *device) {
    return device->fuseMask[2] ? 3 : device->fuseMask[1] ? 2
                                                         : 1;
}

/**
 * Switches the target on and finds the device.
 *
 * @returns The device, in programming mode, or NULL when there is no known device.
 */
static const AvrIspProgrammerHvDevice_t *OpenTarget(void) {
    const AvrIspProgrammerHvDevice_t *device;
    uint8_t signature[3];

    if (chosenDevice >= 0) {
        device = AvrIspProgrammerHvGetDevice(chosenDevice);
        AvrIspProgrammerHvEnter(device->interface, device->entry);
        AvrIspProgrammerHvReadSignature(device->interface, signature);
    } else {
        device = AvrIspProgrammerHvDetect(signature);
    }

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

static void PrintBits(const AvrIspProgrammerHvDevice_t *device) {
    uint8_t fuses[3];
    AvrIspProgrammerHvReadFuseBits(device, fuses);
    PRINT("Fuse bits:");
    PrintBytes(fuses, FuseByteCount(device));
    PRINT(", default:");
    PrintBytes(device->fuses, FuseByteCount(device));
    PRINT("\r\nLock bits: %02X, %S\r\n", AvrIspProgrammerHvReadLockBits(device), AvrIspProgrammerHvIsLocked(device) ? PSTR("locked") : PSTR("not locked"));
    PrintDiagnosis(device, fuses);
}

/**
 * @returns 1 when the device is erased and not locked, otherwise 0.
 */
static uint8_t EraseTarget(const AvrIspProgrammerHvDevice_t *device) {
    uint8_t ok = AvrIspProgrammerHvErase(device) && !AvrIspProgrammerHvIsLocked(device);
    PRINT("Chip erase: %S\r\n", ok ? PSTR("OK") : PSTR("FAILED"));
    return ok;
}

static uint8_t WriteFuses(const AvrIspProgrammerHvDevice_t *device, const uint8_t fuses[3]) {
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

/**
 * Erases a locked device, and writes the default fuse bits.
 */
static LedState_t Rescue(void) {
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

/**
 * Changes only the fuse bits that switch ISP off. The program in the device stays.
 */
static LedState_t Repair(void) {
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
            const AvrIspProgrammerHvDevice_t *device = AvrIspProgrammerHvGetDevice(i);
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
        if (strcasecmp(argv[1], AvrIspProgrammerHvGetDevice(i)->name) == 0) {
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

static Memory_t memory;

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

static uint32_t MemorySize(void) {
    return memory.isEeprom ? memory.device->eepromSize : memory.device->flashKilobytes * 1024UL;
}

static uint8_t ReadMemory(uint32_t address) {
    return memory.isEeprom ? AvrIspProgrammerHvReadEeprom(memory.device, address) : AvrIspProgrammerHvReadFlash(memory.device, address);
}

static void WritePage(void) {
    if (memory.isPageChanged && !AvrIspProgrammerHvWriteFlashPage(memory.device, memory.pageAddress, memory.page)) {
        memory.isFailed = 1;
    }
    memory.isPageChanged = 0;
}

/**
 * Writes a byte. Call WritePage() after the last byte.
 */
static void WriteMemory(uint32_t address, uint8_t value) {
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

static cli::SerialCli commandLine([](const char *data, size_t length) { fwrite(data, 1, length, stdout); }, "Yaafr");

int main(void) {
    // START is the reset button. PORF shows that the power came on (8271G, page 54, 11.9.1 "MCUSR - MCU Status Register").
    uint8_t isStartPushed = (MCUSR & (_BV(PORF) | _BV(EXTRF))) == _BV(EXTRF);
    MCUSR = 0;

    clock_prescale_set(clock_div_1);

    AvrIspProgrammerHvExit();
    PORTC |= _BV(PIN_ERASE);

    // R27 pulls RXD low when there is no terminal. Read the pin before the serial port uses it.
    _delay_ms(10);
    uint8_t hasTerminal = bit_is_set(PIND, PIN_RXD);

    InitializeSerial();
    PRINT("\r\nYaafr, Yet Another AVR Fusebit Rescuer\r\n");

    if (isStartPushed || !hasTerminal) {
        Run<CommandRescue>(0, nullptr);
    }
    if (hasTerminal) {
        commandLine.registerCommand({"rescue", Run<CommandRescue>, "Unlock and write default fuse bits"});
        commandLine.registerCommand({"repair", Run<CommandRepair>, "Only switch ISP on again"});
        commandLine.registerCommand({"detect", Run<CommandDetect>, "Show the device and its bits"});
        commandLine.registerCommand({"fuses", Run<CommandFuses>, "Show or write: default | low high ext"});
        commandLine.registerCommand({"lock", Run<CommandLock>, "Write the lock bits"});
        commandLine.registerCommand({"erase", Run<CommandErase>, "Chip erase"});
        commandLine.registerCommand({"read", Run<CommandRead>, "Show 16 bytes: flash|eeprom address"});
        commandLine.registerCommand({"write", Run<CommandWrite>, "flash|eeprom address byte..."});
        commandLine.registerCommand({"hex", Run<CommandHex>, "Write Intel HEX: flash|eeprom"});
        commandLine.registerCommand({"device", Run<CommandDevice>, "List, or choose: auto | name"});
        PRINT("Type 'help' for the commands\r\n");
    }

    // Timer 1 gives the flash period of the LEDs.
    OCR1A = F_CPU / 1024 * FLASH_PERIOD_MS / 1000 - 1;
    TCCR1B = _BV(WGM12) | _BV(CS12) | _BV(CS10);
    uint8_t flashOn = 0;

    while (1) {
        if (bit_is_set(TIFR1, OCF1A)) {
            TIFR1 = _BV(OCF1A);
            flashOn = !flashOn;
            ShowLeds(flashOn);
        }
        int c = ReceiveChar();
        if (hasTerminal && c >= 0) {
            commandLine.feed(c);
        }
    }
}
