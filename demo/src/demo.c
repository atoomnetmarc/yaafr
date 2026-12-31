/**
 * @file demo.c
 * @brief Yaafr for the browser: the firmware in simavr, with the board and the chips of ../../Simulator.
 *
 * The page writes the firmware to demo_flash() after demo_init(). It adds the chips, and puts one of them in
 * a socket. Then it calls demo_run() for each part of the simulated time.
 *
 * @copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 */

#include "../../Simulator/board.h"

#include <emscripten.h>
#include <simavr/avr_ioport.h>
#include <simavr/avr_uart.h>
#include <string.h>

#define FREQUENCY 8000000
#define CHIPS     11
#define OUTPUT    4096 /* Bytes from the UART that wait for the page */

/* The reset flags in MCUSR (8271G, page 54, 11.9.1 "MCUSR - MCU Status Register"). */
#define MCUSR_ADDRESS 0x54
#define PORF          0x01
#define EXTRF         0x02

#define PINC_ADDRESS 0x26 /* PC0 reads RDY/SCI */

/* The oscilloscope: each column has for each channel a bit for low and a bit for high. */
#define SCOPE_COLUMNS      1000
#define SCOPE_COLUMN_US    1000
#define SCOPE_SILENCE_US   200000 /* A new picture starts when the target was off for this time */
enum { CHANNEL_POWER, CHANNEL_HIGH_VOLTAGE, CHANNEL_RDY_SCI, CHANNEL_XA1_SDI }; /* Pins 10, 11, 7 and 2 of J2 */

static avr_t *avr;
static avr_cycle_count_t run_until;
static Chip_t chips[CHIPS];
static int chip_count;
static Chip_t *inserted;

static uint8_t output[OUTPUT];
static unsigned output_start, output_end;

static avr_cycle_count_t led_since;
static uint32_t led_cycles[2]; /* Red, green */

static uint8_t scope[SCOPE_COLUMNS];
static double scope_start = -1;
static double power_off_time = -1e9;
static int scope_length;
static int was_on; /* The target had power at the last instruction */

static void output_hook(struct avr_irq_t *irq, uint32_t value, void *param)
{
    output[output_end++ % OUTPUT] = value;
}

EMSCRIPTEN_KEEPALIVE int demo_init(void)
{
    uint32_t flags = 0;

    avr = avr_make_mcu_by_name("atmega328p");
    if (!avr) {
        return -1;
    }
    avr_init(avr);
    avr->frequency = FREQUENCY;
    avr->codeend = avr->flashend;
    avr_ioctl(avr, AVR_IOCTL_UART_GET_FLAGS('0'), &flags);
    flags &= ~AVR_UART_FLAG_STDIO;
    avr_ioctl(avr, AVR_IOCTL_UART_SET_FLAGS('0'), &flags);
    avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUTPUT), output_hook, NULL);
    InitializeBoard(avr, NULL, 1);
    return 0;
}

EMSCRIPTEN_KEEPALIVE uint8_t *demo_flash(void) { return avr->flash; }

/* Starts the firmware: after a push on START, or after the power comes on. */
EMSCRIPTEN_KEEPALIVE void demo_reset(int is_start)
{
    avr_reset(avr); /* This sets the clock to 0 */
    led_since = avr->cycle;
    scope_start = -1;
    was_on = 0;
    power_off_time = -SCOPE_SILENCE_US - 1;
    InsertChip(inserted);
    avr->data[MCUSR_ADDRESS] = is_start ? EXTRF : PORF;
    UpdateBoard();
}

/* Adds an erased chip. Returns its number, or -1. */
EMSCRIPTEN_KEEPALIVE int demo_add_chip(const char *name)
{
    const Device_t *device = FindDevice(name);

    if (!device || chip_count == CHIPS) {
        return -1;
    }
    InitializeChip(&chips[chip_count], device);
    return chip_count++;
}

