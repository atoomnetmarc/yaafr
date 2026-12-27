/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The pins of the Yaafr board for the high voltage protocols of AVR_ISP_Programmer.
 *
 * The connections come from the PCB file in the Kicad directory.
 *
 */

#ifndef AvrIspProgrammerImplementationSpecific_h
#define AvrIspProgrammerImplementationSpecific_h

#include <avr/io.h>
#include <util/delay.h>

// Port B: DATA0 - DATA7. Port C and D:
#define PIN_RDY_SCI PC0
#define PIN_BS1_SDO PC1
#define PIN_XA0_SII PC2
#define PIN_XA1_SDI PC3
#define PIN_PAGEL   PC5
#define PIN_OE      PD2
#define PIN_XTAL1   PD3
#define PIN_WR      PD4
#define PIN_VCC_OFF PD5
#define PIN_BS2     PD6
#define PIN_12V     PD7

#define AvrIspProgrammerDelayUs(us) _delay_us(us)

static inline void SetPin(volatile uint8_t *port, uint8_t pin, uint8_t level) {
    if (level) {
        *port |= _BV(pin);
    } else {
        *port &= ~_BV(pin);
    }
}

/**
 * All signals low.
 */
static inline void AvrIspProgrammerHvIoInit(void) {
    PORTB = 0x00;
    DDRB = 0xFF;
    PORTC &= ~(_BV(PIN_RDY_SCI) | _BV(PIN_BS1_SDO) | _BV(PIN_XA0_SII) | _BV(PIN_XA1_SDI) | _BV(PIN_PAGEL));
    DDRC |= _BV(PIN_RDY_SCI) | _BV(PIN_BS1_SDO) | _BV(PIN_XA0_SII) | _BV(PIN_XA1_SDI) | _BV(PIN_PAGEL);
    PORTD &= ~(_BV(PIN_OE) | _BV(PIN_XTAL1) | _BV(PIN_WR) | _BV(PIN_BS2));
    DDRD |= _BV(PIN_OE) | _BV(PIN_XTAL1) | _BV(PIN_WR) | _BV(PIN_BS2);
}

static inline void AvrIspProgrammerHvIoVcc(uint8_t on) {
    // Set the level before the direction, so that the target stays off at the start.
    SetPin(&PORTD, PIN_VCC_OFF, !on);
    DDRD |= _BV(PIN_VCC_OFF);
}

static inline void AvrIspProgrammerHvIoHighVoltage(uint8_t on) {
    SetPin(&PORTD, PIN_12V, on);
    DDRD |= _BV(PIN_12V);
}

static inline void AvrIspProgrammerHvppIoRdyRelease(void) {
    DDRC &= ~_BV(PIN_RDY_SCI);
    // The pull-up keeps the line quiet when there is no target, and when it is SCI of an HVSP device.
    PORTC |= _BV(PIN_RDY_SCI);
}

static inline uint8_t AvrIspProgrammerHvppIoRdy(void) {
    return PINC & _BV(PIN_RDY_SCI);
}

static inline void AvrIspProgrammerHvppIoXtal1(uint8_t level) {
    SetPin(&PORTD, PIN_XTAL1, level);
}

static inline void AvrIspProgrammerHvppIoOe(uint8_t level) {
    SetPin(&PORTD, PIN_OE, level);
}

static inline void AvrIspProgrammerHvppIoWr(uint8_t level) {
    SetPin(&PORTD, PIN_WR, level);
}

static inline void AvrIspProgrammerHvppIoBs1(uint8_t level) {
    SetPin(&PORTC, PIN_BS1_SDO, level);
}

static inline void AvrIspProgrammerHvppIoBs2(uint8_t level) {
    SetPin(&PORTD, PIN_BS2, level);
}

static inline void AvrIspProgrammerHvppIoPagel(uint8_t level) {
    SetPin(&PORTC, PIN_PAGEL, level);
}

static inline void AvrIspProgrammerHvppIoXa0(uint8_t level) {
    SetPin(&PORTC, PIN_XA0_SII, level);
}

static inline void AvrIspProgrammerHvppIoXa1(uint8_t level) {
    SetPin(&PORTC, PIN_XA1_SDI, level);
}

static inline void AvrIspProgrammerHvppIoDataWrite(uint8_t value) {
    PORTB = value;
    DDRB = 0xFF;
}

static inline void AvrIspProgrammerHvppIoDataRelease(void) {
    DDRB = 0x00;
    // The pull-ups make an empty socket read as 0xFF.
    PORTB = 0xFF;
}

static inline uint8_t AvrIspProgrammerHvppIoDataRead(void) {
    return PINB;
}

static inline void AvrIspProgrammerHvspIoSdoRelease(void) {
    DDRC &= ~_BV(PIN_BS1_SDO);
    // The pull-up makes an empty socket read as 0xFF.
    PORTC |= _BV(PIN_BS1_SDO);
}

static inline uint8_t AvrIspProgrammerHvspIoSdo(void) {
    return PINC & _BV(PIN_BS1_SDO);
}

static inline void AvrIspProgrammerHvspIoSci(uint8_t level) {
    SetPin(&PORTC, PIN_RDY_SCI, level);
}

/**
 * In the 8-pin socket, the clock pin PB3 of the ATtiny15 connects to PAGEL.
 */
static inline void AvrIspProgrammerHvspIoSci16(uint8_t level) {
    SetPin(&PORTC, PIN_PAGEL, level);
}

static inline void AvrIspProgrammerHvspIoSii(uint8_t level) {
    SetPin(&PORTC, PIN_XA0_SII, level);
}

static inline void AvrIspProgrammerHvspIoSdi(uint8_t level) {
    SetPin(&PORTC, PIN_XA1_SDI, level);
}

#endif
