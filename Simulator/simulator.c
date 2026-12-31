/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * Runs a firmware for this board in simavr, connected to a simulated target device.
 *
 * The serial output of the firmware goes to stdout. The log file shows what the target sees.
 *
 */

#define _GNU_SOURCE

#include "board.h"

#include <fcntl.h>
#include <simavr/avr_ioport.h>
#include <simavr/avr_uart.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <termios.h>
#include <time.h>
#include <unistd.h>

#define FLASH_SIZE  32768
#define RUN_SECONDS 4

// Serial input: start a line after this silence of the firmware, and leave this time between two characters.
#define LINE_SILENCE_MS 1000
#define CHARACTER_MS    3

// A paste runs at 38400 baud, a little slower because simavr loses characters at exactly that speed. After XOFF, the sender still sends the characters in its buffers.
#define PASTE_CHARACTER_US 280
#define PASTE_OVERSHOOT    190
#define XON                0x11
#define XOFF               0x13

static avr_t *avr;
static const char *input; // The rest of the serial input. NULL: no terminal.

static int port = -1; // The serial port for a shell command, or -1.
static pid_t shell;
static int isShellFinished;

static double lastOutput; // The time of the last serial output.
static double lastInput;
static int isPasting;
static int pasteLimit = -1; // The number of characters that the sender still sends, or -1 without XOFF.
static double ledChange[2]; // The time of the last change of the red and the green LED.

static void SerialOutput(struct avr_irq_t *irq, uint32_t value, void *parameter) {
    (void)irq;
    (void)parameter;
    if (port >= 0) {
        uint8_t c = value;
        if (write(port, &c, 1) != 1) {
            perror("Serial port");
            exit(1);
        }
        return;
    }
    if (input != NULL && (value == XON || value == XOFF)) {
        pasteLimit = value == XOFF ? PASTE_OVERSHOOT : -1;
        return;
    }
    putchar(value);
    lastOutput = Microseconds();
}

/**
 * Sends the next character of the input. The character '|' is the Enter key. Each line starts after a silence of the firmware.
 *
 * A line that starts with ':' is a paste, until the next '|'. In a paste, the character '~' ends a line, and only XOFF stops the sender.
 */
static void SerialInput(void) {
    static int lineStart = 1;
    if (isPasting) {
        if (pasteLimit == 0 || Microseconds() - lastInput < PASTE_CHARACTER_US) {
            return;
        }
        pasteLimit -= pasteLimit > 0;
    }
    double silence = Microseconds() - (lastOutput > lastInput ? lastOutput : lastInput);

    if (input == NULL || *input == '\0' || (!isPasting && silence < (lineStart ? LINE_SILENCE_MS : CHARACTER_MS) * 1000.0)) {
        return;
    }
    isPasting = *input != '|' && (isPasting || *input == ':');
    lineStart = *input == '|';
    avr_raise_irq(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT), lineStart || *input == '~' ? '\r' : *input);
    input++;
    lastInput = Microseconds();
}

/**
 * Runs a shell command that uses the serial port $PORT.
 */
static void StartShell(const char *command) {
    port = posix_openpt(O_RDWR | O_NOCTTY | O_NONBLOCK);
    if (port < 0 || grantpt(port) != 0 || unlockpt(port) != 0) {
        perror("Serial port");
        exit(1);
    }
    // The port stays open here, because the simulator cannot use it when all programs close it.
    int device = open(ptsname(port), O_RDWR | O_NOCTTY);
    struct termios settings;
    if (device < 0 || tcgetattr(device, &settings) != 0) {
        perror("Serial port");
        exit(1);
    }
    cfmakeraw(&settings);
    tcsetattr(device, TCSANOW, &settings);
    setenv("PORT", ptsname(port), 1);

    shell = fork();
    if (shell == 0) {
        dup2(STDOUT_FILENO, STDERR_FILENO);
        execl("/bin/sh", "sh", "-c", command, (char *)NULL);
        _exit(127);
    }
}

/**
 * Sends the next character of the shell command to the firmware, at almost 38400 baud. The simulation does not run faster than a real board, because the shell command has timeouts.
 */
static void ShellInput(void) {
    static struct timespec start;
    struct timespec now;
    uint8_t c;
    if (Microseconds() - lastInput < PASTE_CHARACTER_US) {
        return;
    }
    lastInput = Microseconds();
    clock_gettime(CLOCK_MONOTONIC, &now);
    if (start.tv_sec == 0) {
        start = now;
    }
    double ahead = lastInput - ((now.tv_sec - start.tv_sec) * 1e6 + (now.tv_nsec - start.tv_nsec) / 1e3);
    if (ahead > 5000) {
        usleep(ahead);
    }
    isShellFinished = waitpid(shell, NULL, WNOHANG) != 0;
    if (read(port, &c, 1) == 1) {
        avr_raise_irq(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT), c);
    }
}

/**
 * Remembers the changes of the red LED on XA0 and the green LED on XA1.
 */
static void UpdateLeds(const Signals_t *before, const Signals_t *now) {
    if (now->xa0Sii != before->xa0Sii) {
        ledChange[0] = Microseconds();
    }
    if (now->xa1Sdi != before->xa1Sdi) {
        ledChange[1] = Microseconds();
    }
}

