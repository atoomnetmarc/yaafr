// An oscilloscope that shows how Yaafr programs the chip.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture } from "./texture.js";

const COLUMNS = 1000; // One millisecond each

/** The channels, with their pins on header J2 of Yaafr. */
export const CHANNELS = [
  { name: "5V", pin: 10, color: "#ffd84a" },
  { name: "12V", pin: 11, color: "#ff5fa8" },
  { name: "RDY/SCI", pin: 7, color: "#4de3ff" },
  { name: "XA1/SDI", pin: 2, color: "#6dff7a" },
];

/** The place of a BNC connector on the oscilloscope. */
export const connectorPosition = (channel) => new THREE.Vector3(7.4 + channel * 1.8, 2.8, 5.2);

const [WIDTH, HEIGHT] = [1000, 640];
const PLOT = { x: 20, y: 56, width: 960, height: 520 };
const LANE = PLOT.height / CHANNELS.length;

/** A face, as in the XY mode of the oscilloscope. */
function drawSmiley(context) {
  const [x, y] = [WIDTH / 2, PLOT.y + PLOT.height / 2];
  context.fillStyle = "#05090d";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#6dff7a";
  context.lineWidth = 9;
  for (const [centerX, centerY, radius, from, to] of [[0, 0, 220, 0, 2], [0, 20, 130, 0.12, 0.88], [-80, -70, 24, 0, 2], [80, -70, 24, 0, 2]]) {
    context.beginPath();
    context.arc(x + centerX, y + centerY, radius, from * Math.PI, to * Math.PI);
    context.stroke();
  }
}

/** `columns` has a byte for each millisecond: a high bit and a low bit for each channel. */
function drawScreen(context, columns) {
  context.fillStyle = "#05090d";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#26323c";
  context.lineWidth = 1.5;
  for (let i = 0; i <= 10; i++) context.strokeRect(PLOT.x + (i * PLOT.width) / 10, PLOT.y, 0, PLOT.height);
  for (let i = 0; i <= 8; i++) context.strokeRect(PLOT.x, PLOT.y + (i * PLOT.height) / 8, PLOT.width, 0);
  context.font = "600 27px ui-monospace, monospace";
  context.fillStyle = "#c9d3da";
  context.fillText(columns.length ? "TRIG'D" : "WAIT FOR START", 24, 38);
  context.textAlign = "right";
  context.fillText("100 ms/div", 976, 38);
  context.textAlign = "left";
  CHANNELS.forEach(({ name, color }, channel) => {
    const high = PLOT.y + channel * LANE + 34;
    const low = PLOT.y + (channel + 1) * LANE - 14;
    context.strokeStyle = context.fillStyle = color;
    context.lineWidth = 3;
    context.beginPath();
    if (!columns.length) context.rect(PLOT.x, low, PLOT.width, 0);
    columns.forEach((column, i) => {
      const x = PLOT.x + (i * PLOT.width) / COLUMNS;
      const isHigh = column & (0x10 << channel);
      const isLow = column & (0x01 << channel);
      if (isHigh) context.lineTo(x, high);
      if (isLow) context.lineTo(x, low);
      if (isHigh && isLow) context.lineTo(x, high);
    });
    context.stroke();
    context.fillRect(24 + channel * 240, 594, 14, 26);
    context.fillText(name, 46 + channel * 240, 617);
  });
}

export class Oscilloscope {
  constructor() {
    this.group = new THREE.Group();
    this.texture = canvasTexture(WIDTH, HEIGHT, (context, columns) => (columns ? drawScreen(context, columns) : drawSmiley(context)));
    this.show([]);
    const material = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const add = (geometry, surface, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, surface);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    add(new RoundedBoxGeometry(30, 15, 9, 4, 0.8), material(0xd9d6cc), 0, 8.3, 0);
    add(new RoundedBoxGeometry(29, 14, 0.6, 3, 0.25), material(0x33383f), 0, 8.3, 4.5);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(18.75, 12), new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }));
    this.screen.position.set(-4.2, 8.4, 4.82);
    this.group.add(this.screen);
    const knob = new THREE.CylinderGeometry(0.75, 0.85, 1, 28).rotateX(Math.PI / 2);
    const small = new THREE.CylinderGeometry(0.5, 0.55, 0.8, 24).rotateX(Math.PI / 2);
    CHANNELS.forEach(({ color }, i) => {
      const y = 13 - i * 2.4;
      add(knob, material(0x1c1f23, 0.4), 11.8, y, 5.2);
      add(small, material(color, 0.4), 8.4, y, 5.1);
    });
    const connector = new THREE.CylinderGeometry(0.42, 0.42, 1, 20).rotateX(Math.PI / 2);
    CHANNELS.forEach((_, i) => add(connector, material(0xc9ccd1, 0.25, 0.9), ...connectorPosition(i)));
    for (const x of [-12, 12]) add(new THREE.CylinderGeometry(0.7, 0.7, 0.8, 16), material(0x1c1f23), x, 0.4, 2);
    this.group.position.set(25, 0, -9);
    this.group.rotation.y = -0.2;
  }

  show(columns) {
    this.columns = columns;
    this.texture.redraw(columns);
  }

  showSmiley() {
    this.texture.redraw();
  }
}
