// Makes an object light up, so that the visitor can find it.

import * as THREE from "three";

const COLOR = 0xffb62e;
const PULSE_MS = 160;

/** A ring around an object that is too small to see from a distance. */
export function createRing(radius) {
  const material = new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, depthTest: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 10, 48).rotateX(Math.PI / 2), material);
  ring.renderOrder = 3;
  ring.raycast = () => {}; // The ring does not catch clicks
  return ring;
}

export class Glow {
  /** `strength` is the largest brightness, and `ring` comes from createRing(). */
  constructor(materials, { strength = 1, ring } = {}) {
    Object.assign(this, { materials, strength, ring, isOn: false });
    for (const material of materials) material.emissive.set(COLOR);
    this.update();
  }

  update() {
    const pulse = 0.55 + 0.45 * Math.sin(performance.now() / PULSE_MS);
    for (const material of this.materials) material.emissiveIntensity = this.isOn ? this.strength * pulse : 0;
    if (!this.ring) return;
    this.ring.visible = this.isOn;
    this.ring.scale.setScalar(1.15 - pulse * 0.2);
  }
}
