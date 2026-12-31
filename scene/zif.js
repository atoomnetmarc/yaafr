// The sockets with a lever, as on the photo of Yaafr.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PITCH, rowDistance } from "./chip.js";
import { Glow } from "./glow.js";
import { canvasTexture } from "./texture.js";

const HEIGHT = 1.15;
const OPEN = 0.15; // Angle of the lever
const CLOSED = -1.45;
const LEVER_SPEED = 14; // 1/s
const TEAL = "#1fae9f";
const STICKER = { width: 0.95, height: 0.52 };

function stickerTexture(name) {
  const texture = canvasTexture(190, 104, (context) => {
    context.fillStyle = "#f7f5ec";
    context.fillRect(0, 0, 190, 104);
    context.fillStyle = "#1b1c1f";
    context.font = "800 84px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(name, 95, 82);
  });
  texture.redraw();
  return texture;
}

function topTexture(socket, width, depth) {
  const scale = 64;
  const texture = canvasTexture(width * scale, depth * scale, (context) => {
    context.scale(scale, scale);
    context.fillStyle = TEAL;
    context.fillRect(0, 0, width, depth);
    const middle = socket.x - socket.left;
    const half = rowDistance(socket.contacts) / 2;
    const first = socket.pin1 - socket.top;
    const length = (socket.contacts / 2 - 1) * PITCH;
    context.fillStyle = "#178a7f";
    context.fillRect(middle - half + 0.24, first - 0.25, half * 2 - 0.48, length + 0.5);
    context.fillStyle = "#0b2f2c";
    for (let row = 0; row < socket.contacts / 2; row++) {
      for (const side of [-1, 1]) context.fillRect(middle + side * half - 0.17, first + row * PITCH - 0.075, 0.34, 0.15);
    }
    for (const y of [0.42, depth - 0.42]) {
      const screw = context.createLinearGradient(middle - 0.2, y - 0.2, middle + 0.2, y + 0.2);
      screw.addColorStop(0, "#f2f2ee");
      screw.addColorStop(1, "#77796f");
      context.fillStyle = screw;
      context.beginPath();
      context.arc(middle, y, 0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#4a4b45";
      context.fillRect(middle - 0.15, y - 0.03, 0.3, 0.06);
      context.fillRect(middle - 0.03, y - 0.15, 0.06, 0.3);
    }
  });
  texture.redraw();
  return texture;
}

export class ZifSocket {
  /**
   * All positions are in centimetres on the board. `contacts` is the number of contacts and `pins` is the size
   * of the chips for this socket, which start at contact 1.
   */
  constructor(socket, boardHeight) {
    const { left, right, top, bottom, x, pin1, pins } = socket;
    const [width, depth] = [right - left, bottom - top];
    this.name = socket.name;
    this.pins = pins;
    this.group = new THREE.Group();
    const teal = new THREE.MeshStandardMaterial({ color: TEAL, roughness: 0.42 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(width, HEIGHT, depth, 3, 0.1), teal);
    body.position.set((left + right) / 2, boardHeight + HEIGHT / 2, (top + bottom) / 2);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.16, depth - 0.16),
      new THREE.MeshStandardMaterial({ map: topTexture(socket, width, depth), roughness: 0.42 }),
    );
    print.rotation.x = -Math.PI / 2;
    print.position.copy(body.position).setY(boardHeight + HEIGHT + 0.003);

    const sticker = new THREE.Mesh(
      new THREE.PlaneGeometry(STICKER.width, STICKER.height),
      new THREE.MeshStandardMaterial({ map: stickerTexture(socket.name), roughness: 0.8 }),
    );
    sticker.position.set((left + right) / 2, boardHeight + HEIGHT - 0.12 - STICKER.height / 2, bottom + 0.004);
    this.glow = new Glow([teal, print.material]);

    this.lever = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc3, roughness: 0.3, metalness: 0.9 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 12), steel);
    rod.position.y = 0.75;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), teal);
    ball.position.y = 1.6;
    this.lever.add(rod, ball);
    this.lever.position.set(left + 0.12, boardHeight + HEIGHT - 0.25, top + 0.2);
    this.angle = this.lever.rotation.x = OPEN;
    this.isClosed = false;

    this.group.add(body, print, sticker, this.lever);
    for (const mesh of [body, rod, ball]) mesh.castShadow = mesh.receiveShadow = true;
    this.seat = new THREE.Vector3(x, boardHeight + HEIGHT + 0.03, pin1 + ((pins / 2 - 1) / 2) * PITCH);
  }

  /** The place of a chip in the world. */
  get place() {
    return { position: this.group.localToWorld(this.seat.clone()), angle: 0 };
  }

  /** The distance from a point to the socket, in centimetres. */
  distanceTo({ x, z }) {
    const { position } = this.place;
    return Math.hypot(position.x - x, position.z - z);
  }

  update(seconds) {
    this.angle += ((this.isClosed ? CLOSED : OPEN) - this.angle) * (1 - Math.exp(-LEVER_SPEED * seconds));
    this.lever.rotation.x = this.angle;
    this.glow.update();
  }
}
