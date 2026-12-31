#!/bin/sh
# Put the site in demo/dist. Run this after a change in www, and build.sh one time before it.
set -eu

cd "$(dirname "$0")"
SIMAVR="${SIMAVR:-$PWD/../../simavr/simavr}"
AVR_DEMO_BOARD=${AVR_DEMO_BOARD:-$PWD/../../AVR-demo-board}

rm -rf dist
cp -r www dist
cp build/emulator.js build/emulator.wasm build/firmware.bin dist/
mkdir -p dist/demo-board dist/three/addons dist/licenses
boards=$AVR_DEMO_BOARD/demo/dist
cp "$boards/emulator.js" "$boards/emulator.wasm" "$boards/round.js" "$boards"/*.bin dist/demo-board/
cp build/three/build/three.core.js build/three/build/three.module.js dist/three/
for addon in controls/OrbitControls environments/RoomEnvironment geometries/RoundedBoxGeometry \
  loaders/GLTFLoader renderers/CSS3DRenderer utils/BufferGeometryUtils utils/SkeletonUtils; do
  mkdir -p "dist/three/addons/$(dirname $addon)"
  cp "build/three/examples/jsm/$addon.js" "dist/three/addons/$addon.js"
done
cp "$SIMAVR/../COPYING" dist/licenses/simavr.txt
cp build/three/LICENSE dist/licenses/three.txt
cp ../LICENSE dist/licenses/yaafr.txt

echo "Done. Start the demo with: python3 -m http.server -d demo/dist"
