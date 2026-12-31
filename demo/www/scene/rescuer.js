// Yaafr on the desk: the board, its sockets, switches, LED, power plug and serial cable.

import * as THREE from "three";
import { loadBoard, THICKNESS } from "./board.js";
import { Cable } from "./cable.js";
import { createRing, Glow } from "./glow.js";
import { Leds } from "./leds.js";
import { addTouchArea, PowerPlug, Slider } from "./plug.js";
import { createScorch } from "./smoke.js";
import { canvasTexture } from "./texture.js";
import { ZifSocket } from "./zif.js";

const POSITION = [-5.7, 12.4];
const PLUG_DISTANCE = 2.6; // Of a plug that is out

// The outlines come from the KiCad file, in centimetres from the top left corner of the board
const socket = (name, left, right, bottom, x, contacts, pins = contacts) =>
  ({ name, left, right, top: 0.97, bottom, x, pin1: 2.03, contacts, pins });
export const SOCKETS = [
  socket("X1", 8.24, 10.55, 7.54, 9.398, 40),
  socket("X2", 10.78, 13.09, 7.54, 11.938, 40),
  socket("X3", 13.32, 14.86, 6.03, 14.097, 28),
  socket("X4", 15.37, 16.9, 5.02, 16.129, 20),
  socket("X5", 17.14, 18.66, 5.02, 17.907, 20),
  socket("X6", 19.42, 20.95, 4.28, 20.193, 14),
  socket("X7", 21.2, 22.73, 4.28, 21.971, 14, 8),
];

const surface = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  return mesh;
}

/** A slide switch. `isOn` is the position on the right or at the front. */
function slideSwitch(x, z, isVertical, isOn) {
  const group = new THREE.Group();
  const metal = surface(0xb9bcc0, 0.35, 0.8);
  const plastic = surface(0xd9dadc, 0.5);
  const knob = box([0.2, 0.4, 0.2], [0, 0.42, 0], plastic);
  group.add(box([0.86, 0.36, 0.36], [0, 0.18, 0], metal), box([0.5, 0.01, 0.2], [0, 0.365, 0], surface(0x111214)), knob);
  addTouchArea(group, 1.5, 1, 1);
  group.position.set(x, THICKNESS, z);
  if (isVertical) group.rotation.y = -Math.PI / 2;
  const ring = createRing(0.85);
  ring.position.y = 0.4;
  group.add(ring);
  return { group, slider: new Slider(knob, "x", -0.13, 0.13, isOn), glow: new Glow([metal, plastic], { strength: 0.4, ring }) };
}

/** A strip of tape on the desk, in front of SW2. */
function switchLabel() {
  const texture = canvasTexture(660, 240, (context) => {
    context.fillStyle = "#efe3b4";
    context.fillRect(0, 0, 660, 240);
    context.fillStyle = "#1b1c1f";
    context.textAlign = "center";
    context.font = "800 92px system-ui, sans-serif";
    context.fillText("\u25b2 SW2 \u25b2", 330, 98);
    context.font = "700 72px system-ui, sans-serif";
    context.fillText("\u25c4ERASE  KEEP\u25ba", 330, 200, 640);
  });
  texture.redraw();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(3.94, -0.88, 8.95);
  mesh.receiveShadow = true;
  return mesh;
}

export class Rescuer {
  /** `usb` is the place of the serial adapter in the laptop, with the direction of its cable. */
  static async load(usb) {
    const board = await loadBoard({ name: "yaafr", width: 23.368, depth: 8.128, color: 0x111113, position: POSITION });
    return new Rescuer(board, usb);
  }

