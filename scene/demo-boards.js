// The two demo boards that run a rescued chip.

import * as THREE from "three";
import { loadBoard, THICKNESS } from "./board.js";
import { PITCH } from "./chip.js";
import { createRing, Glow } from "./glow.js";
import { Leds } from "./leds.js";
import { PowerPlug } from "./plug.js";
import { createScorch } from "./smoke.js";

const SIZE = 9.906;
const SOCKET_HEIGHT = 0.42;
// The jacks have their opening at the left side and at the front side
const PLUGS = {
  matrix: { position: [-0.65, THICKNESS + 0.65, 2.8], distance: 1.4, route: [[18.6, 9.5], [19.6, 3], [12, -1], [2, -2]], output: 1 },
  players: { position: [1.1, THICKNESS + 0.65, 8.7], angle: Math.PI / 2, distance: 2.2, route: [[33.2, 24.6], [32.1, 23], [31.9, 16], [31.5, 6], [27, 1], [18, -2.2], [8, -3.6]], output: 2 },
};
const POWER_LED = 2;
const PLAYER_COLORS = [[1, 0.08, 0.05], [0.1, 1, 0.2], [0.15, 0.3, 1]];

/** A socket for a chip with a distance of 7.62 mm between its rows. */
export function dipSocket(pins, x, z) {
  const group = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.6 });
  const length = (pins / 2) * PITCH;
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, SOCKET_HEIGHT, length), black);
    rail.position.set(side * 0.381, SOCKET_HEIGHT / 2, 0);
    const holes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.01, 0.13), new THREE.MeshStandardMaterial({ color: 0xc8a85a, roughness: 0.3, metalness: 0.8 }), pins / 2);
    for (let i = 0; i < pins / 2; i++) {
      holes.setMatrixAt(i, new THREE.Matrix4().makeTranslation(side * 0.381, SOCKET_HEIGHT, (i - (pins / 2 - 1) / 2) * PITCH));
    }
    rail.castShadow = true;
    group.add(rail, holes);
  }
  for (const end of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, SOCKET_HEIGHT * 0.6, 0.12), black);
    bar.position.set(0, SOCKET_HEIGHT * 0.3, end * (length / 2 - 0.06));
    group.add(bar);
  }
  group.position.set(x, THICKNESS, z);
  return group;
}

export class DemoBoard {
  static async load(kind, position) {
    const isMatrix = kind === "matrix";
    const board = await loadBoard({
      name: isMatrix ? "at90s2323" : "at90s1200", width: SIZE, depth: SIZE, color: 0x123f96, position,
      origin: isMatrix ? SIZE / 2 : 0, skip: isMatrix ? [] : ["U1"],
    });
    return new DemoBoard(kind, board);
  }

  constructor(kind, board) {
    this.kind = kind;
    this.name = kind;
    this.group = board;
    this.pins = kind === "matrix" ? 8 : 20;
    const [x, z] = kind === "matrix" ? [4.953, 2.794] : [4.953, 4.953];
    this.seat = new THREE.Vector3(x, THICKNESS + SOCKET_HEIGHT + 0.02, z);
    const positions = kind === "matrix"
      ? Array.from({ length: 128 }, (_, i) => [1.143 + 0.508 * (i % 16), THICKNESS, 5.969 + 0.508 * Math.floor(i / 16)])
      : [[3.937, THICKNESS, 9.08], [5.969, THICKNESS, 9.08], [4.953, THICKNESS, 1.905]]; // The last one is the power LED
    this.leds = kind === "matrix" ? new Leds(positions, 0.15, 0.45) : new Leds(positions, 0.25, 0.8);
    this.light = new THREE.PointLight(0x6f9bff, 0, 16);
    this.light.position.set(4.953, 2.5, kind === "matrix" ? 7.7 : 8.6);
    this.group.add(this.leds.group, this.light, dipSocket(this.pins, x, z));

    this.buttons = (kind === "matrix" ? [[2.88, 2.79]] : [[2.97, 9.09], [6.93, 9.09]]).map(([buttonX, buttonZ]) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.4 }));
      cap.position.set(buttonX, THICKNESS + 0.5, buttonZ);
      const touch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.8, 12));
      touch.material.visible = false;
      cap.add(touch);
      this.group.add(cap);
      return cap;
    });
    const ring = createRing(kind === "matrix" ? 1.1 : 1.9);
    ring.position.copy(this.seat);
    this.group.add(ring);
    this.glow = new Glow([], { ring });
    this.plug = new PowerPlug(this.group, { ...PLUGS[kind], isOn: false });
    this.isPowered = false;
    this.scorch = createScorch(...(kind === "matrix" ? [0.63, THICKNESS + 1.2, 1.78] : [0.63, THICKNESS + 1.2, 4.06])); // On C3
    this.regulator = new THREE.Object3D(); // The top of the L7805
    this.regulator.position.set(...(kind === "matrix" ? [1.52, 2, 2.03] : [1.14, 2, 3.3]));
    this.group.add(this.scorch, this.regulator);
    this.clear();
  }

  get place() {
    return { position: this.group.localToWorld(this.seat.clone()), angle: 0 };
  }

  /** The distance from a point to the board, in centimetres. The whole board accepts a chip. */
  distanceTo({ x, z }) {
    const { position } = this.group;
    const outside = (value) => Math.max(0, -value, value - SIZE);
    return Math.hypot(outside(x - position.x), outside(z - position.z));
  }

  press(button, isPressed) {
    this.buttons[button].position.y = THICKNESS + (isPressed ? 0.42 : 0.5);
  }

  clear() {
    this.setLevels(new Float32Array(this.kind === "matrix" ? 128 : 6));
  }

  /** `levels` has the brightness of each LED, from 0 to 1. */
  setLevels(levels) {
    if (this.kind === "matrix") {
      levels.forEach((level, i) => this.leds.set(i, level * 0.25, level * 0.45, level));
      this.light.intensity = Math.min(26, levels.reduce((sum, level) => sum + level, 0) * 0.7);
      return;
    }
    this.leds.set(POWER_LED, 0, this.isPowered ? 0.7 : 0, 0);
    let brightest = 0;
    for (const player of [0, 1]) {
      const color = [0, 1, 2].map((part) => PLAYER_COLORS.reduce((sum, led, i) => sum + led[part] * levels[player * 3 + i], 0));
      this.leds.set(player, ...color.map((value) => Math.min(1, value)));
      if (Math.max(...color) > brightest) {
        brightest = Math.max(...color);
        this.light.color.setRGB(...color);
      }
    }
    this.light.intensity = brightest * 14;
  }
}
