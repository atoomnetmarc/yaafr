// Things that slide, and the power plugs.

import * as THREE from "three";
import { Cable } from "./cable.js";
import { Glow } from "./glow.js";
import { outputPosition } from "./power-supply.js";

const SPEED = 12; // 1/s

/** Moves an object between two places on one axis. */
export class Slider {
  constructor(object, axis, off, on, isOn) {
    Object.assign(this, { object, axis, off, on, isOn });
    object.position[axis] = isOn ? on : off;
  }

  /** Returns true when the object moves. */
  update(seconds) {
    const { position } = this.object;
    const goal = this.isOn ? this.on : this.off;
    position[this.axis] += (goal - position[this.axis]) * (1 - Math.exp(-SPEED * seconds));
    return Math.abs(goal - position[this.axis]) > 0.01;
  }
}

/** Adds an invisible box, because a finger is larger than a plug. */
export function addTouchArea(object, ...size) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size));
  mesh.material.visible = false;
  object.add(mesh);
}

export class PowerPlug {
  /**
   * `position` is the place of the plug on the board, `angle` turns it, and `distance` is how far it comes out.
   * `route` has the points of the cable on the desk, as [x, z]. The cable goes to `output` of the power supply.
   */
  constructor(board, { position, angle = 0, distance, isOn, route, output }) {
    const black = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.25, metalness: 0.9 });
    this.glow = new Glow([black]);
    this.group = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1.8, 24).rotateZ(-Math.PI / 2), black);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.1, 20).rotateZ(Math.PI / 2), steel);
    pin.position.x = 1.3;
    grip.castShadow = true;
    this.group.add(grip, pin);
    addTouchArea(this.group, 2.6, 1.4, 1.4);
    const anchor = new THREE.Group();
    anchor.position.set(...position);
    anchor.rotation.y = angle;
    anchor.add(this.group);
    board.add(anchor);
    this.slider = new Slider(this.group, "x", -distance, 0, isOn);
    this.cable = new Cable(0.19, 0x17181a);
    this.route = [...route.map(([x, z]) => this.cable.onDesk(x, z)), outputPosition(output)];
  }

  layCable() {
    this.group.updateWorldMatrix(true, false);
    this.cable.lay([
      this.group.localToWorld(new THREE.Vector3(-0.8, 0, 0)), this.group.localToWorld(new THREE.Vector3(-1.3, -0.2, 0)),
      ...this.route,
    ]);
  }

  update(seconds) {
    this.glow.update();
    if (this.slider.update(seconds) || !this.hasCable) this.layCable();
    this.hasCable = true;
  }
}
