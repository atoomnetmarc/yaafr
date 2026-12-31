/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 * The serial port, with software flow control.
 *
 */

#include "Serial.h"

#include <avr/interrupt.h>
#include <avr/io.h>
#include <util/atomic.h>
#include <util/delay.h>

#define BAUD 38400
#include <util/setbaud.h>

// Software flow control. A terminal can send more characters after XOFF, so there is much space above the limit.
#define XON                  0x11
#define XOFF                 0x13
#define RECEIVE_BUFFER_SIZE  512
#define RECEIVE_BUFFER_LIMIT 128

static uint8_t receiveBuffer[RECEIVE_BUFFER_SIZE];
static uint16_t receiveStart; // The position of the oldest character.
static volatile uint16_t receiveCount;
static volatile uint8_t isSenderStopped;
static volatile uint8_t isBinary; // Binary data has no flow control.

ISR(USART_RX_vect) {
    uint8_t c = UDR0;
    if (receiveCount < RECEIVE_BUFFER_SIZE) {
        receiveBuffer[(receiveStart + receiveCount) % RECEIVE_BUFFER_SIZE] = c;
        receiveCount++;
    }
    // When the transmitter is busy, the next character tries again.
    if (!isBinary && !isSenderStopped && receiveCount >= RECEIVE_BUFFER_LIMIT && bit_is_set(UCSR0A, UDRE0)) {
        UDR0 = XOFF;
        isSenderStopped = 1;
    }
}

void SendChar(char c) {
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

int ReceiveChar(void) {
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

int WaitForChar(uint16_t milliseconds) {
    for (uint32_t i = 0; i < milliseconds * 100UL; i++) {
        int c = ReceiveChar();
        if (c >= 0) {
            return c;
        }
        _delay_us(10);
    }
    return -1;
}

void InitializeSerial(void) {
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

void SetSerialBinary(uint8_t on) {
    isBinary = on;
}
