#!/bin/sh
# Build the browser demo in demo/dist, see README.md.
# Set SIMAVR, AVR_DEMO_BOARD, EMCC and PIO to use other checkouts or commands.
set -eu

THREE_VERSION=0.188.0
THREE_SHA256=6a831e501974e52888e996ef7f02dd6e4d964e469717f3171249a14049d8b8d9

cd "$(dirname "$0")"
export SIMAVR="${SIMAVR:-$PWD/../../simavr/simavr}"
export EMCC="${EMCC:-emcc}"
AVR_DEMO_BOARD=${AVR_DEMO_BOARD:-$PWD/../../AVR-demo-board}
[ -f "$SIMAVR/cores/sim_at90s1200.c" ] || { echo "No EOL branch of simavr in $SIMAVR. Set SIMAVR, see README.md." >&2; exit 1; }
[ -f "$AVR_DEMO_BOARD/demo/build.sh" ] || { echo "No AVR-demo-board in $AVR_DEMO_BOARD. Set AVR_DEMO_BOARD, see README.md." >&2; exit 1; }
mkdir -p build/include build/three

# Firmware
PLATFORMIO_BUILD_DIR="$PWD/build/pio" "${PIO:-pio}" run --silent --project-dir ../Firmware
avr-objcopy -O binary -j .text -j .data build/pio/yaafr/firmware.elf build/firmware.bin

# Only the core of the ATmega328P. These files replace the generated files of simavr.
cat > build/include/sim_core_config.h <<END
#pragma once
#define CONFIG_SIMAVR_VERSION "demo"
#define CONFIG_MEGA328 1
END
cat > build/include/sim_core_decl.h <<END
#pragma once
#include "sim_core_config.h"
extern avr_kind_t mega328;
#ifdef AVR_KIND_DECL
avr_kind_t *avr_kind[] = {&mega328, NULL};
#endif
END
ln -sfn "$SIMAVR/sim" build/include/simavr

# Emulator
sources=$(find "$SIMAVR/sim" -name 'sim_*.c' -o -name 'avr_*.c')
"$EMCC" -O3 -flto -Wno-everything -Ibuild/include -I"$SIMAVR/sim" -I"$SIMAVR/sim/avr" -I"$SIMAVR/cores" \
  $sources "$SIMAVR/cores/sim_mega328.c" "$SIMAVR/cores/sim_megax8.c" ../Simulator/board.c src/demo.c \
  -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=worker,node -sFILESYSTEM=0 -sEXPORTED_RUNTIME_METHODS=HEAPU8,ccall \
  -o build/emulator.js

# The demo boards that run the rescued chips
"$AVR_DEMO_BOARD/demo/build.sh"

# Three.js
three=build/three-$THREE_VERSION.tgz
[ -f "$three" ] || curl -fsSL -o "$three" "https://registry.npmjs.org/three/-/three-$THREE_VERSION.tgz"
echo "$THREE_SHA256  $three" | sha256sum -c -
tar xzf "$three" -C build/three --strip-components=1

export AVR_DEMO_BOARD
./assemble.sh
