#!/bin/bash
#
# Runs the firmware of this repository and the Atmega Fusebit Doctor firmware against each simulated device, and checks the result.
# Usage: ./run.sh                                 Run all checks.
#        ./run.sh own|closed device [option]...  Run one device and show the serial output and the log.
#
# Copyright Marc Ketel
# SPDX-License-Identifier: Apache-2.0
set -e

cd "$(dirname "${BASH_SOURCE[0]}")"
mkdir -p build

COMMIT="83c9992871d44087ddf612ced54ebd6b3d0b6c06"
URL="https://raw.githubusercontent.com/SukkoPera/avr-fusebit-doctor/$COMMIT/firmware/Atmega328,328P/atmega_fusebit_doctor_2.11_m328p.bin"
SHA256="cd982948bcdd83ada19eecd48d72e11b45e5b5154a3fd3d0506f19195fa1bf19"

[ -f build/closed.bin ] || curl -sSfL -o build/closed.bin "$URL"
echo "$SHA256  build/closed.bin" | sha256sum --check --quiet

PLATFORMIO_BUILD_DIR="$PWD/build/pio" pio run --silent --project-dir ../Firmware
avr-objcopy -O binary build/pio/yaafr/firmware.elf build/own.bin

gcc -O2 -Wall -Wextra -Werror -o build/simulator simulator.c board.c -lsimavr -lelf

# Usage: simulate log-file own|closed device [option]...
simulate() {
    local log="$1" firmware="$2"
    shift 2
    if [ "$firmware" = own ]; then
        ./build/simulator build/own.bin 8000000 "$log" "$@" strict | tr -d '\r'
    else
        ./build/simulator build/closed.bin 1000000 "$log" "$@" | tr -d '\000\r'
    fi
}

