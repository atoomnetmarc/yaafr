/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The Yaafr board and the device in its socket, around an ATmega328P in simavr.
 *
 */

#pragma once

#include <simavr/sim_avr.h>
#include <stdint.h>
#include <stdio.h>

// The signals of the board. FLOATING: the firmware does not drive the signal.
enum { FLOATING = -1 };
typedef struct {
    int rdySci, bs1Sdo, xa0Sii, xa1Sdi, pagel, oe, xtal1, wr, bs2;
    int power, highVoltage;
    uint8_t data, dataDirection;
} Signals_t;

// The protocol of the device, and the connection of its pins to the board.
typedef enum { HVPP,
               HVPP_20_PINS, // XA1 of the device connects to BS2 of the board.
               HVSP,
               HVSP_14_PINS,  // The Prog_enable pin PA2 connects to ~WR of the board.
               HVSP_ATTINY15, // SCI connects to PAGEL of the board. The device needs 16 clock pulses for each bit.
} Wiring_t;

// What must happen between VCC and the 12 V. Only the option "strict" checks this.
typedef enum { ENTER_ANY,    // At least 100 ns.
               ENTER_FAST,   // 20 - 60 us.
               ENTER_30_US,  // At least 30 us.
               ENTER_CLOCKS, // At least 6 clock pulses for HVPP, or 4 for HVSP.
               ENTER_60_US,  // At least 60 us.
} Entry_t;

typedef struct {
    const char *name;
    Wiring_t wiring;
    uint8_t signature[3];
    uint8_t fuseMask[3];     // The fuse bits in the low, high and extended byte.
    uint8_t lockMask;        // Lock bits 1 and 2 in the byte that writes them.
    uint8_t timedPulses;     // 1: the programmer gives the programming time of a chip erase and of the fuse bits. There is no busy signal.
    uint8_t fusesInLockByte; // 1: the fuse bits and the lock bits are read as one byte, with the lock bits in bit 7 and 6.
    Entry_t entry;
    uint16_t flashKilobytes;
    uint8_t flashPageWords; // 1: no page buffer.
    uint8_t latchesBytes;   // 1: the page buffer latches the low byte and the high byte separately.
    uint16_t eepromSize;
    uint8_t eepromPageSize; // 1: no page buffer.
} Device_t;

// A device with its memories. An empty socket has no chip.
typedef struct {
    const Device_t *device;
    uint8_t fuses[3];
    uint8_t lockByte;
    int isResetDisabled;   // Programming mode needs VCC and 12 V at the same time.
    int isSignatureBroken; // The device answers FF FF FF as its signature.
    int areFusesBroken;    // The fuse bits do not change.
    uint8_t flash[0x40000];
    uint8_t eeprom[0x1000];
} Chip_t;

// The things that a user can change on the board.
typedef struct {
    int sw5Hvsp;
    int isEraseAllowed; // SW2.
    int hasTerminal;    // A terminal keeps RXD high.
} Controls_t;

extern Controls_t controls;

/**
 * Connects the board to the ATmega328P.
 *
 * @param log The file for the log of what the target sees, or NULL.
 * @param isStrict 1: refuse what the datasheet does not allow.
 */
void InitializeBoard(avr_t *mcu, FILE *log, int isStrict);

/**
 * Handles the changes since the last call. Call this after each instruction of the firmware.
 */
void UpdateBoard(void);

/**
 * @returns The signals after the last UpdateBoard().
 */
const Signals_t *GetSignals(void);

/**
 * Puts a chip in the socket, or takes it out when the chip is NULL.
 */
void InsertChip(Chip_t *newChip);

/**
 * Makes an erased chip that is not locked. All its fuse bits are 0.
 */
void InitializeChip(Chip_t *newChip, const Device_t *device);

/**
 * @returns The device, or NULL when the name is unknown.
 */
const Device_t *FindDevice(const char *name);

/**
 * @returns 1 when the device uses HVSP, otherwise 0.
 */
int IsSerialDevice(const Device_t *device);

/**
 * @returns The simulated time.
 */
double Microseconds(void);