  constructor(board, usb) {
    this.usb = usb;
    this.group = board;
    this.sockets = SOCKETS.map((data) => new ZifSocket(data, THICKNESS));
    for (const { group } of this.sockets) this.group.add(group);

    this.leds = new Leds([[1.02, THICKNESS, 5.33]], 0.25, 0.85);
    this.light = new THREE.PointLight(0xffffff, 0, 14);
    this.light.position.set(1.02, 1.8, 5.33);
    this.group.add(this.leds.group, this.light);

    this.startButton = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 28), surface(0x26282b, 0.4));
    this.startButton.position.set(1.01, THICKNESS + 0.5, 7.34);
    const touch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.8, 12));
    touch.material.visible = false;
    this.startButton.add(touch);
    const ring = createRing(0.7);
    this.startButton.add(ring);
    this.startGlow = new Glow([this.startButton.material], { ring });
    this.eraseSwitch = slideSwitch(3.94, 6.95, false, true);
    this.modeSwitch = slideSwitch(19.05, 7.12, false, false);
    this.group.add(switchLabel(), this.startButton, this.eraseSwitch.group, this.modeSwitch.group,
      slideSwitch(17.37, 5.71, true, true).group, slideSwitch(18.4, 5.71, true, true).group);

    this.scorch = createScorch(2.29, THICKNESS + 1.2, 3.17); // On C1
    this.regulator = new THREE.Object3D(); // The top of U1
    this.regulator.position.set(2.41, 2, 2.67);
    this.group.add(this.scorch, this.regulator);
    this.createPlugs();
  }

  createPlugs() {
    this.plug = new PowerPlug(this.group, {
      position: [-0.85, THICKNESS + 0.65, 0.76], distance: PLUG_DISTANCE, isOn: true,
      route: [[-8.6, 9], [-6, 1], [-6.6, -3.5]], output: 0,
    });

    this.serialPlug = new THREE.Group();
    const plastic = surface(0x17181a, 0.55);
    this.serialGlow = new Glow([plastic]);
    this.serialPlug.add(box([1.4, 0.27, 0.8], [0, 0, 0], plastic));
    this.serialPlug.position.set(-0.05, THICKNESS + 0.18, 4.06);
    addTouchArea(this.serialPlug, 2.6, 1.4, 1.4);
    this.group.add(this.serialPlug);

    this.serial = new Slider(this.serialPlug, "x", -0.05 - PLUG_DISTANCE, -0.05, true);
    this.serialCables = [0x222326, 0x3fae5a, 0xe0b23a].map((color) => new Cable(0.07, color));
    this.adapter = box([3.4, 0.7, 1.5], [0, 0, 0], surface(0xb52b27, 0.4));
    this.adapter.position.copy(this.usb.position);
    this.adapter.quaternion.copy(this.usb.quaternion);
    this.cables = [this.plug.cable, ...this.serialCables].map(({ mesh }) => mesh);
  }

  laySerialCable() {
    this.group.updateMatrixWorld(true);
    const direction = new THREE.Vector3(1, 0, 0).applyQuaternion(this.usb.quaternion);
    this.serialCables.forEach((cable, i) => {
      const side = (i - 1) * 0.254;
      const plug = this.serialPlug.localToWorld(new THREE.Vector3(-0.6, 0, -side));
      const start = this.usb.position.clone().addScaledVector(direction, 1.7);
      start.z += side * 0.7;
      cable.lay([
        start, start.clone().addScaledVector(direction, 1.4).setY(0.5),
        cable.onDesk(-8.6 + side, 2 + side), cable.onDesk(-10.4 + side, 11), cable.onDesk(-9.8 + side, 15.4 - side),
        plug.clone().add(new THREE.Vector3(-1.3, -0.3, 0)), plug,
      ]);
    });
  }

  /** Red and green go from 0 to 1. */
  setLeds({ red, green }) {
    this.leds.set(0, red, green, 0);
    this.light.color.setRGB(red, green, 0.02);
    this.light.intensity = 14 * Math.max(red, green);
  }

  pressStart(isPressed) {
    this.startButton.position.y = THICKNESS + (isPressed ? 0.42 : 0.5);
  }

  update(seconds) {
    for (const item of this.sockets) item.update(seconds);
    this.eraseSwitch.slider.update(seconds);
    this.eraseSwitch.glow.update();
    this.startGlow.update();
    this.serialGlow.update();
    this.modeSwitch.slider.update(seconds);
    this.plug.update(seconds);
    if (this.serial.update(seconds) || !this.hasSerialCable) this.laySerialCable();
    this.hasSerialCable = true;
  }
}
