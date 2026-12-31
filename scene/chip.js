// The chips, and the cards of the patients.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasTexture } from "./texture.js";

export const PITCH = 0.254;
export const QFP32 = "QFP32";
const HEIGHT = 0.33;
const LEG = 0.32; // Below the body
const SPEED = 9; // 1/s
const SMALL = { size: 0.7, height: 0.1 };
const CARD = { width: 5.7, depth: 6 };
const HANDWRITING = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Neue", "Comic Sans MS", cursive';

export const rowDistance = (pins) => (pins === 40 ? 1.524 : 0.762);

const tin = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.3, metalness: 0.9 });

function legs(pins) {
  const half = rowDistance(pins) / 2;
  const parts = [];
  for (let row = 0; row < pins / 2; row++) {
    const z = (row - (pins / 2 - 1) / 2) * PITCH;
    for (const side of [-1, 1]) {
      parts.push(new THREE.BoxGeometry(0.1, 0.025, 0.14).translate(side * (half - 0.05), HEIGHT * 0.45, z));
      parts.push(new THREE.BoxGeometry(0.025, HEIGHT * 0.45 + 0.1, 0.14).translate(side * half, HEIGHT * 0.225 - 0.05, z));
      parts.push(new THREE.BoxGeometry(0.025, LEG - 0.1, 0.05).translate(side * half, -0.1 - (LEG - 0.1) / 2, z));
    }
  }
  return new THREE.Mesh(mergeGeometries(parts), tin);
}

/** The text on the chip. It reads from pin 1 along the chip. */
function printTexture(name, width, length, scale = 150) {
  return canvasTexture(length * scale, width * scale, (context, isBurnt) => {
    const [w, h] = [length * scale, width * scale];
    context.fillStyle = "#1d1e20";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#101113";
    context.beginPath();
    context.arc(0, h / 2, 14, 0, Math.PI * 2);
    context.arc(20, h - 18, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#c9c9c4";
    context.textAlign = "center";
    const size = Math.min(h * 0.34, w / name.length * 1.35, 40);
    context.font = `600 ${size}px system-ui, sans-serif`;
    context.fillText(name, w / 2 + 6, h * 0.48);
    context.font = `500 ${size * 0.62}px system-ui, sans-serif`;
    context.fillText("AVR  2104", w / 2 + 6, h * 0.8);
    if (!isBurnt) return;
    const burn = context.createRadialGradient(w * 0.55, h * 0.45, 2, w * 0.55, h * 0.45, h * 0.6);
    burn.addColorStop(0, "#e8b27a");
    burn.addColorStop(0.12, "#5a3a22");
    burn.addColorStop(0.5, "#070504ee");
    burn.addColorStop(1, "#07050400");
    context.fillStyle = burn;
    context.fillRect(0, 0, w, h);
  });
}

/** An object that moves to a place on the desk. */
export class Item {
  constructor() {
    this.group = new THREE.Group();
    this.target = { position: new THREE.Vector3(), angle: 0 };
    this.angle = 0;
  }

  moveTo(position, angle) {
    this.target.position.copy(position);
    this.target.angle = angle;
  }

  jump() {
    this.group.position.copy(this.target.position);
    this.angle = this.group.rotation.y = this.target.angle;
  }

  update(seconds) {
    const { position } = this.group;
    const { position: goal, angle } = this.target;
    const step = 1 - Math.exp(-SPEED * seconds);
    const distance = Math.hypot(goal.x - position.x, goal.z - position.z);
    const height = goal.y + Math.min(3, distance * 0.7); // Over the other parts
    position.x += (goal.x - position.x) * step;
    position.z += (goal.z - position.z) * step;
    position.y += (height - position.y) * Math.min(1, step * 1.6);
    this.angle += (angle - this.angle) * step;
    this.group.rotation.y = this.angle;
  }
}

/** A chip in a DIP housing. */
export class Chip extends Item {
  /** The origin of the group is the middle of the bottom of the body. Pin 1 is at the back on the left. */
  constructor(device, pins) {
    super();
    this.standHeight = LEG;
    this.pins = pins;
    this.length = (pins / 2) * PITCH + 0.02;
    const width = rowDistance(pins) - 0.13;
    this.print = printTexture(device, width, this.length);
    this.print.redraw(false);
    const black = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, HEIGHT, this.length), black);
    body.position.y = HEIGHT / 2;
    const top = new THREE.Mesh(
      new THREE.PlaneGeometry(this.length, width),
      new THREE.MeshStandardMaterial({ map: this.print, roughness: 0.55 }),
    );
    top.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    top.position.y = HEIGHT + 0.002;
    // A larger area, because a finger is larger than a chip
    const touch = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, HEIGHT + 0.6, this.length + 0.4));
    touch.material.visible = false;
    touch.position.y = HEIGHT / 2;
    this.legs = legs(pins);
    this.group.add(body, top, this.legs, touch);
    for (const mesh of [body, this.legs]) mesh.castShadow = mesh.receiveShadow = true;
  }
}

