#!/bin/sh
# Make the models and pictures of the boards in www/assets from the KiCad files. Needs KiCad 10 and ImageMagick.
# Set AVR_DEMO_BOARD to use another checkout of AVR-demo-board.
set -eu

cd "$(dirname "$0")"
AVR_DEMO_BOARD=${AVR_DEMO_BOARD:-$PWD/../../../AVR-demo-board}
build=../build/model
assets=../www/assets
mkdir -p $build $assets

STACKUP='(stackup (layer "F.Mask" (type "Top Solder Mask") (color "MASK") (thickness 0.01)) (layer "F.Cu" (type "copper") (thickness 0.035)) (layer "dielectric 1" (type "core") (thickness 1.51) (material "FR4")) (layer "B.Cu" (type "copper") (thickness 0.035)) (layer "B.Mask" (type "Bottom Solder Mask") (color "MASK") (thickness 0.01)) (copper_finish "HAL lead-free"))'

# Usage: make name pcb color width-in-pixels left,top components [ImageMagick options for the picture]
make() {
  name=$1 pcb=$2 color=$3 width=$4 origin=$5 components=$6
  shift 6
  # The STEP models have the same names as the old models
  sed -E 's/\r$//; s/\$\{(KISYS3DMOD|KICAD6_3DMODEL_DIR)\}/${KICAD10_3DMODEL_DIR}/; s/\.wrl("?)$/.step\1/' "$pcb" > $build/$name.kicad_pcb
  kicad-cli pcb export glb --subst-models --no-board-body --force --user-origin="$origin" \
    --component-filter "$components" -o $assets/$name.glb $build/$name.kicad_pcb

  # A picture of the board without components
  awk -v stackup="$(echo "$STACKUP" | sed "s/MASK/$color/g")" '
    /^ *\(model / { skip = 1; next }
    skip { if (/^    \)$/) skip = 0; next }
    { print }
    /^  \(setup/ { print stackup }' $build/$name.kicad_pcb > $build/$name-bare.kicad_pcb
  kicad-cli pcb render --use-board-stackup-colors --side top --background transparent -w "$width" --height "$width" \
    --quality basic -o $build/$name.png $build/$name-bare.kicad_pcb
  magick $build/$name.png -trim +repage "$@" -quality 86 $assets/$name.webp
}

make yaafr "../../Kicad/Yet Another AVR Fusebit Rescuer.kicad_pcb" "#0B0B0DFF" 4096 34.29x49.53mm "R*,C*,D1,Q*,U*,J*,SW1" -modulate 100,25 -channel RGB -level 7%,97%
# The middle of this board is the origin, because KiCad does not accept a negative one
make at90s2323 "$AVR_DEMO_BOARD/at90s2323/Kicad/at90s2323.kicad_pcb" "#0A3A96F8" 2048 0x0mm "R*,C*,U1,U2,U3,U4,J*,SW1,Y1"
make at90s1200 "$AVR_DEMO_BOARD/at90s1200/Kicad/at90s1200.kicad_pcb" "#0A3A96F8" 2048 96.52x59.69mm "R*,C*,U*,J*,SW*,Y1,D1"
