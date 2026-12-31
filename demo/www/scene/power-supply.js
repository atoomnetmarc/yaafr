// An old bench power supply with three outputs. Each output has a needle meter and a knob.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Cable } from "./cable.js";
import { createRing, Glow } from "./glow.js";
import { addTouchArea } from "./plug.js";
import { canvasTexture } from "./texture.js";

/** The board on each output, and the voltage that it needs. */
export const OUTPUTS = [{ board: "yaafr", volts: 12 }, { board: "matrix", volts: 9 }, { board: "players", volts: 9 }];
const MAXIMUM = 40; // V
const VOLTS_PER_PIXEL = 0.05;
const SNAP_VOLTS = 0.4; // The knob stops easily at the correct voltage

const SIZE = { width: 15.4, height: 10.4, depth: 11 };
const POSITION = new THREE.Vector3(-2, 0.4, -15);
const FRONT = SIZE.depth / 2;
const PANEL = { width: 15, height: 9.9 };
const METER = { width: 4.4, height: 3.4, y: 7.9, pivot: -1.45, radius: 2.35 };
const KNOB_Y = 4.5;
const POST = { y: 1.7, x: 0.65 };
const NEEDLE_ANGLE = 0.77; // On both sides of the middle
const KNOB_ANGLE = 2.4;
const SPRING = { strength: 120, damping: 8 };
const PIXELS_PER_CM = 90;
const FONT = "system-ui, sans-serif";

const outputX = (output) => (output - 1) * 4.9;
const surface = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** The place where the red and the black wire of an output become one cable. */
export const outputPosition = (output) => new THREE.Vector3(outputX(output), 0.2, FRONT + 2.8).add(POSITION);

/** The angle for a voltage, from `limit` on the left to the same angle on the right. */
const angleOf = (volts, limit) => ((volts / MAXIMUM) * 2 - 1) * limit;

function plane(width, height, draw) {
  const texture = canvasTexture(width * PIXELS_PER_CM, height * PIXELS_PER_CM, (context) => {
    context.scale(PIXELS_PER_CM, PIXELS_PER_CM);
    context.textAlign = "center";
    draw(context);
  });
  texture.redraw();
  return { geometry: new THREE.PlaneGeometry(width, height), texture };
}

function drawPanel(context) {
  context.fillStyle = "#b9bab5";
  context.fillRect(0, 0, PANEL.width, PANEL.height);
  for (let y = 0; y < PANEL.height; y += 0.02) {
    context.fillStyle = `rgba(${Math.random() < 0.5 ? "255, 255, 255" : "40, 40, 40"}, ${Math.random() * 0.12})`;
    context.fillRect(0, y, PANEL.width, 0.02);
  }
  const yOf = (height) => PANEL.height / 2 + SIZE.height / 2 - height;
  context.fillStyle = context.strokeStyle = "#1d1e20";
  context.lineWidth = 0.05;
  OUTPUTS.forEach((_, i) => {
    const x = PANEL.width / 2 + outputX(i);
    for (let volts = 0; volts <= MAXIMUM; volts += 4) {
      const angle = angleOf(volts, KNOB_ANGLE);
      context.beginPath();
      context.moveTo(x + Math.sin(angle) * 1.12, yOf(KNOB_Y) - Math.cos(angle) * 1.12);
      context.lineTo(x + Math.sin(angle) * 1.3, yOf(KNOB_Y) - Math.cos(angle) * 1.3);
      context.stroke();
    }
    context.font = `700 0.42px ${FONT}`;
    context.fillText("0", x - 1.2, yOf(KNOB_Y) + 1.45);
    context.fillText(MAXIMUM, x + 1.2, yOf(KNOB_Y) + 1.45);
    context.font = `800 0.6px ${FONT}`;
    context.fillText("\u2212", x - POST.x - 0.75, yOf(POST.y) + 0.2);
    context.fillText("+", x + POST.x + 0.75, yOf(POST.y) + 0.2);
  });
}

function drawMeter(context) {
  const { width, height, pivot, radius } = METER;
  const light = context.createRadialGradient(width / 2, height, 0.3, width / 2, height * 0.8, 3);
  light.addColorStop(0, "#ffe9ae");
  light.addColorStop(1, "#e9bd6c");
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);
  const middle = [width / 2, height / 2 - pivot];
  const pointAt = (volts, distance) => {
    const angle = angleOf(volts, NEEDLE_ANGLE);
    return [middle[0] + Math.sin(angle) * distance, middle[1] - Math.cos(angle) * distance];
  };
  const arc = (from, to, distance, lineWidth, color) => {
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.beginPath();
    context.arc(...middle, distance, angleOf(from, NEEDLE_ANGLE) - Math.PI / 2, angleOf(to, NEEDLE_ANGLE) - Math.PI / 2);
    context.stroke();
  };
  arc(0, MAXIMUM, radius, 0.04, "#1d1a16");
  arc(35, MAXIMUM, radius + 0.08, 0.14, "#c4261b");
  context.strokeStyle = context.fillStyle = "#1d1a16";
  context.font = `700 0.36px ${FONT}`;
  for (let volts = 0; volts <= MAXIMUM; volts++) {
    const isMain = volts % 5 === 0;
    context.lineWidth = isMain ? 0.05 : 0.025;
    context.beginPath();
    context.moveTo(...pointAt(volts, radius));
    context.lineTo(...pointAt(volts, radius - (isMain ? 0.28 : 0.15)));
    context.stroke();
    const [x, y] = pointAt(volts, radius + 0.33);
    if (volts % 10 === 0) context.fillText(volts, x, y + 0.12);
  }
  context.font = `700 0.32px ${FONT}`;
  context.fillText("VOLTS DC", width / 2, height * 0.68);
}