/** A chip in a TQFP-32 housing. */
export class SmallChip extends Item {
  constructor(device) {
    super();
    this.pins = QFP32;
    this.standHeight = 0.03;
    this.length = SMALL.size;
    this.print = printTexture(device, SMALL.size, SMALL.size, 420);
    this.print.redraw(false);
    const black = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.6 });
    const print = new THREE.MeshStandardMaterial({ map: this.print, roughness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(SMALL.size, SMALL.height, SMALL.size), [black, black, print, black, black, black]);
    body.position.y = SMALL.height / 2;
    body.rotation.y = -Math.PI / 2;
    const parts = [];
    for (let i = 0; i < 8; i++) {
      const side = (i - 3.5) * 0.08;
      for (const end of [-1, 1]) {
        parts.push(new THREE.BoxGeometry(0.036, 0.02, 0.1).translate(side, 0, end * (SMALL.size / 2 + 0.05)));
        parts.push(new THREE.BoxGeometry(0.1, 0.02, 0.036).translate(end * (SMALL.size / 2 + 0.05), 0, side));
      }
    }
    const touch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4));
    touch.material.visible = false;
    this.group.add(body, new THREE.Mesh(mergeGeometries(parts), tin), touch);
    body.castShadow = true;
  }
}

/** The paper card of a patient, with a note of the owner and later a stamp. */
export class Card {
  constructor({ device, note }, number, [x, z], angle) {
    this.texture = canvasTexture(684, 720, (context, stamp) => {
      context.fillStyle = "#f4efdf";
      context.fillRect(0, 0, 684, 720);
      context.fillStyle = "#c8453a";
      context.fillRect(0, 0, 684, 74);
      context.fillStyle = "#fff";
      context.font = "700 38px system-ui, sans-serif";
      context.fillText(`PATIENT ${number}`, 26, 51);
      context.textAlign = "right";
      context.fillText(device, 658, 51);
      context.textAlign = "left";
      context.strokeStyle = "#c9c0a4";
      context.lineWidth = 2;
      for (const y of [488, 564, 640]) context.strokeRect(30, y, 624, 0);
      context.fillStyle = "#25418f";
      context.font = `600 47px ${HANDWRITING}`;
      note.forEach((line, i) => context.fillText(line, 34, 476 + i * 76, 616));
      if (stamp) this.drawStamp(context, stamp);
    });
    this.texture.redraw();
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD.width, CARD.depth),
      new THREE.MeshStandardMaterial({ map: this.texture, roughness: 0.9 }),
    );
    this.mesh.rotation.set(-Math.PI / 2, 0, angle);
    this.mesh.position.set(x, 0.15, z);
    this.mesh.receiveShadow = true;
    this.angle = angle;
  }

  drawStamp(context, { text, color }) {
    context.save();
    context.translate(342, 545);
    context.rotate(-0.16);
    context.globalAlpha = 0.85;
    context.strokeStyle = context.fillStyle = color;
    context.lineWidth = 10;
    context.textAlign = "center";
    context.font = "800 92px system-ui, sans-serif";
    context.strokeRect(-280, -80, 560, 128);
    context.fillText(text, 0, 20, 530);
    context.restore();
  }

  /** Without a text, the card has no stamp. */
  stamp(text, color) {
    this.texture.redraw(text && { text, color });
  }

  /** The place of a chip on the card. */
  placeOf({ standHeight }) {
    const position = new THREE.Vector3(0, 0, -0.75).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.angle);
    position.add(this.mesh.position).y += standHeight + 0.02;
    return { position, angle: this.angle + Math.PI / 2 };
  }
}
