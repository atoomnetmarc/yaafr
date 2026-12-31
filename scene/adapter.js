// The adapter that puts a TQFP-32 chip in the 28-pin socket: two small boards on pins, with a clamshell socket.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Item, PITCH, QFP32 } from "./chip.js";
import { Glow } from "./glow.js";
import { canvasTexture } from "./texture.js";

const BOARD = { width: 3.3, depth: 3.9, thickness: 0.16 };
const LOWER = 0.95; // Height of the lower board above the socket
const UPPER = 1.5;
const TOP = UPPER + BOARD.thickness;
const BASE = { width: 2.5, height: 0.75, depth: 2.7 };
const LID = { thickness: 0.6, open: -1.75, speed: 9 };
const HINGE = [0, TOP + BASE.height, -BASE.depth / 2 + 0.1];

const surface = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const block = (width, height, depth, x, y, z) => new THREE.BoxGeometry(width, height, depth).translate(x, y, z);

function boardTexture() {
  const texture = canvasTexture(660, 780, (context) => {
    context.fillStyle = "#0b5a63";
    context.fillRect(0, 0, 660, 780);
    context.fillStyle = "#d5dcda";
    context.font = "600 34px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText("QFP32-DIP28", 330, 755);
    context.font = "500 26px system-ui, sans-serif";
    [["1", 72, 66], ["14", 76, 738], ["15", 584, 738], ["28", 584, 66]].forEach((label) => context.fillText(...label));
    context.fillStyle = "#cfd2d2";
    for (let row = 0; row < 14; row++) {
      for (const x of [30, 630]) {
        context.beginPath();
        context.arc(x, 390 + (row - 6.5) * PITCH * 200, 15, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
  texture.redraw();
  return texture;
}

/** Two rows of 14 pins. */
function pins(half, bottom, top, thickness) {
  const parts = [];
  for (let row = 0; row < 14; row++) {
    for (const x of [-half, half]) parts.push(block(thickness, top - bottom, thickness, x, (top + bottom) / 2, (row - 6.5) * PITCH));
  }
  return mergeGeometries(parts);
}

/** The golden contacts around the chip. */
function contacts() {
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const side = (i - 3.5) * 0.08;
    for (const end of [-1, 1]) {
      parts.push(block(0.035, 0.03, 0.4, side, 0, end * 0.62), block(0.4, 0.03, 0.035, end * 0.62, 0, side));
    }
  }
  return mergeGeometries(parts);
}

export class Adapter extends Item {
  constructor() {
    super();
    this.name = "adapter";
    this.pins = 28;
    this.length = BOARD.depth;
    const black = surface(0x1b1c1f, 0.6);
    this.glow = new Glow([black], { strength: 0.6 });
    const tin = surface(0xc9ccd1, 0.3, 0.9);
    const edge = surface(0x0d5f66);
    const print = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.4 });
    const add = (geometry, material, x = 0, y = 0, z = 0, parent = this.group) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const board = new THREE.BoxGeometry(BOARD.width, BOARD.thickness, BOARD.depth);
    for (const y of [LOWER, UPPER]) add(board, [edge, edge, print, edge, edge, edge], 0, y + BOARD.thickness / 2);
    add(pins(0.381, -0.3, LOWER, 0.06), tin);
    add(pins(BOARD.width / 2 - 0.15, LOWER - 0.1, TOP + 0.06, 0.06), tin);
    for (const [x, y] of [[0.381, 0.3], [0.381, LOWER - 0.13], [BOARD.width / 2 - 0.15, UPPER - 0.13]]) {
      for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.24, 0.25, 14 * PITCH), black, side * x, y);
    }

    // The base has a hole for the chip
    const [side, end] = [(BASE.width - 1.7) / 2, (BASE.depth - 1.7) / 2];
    add(mergeGeometries([
      block(side, BASE.height, BASE.depth, -(BASE.width - side) / 2, 0, 0), block(side, BASE.height, BASE.depth, (BASE.width - side) / 2, 0, 0),
      block(1.7, BASE.height, end, 0, 0, -(BASE.depth - end) / 2), block(1.7, BASE.height, end, 0, 0, (BASE.depth - end) / 2),
      block(1.7, 0.2, 1.7, 0, -0.27, 0),
      ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => block(0.42, BASE.height - 0.1, 0.42, x * 0.64, 0, z * 0.64)),
    ]), black, 0, TOP + BASE.height / 2);
    add(contacts(), surface(0xe0b04a, 0.25, 0.95), 0, TOP + 0.42);

    this.lid = new THREE.Group();
    this.lid.position.set(...HINGE);
    this.lid.rotation.x = LID.open;
    this.group.add(this.lid);
    const middle = BASE.depth / 2 - 0.1;
    const bar = (width, depth, x, z) => block(width, LID.thickness, depth, x, LID.thickness / 2 + 0.02, middle + z);
    add(mergeGeometries([
      bar(0.65, 2.6, -0.92, 0), bar(0.65, 2.6, 0.92, 0), bar(1.2, 0.75, 0, -0.9), bar(1.2, 0.75, 0, 0.92),
      block(0.6, 0.35, 0.16, 0, -0.1, middle - 0.45), block(0.6, 0.35, 0.16, 0, -0.1, middle + 0.45),
      block(0.16, 0.35, 0.6, -0.45, -0.1, middle), block(0.16, 0.35, 0.6, 0.45, -0.1, middle),
    ]), black, 0, 0, 0, this.lid);
    add(new RoundedBoxGeometry(1.4, 0.95, 0.22, 2, 0.05), black, 0, 0.14, middle + 1.42, this.lid); // The latch
    const spring = Array.from({ length: 9 }, (_, i) => new THREE.TorusGeometry(0.13, 0.025, 8, 18).rotateY(Math.PI / 2).translate((i - 4) * 0.06, 0, 0));
    add(mergeGeometries(spring), tin, ...HINGE);

    this.seat = new THREE.Vector3(0, TOP + 0.44, 0);
    this.isClosed = false;
    this.goHome();
    this.jump();
  }

  /** The place on the desk when the adapter is not in Yaafr. */
  get home() {
    return { position: new THREE.Vector3(15.8, 0.45, 5.5), angle: 0.25 };
  }

  goHome() {
    this.moveTo(this.home.position, this.home.angle);
  }

  update(seconds) {
    super.update(seconds);
    this.lid.rotation.x += ((this.isClosed ? 0 : LID.open) - this.lid.rotation.x) * (1 - Math.exp(-LID.speed * seconds));
    this.glow.update();
    this.group.updateMatrixWorld(true);
  }

  /** What a TQFP-32 chip needs to know about its place. */
  get socket() {
    const position = this.group.localToWorld(this.seat.clone());
    const distanceTo = ({ x, z }) => Math.hypot(position.x - x, position.z - z);
    return { name: this.name, pins: QFP32, place: { position, angle: this.angle }, distanceTo };
  }
}