class Output {
  constructor(output) {
    this.volts = this.position = OUTPUTS[output].volts;
    this.normal = OUTPUTS[output].volts;
    this.reading = 0;
    this.speed = 0;
    this.group = new THREE.Group();
    this.group.position.set(outputX(output), 0, FRONT);
    this.createMeter();
    this.createKnob();
    this.createPosts(output);
  }

  add(geometry, material, ...position) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  createMeter() {
    const { width, height, y, pivot, radius } = METER;
    const black = surface(0x141416, 0.35);
    this.add(new RoundedBoxGeometry(width + 0.35, height + 0.35, 0.3, 3, 0.12), black, 0, y, 0.1);
    const { geometry, texture } = plane(width, height, drawMeter);
    this.add(geometry, new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }), 0, y, 0.26);
    this.needle = this.add(new THREE.BoxGeometry(0.05, radius + 0.05, 0.02).translate(0, (radius + 0.05) / 2, 0), surface(0x8d1208, 0.4), 0, y + pivot, 0.32);
    this.add(new THREE.BoxGeometry(width, 0.5, 0.14), black, 0, y - height / 2 + 0.25, 0.33);
  }

  createKnob() {
    const black = surface(0x1b1c1f, 0.45);
    this.knob = new THREE.Group();
    this.knob.position.set(0, KNOB_Y, 0);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.4, 40).rotateX(Math.PI / 2).translate(0, 0, 0.2), black);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.9, 12).rotateX(Math.PI / 2).translate(0, 0, 0.8), black);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 32).rotateX(Math.PI / 2).translate(0, 0, 1.26), surface(0xc9ccd1, 0.3, 0.8));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.04).translate(0, 0.68, 0.42), surface(0xffffff));
    skirt.castShadow = grip.castShadow = true;
    const ring = createRing(1.35);
    ring.rotation.x = Math.PI / 2;
    ring.position.z = 0.6;
    this.knob.add(skirt, grip, cap, mark, ring);
    addTouchArea(this.knob, 2.6, 2.6, 2.4);
    this.glow = new Glow([black], { strength: 0.5, ring });
    this.group.add(this.knob);
  }

  createPosts(output) {
    this.wires = [[-1, 0x17181a], [1, 0xb3261e]].map(([side, color]) => {
      const plastic = surface(color, 0.4);
      const x = side * POST.x;
      this.add(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 6).rotateX(Math.PI / 2), plastic, x, POST.y, 0.35);
      this.add(new THREE.CylinderGeometry(0.24, 0.3, 1, 20).rotateX(Math.PI / 2), plastic, x, POST.y, 1.1);
      const wire = new Cable(0.11, color);
      const start = new THREE.Vector3(outputX(output) + x, POST.y, FRONT + 1.5).add(POSITION);
      const end = outputPosition(output);
      wire.lay([start, start.clone().add(new THREE.Vector3(0, -0.2, 0.5)), end.clone().add(new THREE.Vector3(side * 0.25, 0.1, -0.5)), end.setX(end.x + side * 0.06)]);
      return wire.mesh;
    });
  }

  /** Turns the knob. Near the normal voltage the knob stays on that voltage. */
  turn(pixels) {
    this.position = THREE.MathUtils.clamp(this.position + pixels * VOLTS_PER_PIXEL, 0, MAXIMUM);
    this.volts = Math.abs(this.position - this.normal) < SNAP_VOLTS ? this.normal : Math.round(this.position * 10) / 10;
  }

  setVolts(volts) {
    this.volts = this.position = volts;
  }

  /** The needle drops when something makes a short circuit. */
  dip() {
    this.reading = 0;
  }

  update(seconds) {
    this.speed += ((this.volts - this.reading) * SPRING.strength - this.speed * SPRING.damping) * seconds;
    this.reading = THREE.MathUtils.clamp(this.reading + this.speed * seconds, -0.5, MAXIMUM + 0.8);
    this.needle.rotation.z = -angleOf(this.reading, NEEDLE_ANGLE);
    this.knob.rotation.z = -angleOf(this.volts, KNOB_ANGLE);
    this.glow.update();
  }
}

export class PowerSupply {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.copy(POSITION);
    const add = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    const { width, height, depth } = SIZE;
    add(new THREE.BoxGeometry(width, height, depth - 0.1), surface(0x3a3d40, 0.7), 0, height / 2, -0.05);
    const { geometry, texture } = plane(PANEL.width, PANEL.height, drawPanel);
    add(geometry, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4, metalness: 0.25 }), 0, height / 2, FRONT + 0.01);
    const walnut = surface(0x5c3018, 0.45);
    for (const side of [-1, 1]) add(new RoundedBoxGeometry(0.7, height + 0.3, depth + 0.6, 3, 0.15), walnut, side * (width / 2 + 0.35), height / 2, 0);
    for (const x of [-6, 6]) for (const z of [-4, 4]) add(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16), surface(0x17181a), x, -0.1, z);
    this.outputs = {};
    OUTPUTS.forEach(({ board }, i) => {
      this.outputs[board] = new Output(i);
      this.group.add(this.outputs[board].group);
    });
    this.wires = Object.values(this.outputs).flatMap(({ wires }) => wires);
  }

  update(seconds) {
    for (const output of Object.values(this.outputs)) output.update(seconds);
  }
}