if [ $# -gt 0 ]; then
    simulate build/log.txt "$@"
    cat build/log.txt
    exit
fi

results="$(mktemp -d)"
trap 'rm -r "$results"' EXIT
count=0

# Runs in the background. Usage: check "expected text in the output" own|closed device [option]...
check() {
    local expected="$1"
    shift
    count=$((count + 1))
    local file="$results/$count"
    while [ "$(jobs -rp | wc -l)" -ge "$(nproc)" ]; do
        wait -n
    done
    {
        if ! simulate "$file.log" "$@" > "$file.output"; then
            echo "[ERROR] $*: the simulator stopped"
        elif ! grep -qF -- "$expected" "$file.output"; then
            echo "[ERROR] $*: expected '$expected', but got '$(tail -n 1 "$file.output")'"
        elif grep -q "ERROR" "$file.log"; then
            echo "[ERROR] $*: $(grep -m 1 "ERROR" "$file.log")"
        else
            echo "[OK] $*: $expected"
        fi > "$file.result"
    } &
}

FIXED="LEDs: red off, green on. Target:"

# Usage: record type address byte...
record() {
    local type="$1" address="$2"
    shift 2
    local sum=$(($# + (address >> 8) + (address & 255) + type)) byte
    for byte in "$@"; do
        sum=$((sum + byte))
    done
    printf ':%02X%04X%02X' $# "$address" "$type"
    [ $# -eq 0 ] || printf '%02X' "$@"
    printf '%02X~' $((-sum & 255))
}

# An Intel HEX file of 600 bytes from address 0008. Each byte is 7 times its address.
END_OF_FILE="$(record 1 0)"
FLASH_FILE="$(for ((a = 8; a < 608; a += 16)); do
    record 0 $a $(for ((i = a; i < a + 16 && i < 608; i++)); do echo $((i * 7 & 255)); done)
done)$END_OF_FILE"
EEPROM_FILE="$(record 4 0 0 0x81)$(record 0 0x3C 1 2 3 4)$END_OF_FILE"

# Usage: memories device
memories() {
    check "00250: 30 37 3E 45 4C 53 5A 61 68 6F 76 7D 84 8B 92 99" own "$1" "input=hex flash|$FLASH_FILE|read flash 250|"
    check "00030: FF FF FF FF FF FF FF FF FF FF FF FF 01 02 03 04" own "$1" "input=hex eeprom|$EEPROM_FILE|read eeprom 30|"
}

# Usage: rescue_own device fuses
rescue_own() {
    check "$FIXED $1, fuses $2, lock bits FF" own "$1" locked
    check "$FIXED $1, fuses $2, lock bits FF" own "$1" locked reset-disabled
}

# Usage: rescue device fuses [fuses-of-the-closed-firmware]
rescue() {
    rescue_own "$1" "$2"
    check "$FIXED $1, fuses ${3:-$2}, lock bits FF" closed "$1" locked
}

rescue ATmega8535 "E1 D9"
rescue ATmega165P "62 99 FF"
rescue ATmega645P "62 99 FF"
rescue ATmega6450P "62 99 FF"
rescue ATmega169P "62 99 FF"
rescue ATmega649P "62 99 FF"
rescue ATmega6490P "62 99 FF"
rescue ATmega325 "62 99 FF"
rescue ATmega3250 "62 99 FF"
rescue ATmega645 "62 99 FF"
rescue ATmega6450 "62 99 FF"
rescue ATmega325P "62 99 FF"
rescue ATmega3250P "62 99 FF"
rescue ATmega329 "62 99 FF"
rescue ATmega3290 "62 99 FF"
rescue ATmega649 "62 99 FF"
rescue ATmega6490 "62 99 FF"
rescue ATmega329P "62 99 FF"
rescue ATmega3290P "62 99 FF"
rescue ATmega64 "E1 99 FD"
rescue ATmega128 "E1 99 FD"
rescue ATmega640 "62 99 FF"
rescue ATmega1280 "62 99 FF"
rescue ATmega1281 "62 99 FF"
rescue ATmega2560 "62 99 FF"
rescue ATmega2561 "62 99 FF"
rescue AT90CAN32 "62 99 FF"
rescue AT90CAN64 "62 99 FF"
rescue AT90CAN128 "62 99 FF"
rescue AT90PWM2 "62 DF F9"
rescue AT90PWM2B "62 DF F9"
rescue AT90PWM216 "62 DF F9"
rescue AT90PWM81 "62 D9 FD"
rescue ATmega16M1 "62 D9 FF"
rescue ATmega32M1 "62 D9 FF"
rescue ATmega64M1 "62 D9 FF"
rescue ATmega32C1 "62 D9 FF"
rescue ATmega64C1 "62 D9 FF"
rescue AT90USB1286 "5E 99 F3"
rescue AT90USB646 "5E 9B F3"
rescue ATmega32U6 "5E 99 F3"
rescue AT90USB162 "5E D9 F4"
rescue ATmega8U2 "5E D9 F4"
rescue ATmega16U2 "5E D9 F4"
rescue ATmega32U2 "5E D9 F4"
rescue ATtiny43U "62 DF FF"
rescue ATtiny87 "62 DF FF"
rescue ATtiny167 "62 DF FF"
rescue ATmega163 "D2 FF"
# 1457G, pages 187 and 188, "Fuse Bits": CKSEL3..0 is 0010 and BOOTSZ1..0 is 11. The closed firmware writes other values.
rescue ATmega323 "F2 9F" "F1 99"
rescue ATmega164A "62 99 FF"
rescue ATmega164PA "62 99 FF"
rescue ATmega16 "E1 99"
rescue ATmega32 "E1 99"
rescue ATmega324A "62 99 FF"
rescue ATmega324P "62 99 FF"
rescue ATmega324PA "62 99 FF"
rescue ATmega644A "62 99 FF"
rescue ATmega644PA "62 99 FF"
rescue ATmega1284 "62 99 FF"
rescue ATmega1284P "62 99 FF"
rescue AT90S4434 "DF"
rescue AT90S8535 "DF"
rescue AT90S4414 "DF"
rescue AT90S8515 "DF"
rescue ATmega8515 "E1 D9"
rescue ATmega161 "DA"
rescue ATmega162 "62 99 FF"
rescue AT90S2333 "DA"
rescue AT90S4433 "DA"
rescue ATmega8 "E1 D9"
rescue ATmega48 "62 DF FF"
rescue ATmega48P "62 DF FF"
rescue ATmega88 "62 DF F9"
rescue ATmega88P "62 DF F9"
rescue ATmega168 "62 DF F9"
rescue ATmega168P "62 DF F9"
rescue ATmega328 "62 D9 FF"
rescue ATmega328P "62 D9 FF"
rescue ATtiny48 "6E DF FF"
rescue ATtiny88 "6E DF FF"
rescue AT90S1200 "DF"
rescue AT90S2313 "DF"
rescue ATtiny2313 "64 DF FF"
rescue ATtiny4313 "64 DF FF"
rescue ATtiny26 "E1 F7"
rescue ATtiny261A "62 DF FF"
rescue ATtiny461 "62 DF FF"
rescue ATtiny861A "62 DF FF"
rescue ATtiny24 "62 DF FF"
rescue ATtiny44 "62 DF FF"
rescue ATtiny84 "62 DF FF"
rescue AT90S2323 "DE"
rescue AT90S2343 "DE"
# The closed firmware unlocks this device, but does not report success.
rescue_own ATtiny22 "DE"
rescue ATtiny12 "52"
rescue ATtiny15 "5C"
rescue ATtiny13 "6A FF"
rescue ATtiny25 "62 DF FF"
rescue ATtiny45 "62 DF FF"
rescue ATtiny85 "62 DF FF"

# The closed firmware does not know these devices, cannot erase them, or writes other fuse bits.
rescue_own ATmega165A "62 99 FF"
rescue_own ATmega169A "62 99 FF"
rescue_own AT90PWM161 "62 D9 FD"
rescue_own AT90USB82 "5E D9 F4"
rescue_own ATmega16U4 "52 99 FB"
rescue_own ATmega32U4 "52 99 FB"
rescue_own ATmega48PB "62 DF FF"
rescue_own ATmega88PB "62 DF F9"
rescue_own ATmega168PB "62 DF F9"
rescue_own ATmega328PB "62 D9 F7"
rescue_own ATmega324PB "62 99 F7"
rescue_own ATtiny828 "6E DF FF"
rescue_own ATtiny1634 "62 DF FF"
rescue_own ATtiny441 "62 DF FF"
rescue_own ATtiny841 "62 DF FF"
rescue_own ATmega103 "DF"

# The devices in the list of the firmware.
for device in $(sed -nE 's/^    \{"(\w+)", HV.*/\1/p' board.c); do
    memories "$device"
done

# The failures and their LEDs.
for firmware in own closed; do
    check "red off, green flashes. Target: ATmega48, fuses 00 00 FE, lock bits FC" $firmware ATmega48 locked preserve
    check "red flashes, green off. Target: ATmega48, fuses 00 00 FE, lock bits FF" $firmware ATmega48 broken-fuses
    check "red on, green off. Target: ATtiny85, fuses 00 00 FE, lock bits FF" $firmware ATtiny85 broken-signature
done
check "red on, green off. No target" own none
# With SW5 in the wrong position, the closed firmware waits without end.
check "red off, green off. Target: ATtiny85, fuses 00 00 FE, lock bits FF" closed ATtiny85 hvpp
check "$FIXED ATtiny85, fuses 62 DF FF, lock bits FF" own ATtiny85 hvpp

# The commands of the firmware of this repository.
check "red off, green off. Target: ATmega48, fuses 00 00 FE, lock bits FC" own ATmega48 locked "input=help|detect|fuses|device|"
check "$FIXED ATmega48, fuses 62 DF FF, lock bits FF" own ATmega48 locked "input=rescue|"
check "Nothing to rescue" own ATmega48 locked "input=rescue|rescue|"
check "Rescued devices: 1" own AT90S1200 "input=rescue|rescue|"
check "Nothing to rescue" own AT90S1200 "input=rescue|rescue|"
check "$FIXED ATmega48, fuses 62 DF FF, lock bits FF" own ATmega48 locked start
check "$FIXED ATmega48, fuses 62 DF FF, lock bits FF" own ATmega48 locked start "input="
check "fuses E2 DF FF, lock bits FF" own ATmega48 locked start "input=fuses e2 df ff|"
check "red off, green off. Target: ATmega48, fuses 00 00 FE, lock bits FC" own ATmega48 locked "input="
# A repair changes only the fuse bits that switch ISP off. At the start, all fuse bits are 0.
check "$FIXED ATmega48, fuses 00 C0 FE, lock bits FF" own ATmega48 "input=repair|"
check "$FIXED ATtiny13, fuses 00 E9, lock bits FF" own ATtiny13 "input=repair|"
check "$FIXED ATtiny2313, fuses 00 81 FE, lock bits FF" own ATtiny2313 "input=repair|"
check "$FIXED ATtiny26, fuses 00 F0, lock bits FF" own ATtiny26 "input=repair|"
check "$FIXED ATtiny12, fuses 10, lock bits FF" own ATtiny12 "input=repair|"
check "$FIXED ATmega8, fuses 00 80, lock bits FF" own ATmega8 "input=repair|"
check "$FIXED AT90S8515, fuses DE, lock bits FF" own AT90S8515 "input=fuses fe|repair|"
check "green flashes. Target: ATmega48, fuses 00 00 FE, lock bits FC" own ATmega48 locked "input=repair|"
check "Nothing to repair" own ATmega48 "input=fuses e2 d7 ff|repair|"
check "does not change the clock" own ATmega48 "input=repair|"
check "The RESET pin is off" own ATmega48 "input=detect|"
check "debugWIRE uses the RESET pin" own ATmega48 "input=detect|"
check "ISP is off (SPIEN)" own ATmega48 "input=fuses 62 ff ff|"
check "The device is locked. Only" own ATmega48 locked "input=detect|"
check "ISP needs a clock signal on XTAL1" own ATmega48 "input=detect|"
check "The clock is very slow" own ATmega48 "input=fuses 63 df ff|"
check "ISP needs a 32 kHz crystal" own ATmega48 "input=fuses 64 df ff|"
check "ISP needs a crystal or" own ATmega48 "input=fuses 6f df ff|"
check "ISP needs a resistor" own ATmega8 "input=fuses e5 d9|"
check "The clock setting does not exist" own ATmega48 "input=fuses 61 df ff|"
check "The fuse bits allow ISP" own ATmega48 "input=fuses default|"
check "fuses E2 D7 FF, lock bits FC" own ATmega48 locked "input=erase|fuses e2 d7 ff|lock FC|fuses default|"
check "fuses 62 DF FF, lock bits FF" own ATmega48 "input=fuses default|"
check "fuses 00 00 FE, lock bits FC" own ATmega48 locked preserve "input=erase|fuses default|"
check "$FIXED ATtiny15, fuses 5C, lock bits FF" own ATtiny15 broken-signature locked "input=device attiny15|rescue|"
check "red on, green off. Target: ATtiny15, fuses 0C, lock bits FF" own ATtiny15 broken-signature "input=device ATtiny15|device auto|rescue|"
check "Usage: fuses" own ATmega48 "input=fuses 62 zz|"
check "This device has 3 fuse bytes" own ATmega48 "input=fuses 62|"
check "Usage: lock byte" own ATmega48 "input=lock 100|"

# The memories. The other bytes of a page keep their value.
check "00000: FF AA FF FF FF BB CC FF" own ATmega48 "input=write flash 1 aa|write flash 5 bb cc|read flash 0|"
check "00000: AA 55 FF" own AT90S1200 "input=write flash 0 aa 55|read flash 0|"
check "0003C: 01 02 03 04" own AT90S1200 "input=write eeprom 3c 1 2 3 4|read eeprom 3c|"
check "00000: FF FF" own ATmega48 "input=write flash 0 12|write eeprom 0 12|erase|read flash 0|"
check "Write: FAILED. Is the memory erased?" own ATmega48 "input=write flash 0 12|write flash 0 34|"
check "Write: FAILED. Is the memory erased?" own ATmega48 "input=write eeprom 0 12|write eeprom 0 34|"
check "The memory has 1000 bytes" own ATmega48 "input=write flash ffd 1 2 3 4|"
check "The memory has 100 bytes" own ATmega48 "input=write eeprom 100 1|"
check "The device is locked. Erase it first." own ATmega48 locked "input=write flash 0 1|"
check "Choose flash or eeprom" own ATmega48 "input=read ram 0|"
check "Usage: read" own ATmega48 "input=read flash|"
check "Usage: write" own ATmega48 "input=write flash 0 1 2 3 4 5 6 7 8 9|"
check "Usage: hex" own ATmega48 "input=hex|"
check "10010: 11 22 FF" own ATmega1284P "input=hex flash|$(record 4 0 0 1)$(record 0 0x10 0x11 0x22)$END_OF_FILE|read flash 10010|"
check "10010: 11 22 FF" own ATmega1284P "input=hex flash|$(record 2 0 0x10 0)$(record 0 0x10 0x11 0x22)$END_OF_FILE|read flash 10010|"
check "1FC00: 11 22 FF" own ATmega1284P "input=hex flash|$(record 4 0 0 1)$(record 0 0xFC00 0x11 0x22)$END_OF_FILE|read flash 1FC00|"
check "3FC00: 11 22 FF" own ATmega2560 "input=hex flash|$(record 4 0 0 3)$(record 0 0xFC00 0x11 0x22)$END_OF_FILE|read flash 3FC00|"
check "1FC00: FF FF FF" own ATmega2560 "input=hex flash|$(record 4 0 0 3)$(record 0 0xFC00 0x11 0x22)$END_OF_FILE|read flash 1FC00|"
check "08000: 11 22 FF" own ATmega1284P "input=hex flash|$(record 0 0x8000 0x11 0x22)$END_OF_FILE|read flash 8000|"
check "Write: FAILED. The file has a wrong record, or does not fit." own ATmega48 "input=hex flash|:0100000001FF~$END_OF_FILE|"
check "Write: FAILED. The file has a wrong record, or does not fit." own ATmega48 "input=hex flash|$(record 0 0x1000 1)$END_OF_FILE|"
check "Write: FAILED. Is the memory erased?" own ATmega48 "input=write flash 0 0|hex flash|$(record 0 0 1)$END_OF_FILE|"
check "Stopped. The memory is not complete." own ATmega48 "input=hex flash|$(record 0 0 1)|"$'\x03|'

# avrdude and the STK500 protocol. avrdude reads back and compares what it writes.
echo "$FLASH_FILE" | tr '~' '\n' > "$results/flash.hex"
printf '\1\2\3\4' > "$results/eeprom.bin"
echo "$(record 0 0 0x33 0x44)$(record 4 0 0 1)$(record 0 0xFC00 0x11 0x22)$END_OF_FILE" | tr '~' '\n' > "$results/large.hex"

# avrdude 8.3 and older cannot write a flash page of 256 bytes with the STK500 protocol. AVRDUDE selects another avrdude.
AVRDUDE="${AVRDUDE:-avrdude}"
version="$("$AVRDUDE" -v 2>&1 | sed -nE 's/^Avrdude version ([^ ]+).*/\1/p')"
can_write_large_pages=0
[ "$(printf '8.3\n%s\n' "$version" | sort -V | tail -n 1)" = 8.3 ] || can_write_large_pages=1

# Usage: avrdude_own "expected text in the output" device programmer "avrdude arguments" [option]...
avrdude_own() {
    local expected="$1" device="$2" command="$AVRDUDE -c $3 -p $2 -b 38400 -P \$PORT"
    local arguments="$4"
    shift 4
    check "$expected" own "$device" "$@" "shell=$command $arguments && echo avrdude is ready"
}

# avrdude does not know the ATmega323 and the ATmega32U6.
while read -r device wiring page_words; do
    case "$device" in ATmega323 | ATmega32U6) continue ;; esac
    programmer=stk500pp
    [[ "$wiring" != HVSP* ]] || programmer=stk500hvsp
    flash="-U flash:w:$results/flash.hex:i"
    [ "$page_words" -lt 128 ] || [ $can_write_large_pages = 1 ] || flash=""
    avrdude_own "avrdude is ready" "$device" $programmer "-e $flash -U eeprom:w:$results/eeprom.bin:r" locked
done < <(sed -nE 's/^    \{"(\w+)", (HV\w+).*ENTER_\w+, [0-9]+, ([0-9]+),.*/\1 \2 \3/p' board.c)

avrdude_own "fuses E2 D7 FF, lock bits FC" ATmega48 stk500pp "-U lfuse:w:0xE2:m -U hfuse:w:0xD7:m -U efuse:w:0xFF:m -U lock:w:0xFC:m"
avrdude_own "fuses E2 D7 FF, lock bits FC" ATtiny85 stk500hvsp "-U lfuse:w:0xE2:m -U hfuse:w:0xD7:m -U efuse:w:0xFF:m -U lock:w:0xFC:m"
avrdude_own "0xc0" ATmega48 stk500pp "-U calibration:r:-:h"
avrdude_own "0xc0" ATtiny13 stk500hvsp "-U calibration:r:-:h"
if [ $can_write_large_pages = 1 ]; then
    avrdude_own "avrdude is ready" ATmega2560 stk500pp "-U flash:w:$results/large.hex:i"
    avrdude_own "avrdude is ready" ATmega1284P stk500pp "-U flash:w:$results/large.hex:i"
else
    echo "[SKIPPED] avrdude $version cannot write flash pages of 256 bytes"
fi
# SW2 also protects the program against avrdude.
avrdude_own "command failed" ATmega48 stk500pp "-U flash:w:$results/flash.hex:i" preserve
avrdude_own "unable to write flash" ATmega48 stk500pp "-D -U flash:w:$results/flash.hex:i" preserve
avrdude_own "unable to write eeprom" ATtiny85 stk500hvsp "-U eeprom:w:$results/eeprom.bin:r" preserve
avrdude_own "fuses E2 00 FE, lock bits FE" ATmega48 stk500pp "-U lfuse:w:0xE2:m -U lock:w:0xFE:m" preserve
avrdude_own "lock bits FC" ATmega48 stk500pp "-e -U lfuse:w:0xE2:m" locked preserve
avrdude_own "initialization failed" ATmega48 stk500pp "" broken-signature
# A device with both lock bits programmed does not give its memories. With one lock bit, reading is possible.
avrdude_own "read command failed" ATmega48 stk500pp "-U flash:r:-:h" locked
avrdude_own "read command failed" ATtiny85 stk500hvsp "-U eeprom:r:-:h" locked
avrdude_own "avrdude is ready" ATmega48 stk500pp "-U flash:w:$results/flash.hex:i -U lock:w:0xFE:m -U flash:v:$results/flash.hex:i"
# The target goes off after a silence, and on again for the next command.
check "0000  ff ff ff ff" own ATmega48 "shell=(sleep 4; echo read eeprom 0 4; echo quit) | $AVRDUDE -c stk500pp -p m48 -b 38400 -P \$PORT -t"
# A message with a wrong checksum, an unknown command, and a command line after avrdude and an arrow key.
check "1b 01 00 02 0e b0 b0 16" own ATmega48 "shell=sleep 1; timeout 1 cat \$PORT > /dev/null; printf '\\033\\001\\000\\001\\016\\001\\000' > \$PORT; timeout 1 head -c 8 \$PORT | od -An -tx1"
check "1b 01 00 02 0e 55 c9 8a" own ATmega48 "shell=sleep 1; timeout 1 cat \$PORT > /dev/null; printf '\\033\\001\\000\\001\\016\\125\\100' > \$PORT; timeout 1 head -c 8 \$PORT | od -An -tx1"
check "Device: ATmega48" own ATmega48 "shell=$AVRDUDE -c stk500pp -p m48 -b 38400 -P \$PORT; printf '\\033[A' > \$PORT; sleep 1; printf 'detect\\r' > \$PORT; timeout 3 cat \$PORT; true"

wait
cat $(printf "$results/%s.result " $(seq "$count"))
! grep -qh "^\[ERROR\]" "$results"/*.result