EMSCRIPTEN_KEEPALIVE uint8_t *demo_chip_flash(int chip) { return chips[chip].flash; }
EMSCRIPTEN_KEEPALIVE uint8_t *demo_chip_eeprom(int chip) { return chips[chip].eeprom; }
EMSCRIPTEN_KEEPALIVE uint8_t *demo_chip_fuses(int chip) { return chips[chip].fuses; }
EMSCRIPTEN_KEEPALIVE int demo_chip_lock_bits(int chip) { return chips[chip].lockByte; }

EMSCRIPTEN_KEEPALIVE void demo_damage_chip(int chip, int lock_byte, int is_signature_broken, int are_fuses_broken)
{
    chips[chip].lockByte = lock_byte;
    chips[chip].isSignatureBroken = is_signature_broken;
    chips[chip].areFusesBroken = are_fuses_broken;
}

/* Puts a chip in the socket. -1 takes it out. */
EMSCRIPTEN_KEEPALIVE void demo_insert(int chip)
{
    inserted = chip < 0 ? NULL : &chips[chip];
    InsertChip(inserted);
}

EMSCRIPTEN_KEEPALIVE void demo_control(int is_sw5_hvsp, int is_erase_allowed, int has_terminal)
{
    controls = (Controls_t){.sw5Hvsp = is_sw5_hvsp, .isEraseAllowed = is_erase_allowed, .hasTerminal = has_terminal};
}

static void count_leds(const Signals_t *signals)
{
    uint32_t cycles = (uint32_t)(avr->cycle - led_since);

    led_since = avr->cycle;
    led_cycles[0] += signals->xa0Sii == 1 ? cycles : 0;
    led_cycles[1] += signals->xa1Sdi == 1 ? cycles : 0;
}

static void draw_scope(const Signals_t *signals)
{
    double now = Microseconds();

    if (signals->power && !was_on && now - power_off_time > SCOPE_SILENCE_US) {
        scope_start = now;
        scope_length = 0;
        memset(scope, 0, sizeof(scope));
    }
    if (!signals->power && was_on) {
        power_off_time = now;
    }
    was_on = signals->power;

    int column = scope_start < 0 ? SCOPE_COLUMNS : (int)((now - scope_start) / SCOPE_COLUMN_US);

    if (column >= SCOPE_COLUMNS) {
        return;
    }
    int levels = (signals->power == 1) << CHANNEL_POWER
        | (signals->highVoltage == 1) << CHANNEL_HIGH_VOLTAGE
        | (signals->rdySci == FLOATING ? avr->data[PINC_ADDRESS] & 1 : signals->rdySci) << CHANNEL_RDY_SCI
        | (signals->xa1Sdi == 1) << CHANNEL_XA1_SDI;

    scope[column] |= levels << 4 | (~levels & 0x0F);
    scope_length = column + 1;
}

/* Runs the firmware for a number of cycles. Returns 0 when it stops. */
EMSCRIPTEN_KEEPALIVE int demo_run(uint32_t cycles)
{
    run_until = avr->cycle + cycles;
    while (avr->cycle < run_until) {
        int state = avr_run(avr);

        if (state == cpu_Done || state == cpu_Crashed) {
            return 0;
        }
        count_leds(GetSignals());
        UpdateBoard();
        draw_scope(GetSignals());
    }
    return 1;
}

EMSCRIPTEN_KEEPALIVE void demo_send(uint8_t byte)
{
    avr_raise_irq(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT), byte);
}

/* Returns the next byte from the UART, or -1. */
EMSCRIPTEN_KEEPALIVE int demo_receive(void)
{
    return output_start == output_end ? -1 : output[output_start++ % OUTPUT];
}

/* Returns the cycles that an LED was on since the last call: 0 is red, 1 is green. */
EMSCRIPTEN_KEEPALIVE uint32_t demo_led_cycles(int led)
{
    uint32_t cycles = led_cycles[led];

    led_cycles[led] = 0;
    return cycles;
}

EMSCRIPTEN_KEEPALIVE uint8_t *demo_scope(void) { return scope; }
EMSCRIPTEN_KEEPALIVE int demo_scope_length(void) { return scope_length; }
