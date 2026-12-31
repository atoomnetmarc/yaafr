// LEDs that give light. The page sets their color for each picture.

import * as THREE from "three";

const GLOW = 3.4; // Size of the glow, in diameters of the LED

function glowTexture() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.3, "#777777");
  gradient.addColorStop(0.6, "#1c1c1c");
  gradient.addColorStop(1, "#000000");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** The shape of a round LED with its lens. */
function lens(radius, height) {
  const profile = [[0, 0], [radius * 1.15, 0], [radius * 1.15, height * 0.12], [radius, height * 0.13], [radius, height - radius]];
  for (let i = 1; i <= 8; i++) {
    const angle = (i / 8) * Math.PI / 2;
    profile.push([radius * Math.cos(angle), height - radius + radius * Math.sin(angle)]);
  }
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(x, 0), y)), 18);
}

export class Leds {
  /** `positions` are the feet of the LEDs. */
  constructor(positions, radius, height) {
    const count = positions.length;
    this.group = new THREE.Group();
    const light = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false };
    const shape = lens(radius, height);
    const housings = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.15, transparent: true, opacity: 0.42 }), count);
    this.bodies = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial(light), count);
    const size = radius * 2 * GLOW;
    this.glows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: glowTexture(), ...light }),
      count,
    );
    const matrix = new THREE.Matrix4();
    positions.forEach(([x, y, z], i) => {
      for (const mesh of [housings, this.bodies]) mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z));
      this.glows.setMatrixAt(i, matrix.makeTranslation(x, y + height * 0.75, z));
    });
    this.glows.renderOrder = 2;
    this.group.add(housings, this.bodies, this.glows);
    this.color = new THREE.Color();
    for (let i = 0; i < count; i++) this.set(i, 0, 0, 0);
  }

  /** Red, green and blue go from 0 to 1. */
  set(index, red, green, blue) {
    const white = Math.max(red, green, blue) * 0.32;
    this.bodies.setColorAt(index, this.color.setRGB(red + white, green + white, blue + white));
    this.glows.setColorAt(index, this.color.setRGB(red, green, blue));
    this.bodies.instanceColor.needsUpdate = this.glows.instanceColor.needsUpdate = true;
  }
}
