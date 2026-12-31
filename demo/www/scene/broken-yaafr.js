// The Yaafr of the visitor, after its own ATmega328P stopped. It appears for the last patient.

import * as THREE from "three";
import { loadBoard, THICKNESS } from "./board.js";
import { dipSocket } from "./demo-boards.js";
import { Leds } from "./leds.js";
import { PowerPlug } from "./plug.js";
import { SOCKETS } from "./rescuer.js";
import { ZifSocket } from "./zif.js";

const PLACE = [-11.6, 16.5];
const ANGLE = -1.64; // Next to the cards, with the chip and the LED at the back
const POWER_VOLTS = { minimum: 7, maximum: 16 }; // For the L7805 and the capacitor at the power input
const HIDDEN = -300; // Under the floor
const CHIP = { x: 3.937, z: 4.572, height: 0.44 }; // U2, with pin 1 at the front on the right

export class BrokenYaafr {
  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.position.y = HIDDEN;
    this.leds = new Leds([[1.02, THICKNESS, 5.33]], 0.25, 0.85);
  }

  async show() {
    if (!this.board) {
      this.board = await loadBoard({ name: "yaafr", width: 23.368, depth: 8.128, color: 0x111113, skip: ["U2"], position: PLACE });
      this.board.add(this.leds.group, dipSocket(28, CHIP.x, CHIP.z), ...SOCKETS.map((data) => new ZifSocket(data, THICKNESS).group));
      this.board.rotation.y = ANGLE;
      this.mesh.add(this.board);
      // Both boards use the 12 V output of the power supply
      this.plug = new PowerPlug(this.board, {
        position: [-0.85, THICKNESS + 0.65, 0.76], distance: 0, isOn: true, route: [[-11.9, 9.5], [-7.2, 2.5], [-6.9, -3.5]], output: 0,
      });
      this.mesh.add(this.plug.cable.mesh);
      this.mesh.position.y = 0;
      this.mesh.updateMatrixWorld(true);
    }
    this.setWorking(false);
  }

  setWorking(isWorking) {
    this.isWorking = isWorking;
  }

  /** `volts` is the voltage of the power supply. */
  update(seconds, volts) {
    if (!this.board) return;
    this.plug.update(seconds);
    const isOn = this.isWorking && volts >= POWER_VOLTS.minimum && volts <= POWER_VOLTS.maximum;
    this.leds.set(0, 0, isOn ? 1 : 0, 0);
  }

  /** The place of the chip, as a card has. */
  placeOf() {
    const position = new THREE.Vector3(CHIP.x, THICKNESS + CHIP.height, CHIP.z);
    return { position: (this.board ?? this.mesh).localToWorld(position), angle: Math.PI + ANGLE };
  }

  /** A board gets no stamp. */
  stamp() {}
}