static const char *LedState(int level, double change) {
    if (Microseconds() - change < 1e6) {
        return "flashes";
    }
    return level == 1 ? "on" : "off";
}

/**
 * Without a terminal, the simulation takes a fixed time. With a terminal, it stops after the last line, or after the shell command.
 */
static int IsFinished(void) {
    if (port >= 0) {
        return isShellFinished;
    }
    if (input == NULL) {
        return Microseconds() > RUN_SECONDS * 1e6;
    }
    return *input == '\0' && Microseconds() - (lastOutput > lastInput ? lastOutput : lastInput) > 1.5 * LINE_SILENCE_MS * 1000;
}

static void LoadFirmware(const char *fileName) {
    static uint8_t code[FLASH_SIZE];
    FILE *file = fopen(fileName, "rb");
    if (file == NULL) {
        perror(fileName);
        exit(1);
    }
    size_t size = fread(code, 1, sizeof(code), file);
    fclose(file);
    avr_loadcode(avr, code, size, 0);
    avr->codeend = size;
}

int main(int argc, char *argv[]) {
    if (argc < 5) {
        fprintf(stderr, "Usage: %s firmware.bin clock-in-hz log-file device|none [option]...\n", argv[0]);
        return 1;
    }

    static Chip_t chip;
    const Device_t *device = NULL;
    if (strcmp(argv[4], "none") != 0) {
        device = FindDevice(argv[4]);
        if (device == NULL) {
            fprintf(stderr, "Unknown device: %s\n", argv[4]);
            return 1;
        }
        InitializeChip(&chip, device);
        InsertChip(&chip);
    }
    controls.isEraseAllowed = 1;
    controls.sw5Hvsp = device != NULL && IsSerialDevice(device);
    int startPushed = 0;
    int strict = 0;
    for (int i = 5; i < argc; i++) {
        if (strcmp(argv[i], "locked") == 0) {
            chip.lockByte = device == NULL ? 0xFF : ~device->lockMask;
        } else if (strcmp(argv[i], "strict") == 0) {
            strict = 1;
        } else if (strcmp(argv[i], "reset-disabled") == 0) {
            chip.isResetDisabled = 1;
        } else if (strcmp(argv[i], "broken-signature") == 0) {
            chip.isSignatureBroken = 1;
        } else if (strcmp(argv[i], "broken-fuses") == 0) {
            chip.areFusesBroken = 1;
        } else if (strncmp(argv[i], "input=", 6) == 0) {
            input = argv[i] + 6;
            controls.hasTerminal = 1;
        } else if (strncmp(argv[i], "shell=", 6) == 0) {
            StartShell(argv[i] + 6);
            controls.hasTerminal = 1;
        } else if (strcmp(argv[i], "preserve") == 0) {
            controls.isEraseAllowed = 0;
        } else if (strcmp(argv[i], "start") == 0) {
            startPushed = 1;
        } else if (strcmp(argv[i], "hvpp") == 0) {
            controls.sw5Hvsp = 0;
        } else if (strcmp(argv[i], "hvsp") == 0) {
            controls.sw5Hvsp = 1;
        } else {
            fprintf(stderr, "Unknown option: %s\n", argv[i]);
            return 1;
        }
    }

    FILE *logFile = fopen(argv[3], "w");
    if (logFile == NULL) {
        perror(argv[3]);
        return 1;
    }

    avr = avr_make_mcu_by_name("atmega328p");
    avr_init(avr);
    avr->frequency = atol(argv[2]);
    avr->log = LOG_ERROR;
    LoadFirmware(argv[1]);
    // MCUSR: PORF is bit 0 and EXTRF is bit 1 (8271G, page 54, 11.9.1 "MCUSR - MCU Status Register").
    avr->data[0x54] = startPushed ? 0x02 : 0x01;

    uint32_t flags = 0;
    avr_ioctl(avr, AVR_IOCTL_UART_GET_FLAGS('0'), &flags);
    flags &= ~AVR_UART_FLAG_STDIO;
    avr_ioctl(avr, AVR_IOCTL_UART_SET_FLAGS('0'), &flags);
    avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUTPUT), SerialOutput, NULL);

    InitializeBoard(avr, logFile, strict);
    Signals_t before = *GetSignals();
    while (!IsFinished()) {
        int state = avr_run(avr);
        if (state == cpu_Done || state == cpu_Crashed) {
            break;
        }
        UpdateBoard();
        UpdateLeds(&before, GetSignals());
        if (port >= 0) {
            ShellInput();
        } else {
            SerialInput();
        }
        before = *GetSignals();
    }

    printf("\nLEDs: red %s, green %s. ", LedState(before.xa0Sii, ledChange[0]), LedState(before.xa1Sdi, ledChange[1]));
    if (device == NULL) {
        printf("No target\n");
    } else {
        printf("Target: %s, fuses", device->name);
        for (int i = 0; i < 3 && device->fuseMask[i]; i++) {
            printf(" %02X", (uint8_t)(chip.fuses[i] | ~device->fuseMask[i]));
        }
        printf(", lock bits %02X\n", chip.lockByte);
    }
    fclose(logFile);
    return 0;
}
