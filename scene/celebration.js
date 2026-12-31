// The party and the parade at the end.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TUNE_SECONDS } from "./sound.js";
import { canvasTexture } from "./texture.js";

const CONFETTI = 380;
const COLORS = [0xff4d6d, 0xffd23f, 0x3bceac, 0x4d96ff, 0xb05cff, 0xff8a1a];
const LAST_CONFETTI_SECONDS = 5; // No new confetti at the end
const DIMMED = 0.25; // The normal light during the party
const COLORED_LIGHTS = [[-22, 26, 20], [10, 30, 34], [40, 26, 14]];
const DISCO = 3200;
const LAPS = 1.5;
const DESK = 0.15;
const GRAVE = [24.7, 0.13, 34];
const BEAT_RADIANS = Math.PI / 0.4286; // One hop for each beat of the tune
const HEART = [
  "................",
  "...##....##.....",
  "..####..####....",
  "..##########....",
  "...########.....",
  "....######......",
  ".....####.......",
  "......##........",
].join("");

function grave() {
  const group = new THREE.Group();
  const texture = canvasTexture(300, 360, (context) => {
    context.fillStyle = "#8d9095";
    context.fillRect(0, 0, 300, 360);
    context.fillStyle = "#2b2d30";
    context.textAlign = "center";
    context.font = "800 64px Georgia, serif";
    context.fillText("R.I.P.", 150, 110);
    context.font = "700 46px Georgia, serif";
    context.fillText("ATtiny13", 150, 190);
    context.font = "italic 30px Georgia, serif";
    context.fillText("Plus was minus", 150, 260);
  });
  texture.redraw();
  const add = (geometry, material, ...position) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(new RoundedBoxGeometry(3.2, 3.9, 0.7, 4, 0.3), new THREE.MeshStandardMaterial({ color: 0x8d9095, roughness: 0.9 }), 0, 1.9, 0);
  add(new THREE.PlaneGeometry(2.7, 3.2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }), 0, 1.95, 0.36);
  add(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 20), new THREE.MeshStandardMaterial({ color: 0xf6efdc, roughness: 0.6 }), 2.2, 0.55, 0.5);
  add(new THREE.SphereGeometry(0.17, 16, 12).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: 0xffb03a, toneMapped: false }), 2.2, 1.5, 0.5);
  group.position.set(...GRAVE);
  group.rotation.y = -0.2;
  return group;
}

export class Celebration {
  constructor(workbench) {
    this.workbench = workbench;
    this.isParty = this.isParade = false;
    this.seconds = 0;
    const { group } = workbench.duck;
    this.duckHome = { position: group.position.clone(), angle: group.rotation.y };
    this.path = new THREE.EllipseCurve(8, 28.6, 17, 4.6);
    this.createConfetti();
    this.discoLights = COLORED_LIGHTS.map((position) => {
      const light = new THREE.PointLight(0xffffff, 0, 90);
      light.position.set(...position);
      return light;
    });
  }

  createConfetti() {
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 0.55), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), CONFETTI);
    this.confetti.frustumCulled = false;
    const color = new THREE.Color();
    this.pieces = Array.from({ length: CONFETTI }, (_, i) => {
      this.confetti.setColorAt(i, color.set(COLORS[i % COLORS.length]));
      return { position: new THREE.Vector3(), rotation: new THREE.Euler(), speed: 11 + Math.random() * 8, spin: 2 + Math.random() * 5 };
    });
  }

  /** `chips` are the numbers of the chips that walk behind the duck. Returns a promise for the end. */
  start({ isParty, isParade, chips, hasGrave }) {
    const { workbench } = this;
    Object.assign(this, { isParty, isParade, chips, seconds: 0 });
    workbench.sound.tune();
    if (isParade && hasGrave) this.showGrave();
    if (isParty) {
      for (const piece of this.pieces) this.drop(piece, 25 + Math.random() * 50);
      workbench.scene.add(this.confetti, ...this.discoLights);
      workbench.scope.showSmiley();
      this.setLight(DIMMED);
    }
    return new Promise((resolve) => { this.resolve = resolve; });
  }

  showGrave() {
    if (this.grave) return;
    this.grave = grave();
    this.workbench.scene.add(this.grave);
  }

  stop() {
    const { workbench } = this;
    if (this.isParty) {
      workbench.scene.remove(this.confetti, ...this.discoLights);
      workbench.scope.show(workbench.scope.columns);
      workbench.boards.matrix.clear();
      this.setLight(1);
    }
    if (this.isParade) {
      for (const index of this.chips) {
        workbench.items[index].group.rotation.z = 0;
        workbench.settle(index);
      }
    }
    this.isParty = this.isParade = false;
    this.resolve();
  }

  setLight(part) {
    const { lights, scene } = this.workbench;
    this.normalLight ??= { lights: lights.map(({ intensity }) => intensity), environment: scene.environmentIntensity };
    lights.forEach((light, i) => { if (light.isLight) light.intensity = this.normalLight.lights[i] * part; });
    scene.environmentIntensity = this.normalLight.environment * part;
  }

  drop(piece, height) {
    piece.position.set(-32 + Math.random() * 80, height, -4 + Math.random() * 44);
    piece.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  }

  update(seconds) {
    if (this.isParty || this.isParade) {
      this.seconds += seconds;
      this.workbench.shadowSeconds = 1;
      if (this.isParty) this.updateParty(seconds);
      if (this.isParade) this.updateParade();
      if (this.seconds > TUNE_SECONDS) this.stop();
    }
    this.updateDuck(seconds);
  }

  updateParty(seconds) {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    this.pieces.forEach((piece, i) => {
      const { position, rotation, speed, spin } = piece;
      if (position.y > DESK + 0.1) {
        position.y = Math.max(DESK + 0.05, position.y - speed * seconds);
        position.x += Math.sin(this.seconds * 2 + i) * 2.5 * seconds;
        rotation.x += spin * seconds;
        rotation.y += spin * 0.6 * seconds;
      } else if (this.seconds < TUNE_SECONDS - LAST_CONFETTI_SECONDS && Math.random() < seconds * 0.7) this.drop(piece, 60);
      else rotation.x = Math.PI / 2; // It lies on the desk
      this.confetti.setMatrixAt(i, matrix.compose(position, quaternion.setFromEuler(rotation), scale));
    });
    this.confetti.instanceMatrix.needsUpdate = true;
    this.discoLights.forEach((light, i) => {
      light.color.setHSL((this.seconds * 0.12 + i / 3) % 1, 1, 0.55);
      light.intensity = DISCO;
    });
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(this.seconds * BEAT_RADIANS / 2));
    this.workbench.boards.matrix.setLevels(Float32Array.from(HEART, (dot) => (dot === "#" ? pulse : 0)));
  }

  /** The place and direction on the path. Number 0 is the duck. */
  pathAt(number) {
    const part = (this.seconds / TUNE_SECONDS) * LAPS - number / (this.chips.length + 1.6) - (number > 0 ? 0.04 : 0);
    const { x, y: z } = this.path.getPointAt(((part % 1) + 1) % 1);
    const direction = this.path.getTangentAt(((part % 1) + 1) % 1);
    return { x, z, angle: Math.atan2(direction.x, direction.y), hop: Math.abs(Math.sin(this.seconds * BEAT_RADIANS + number)) };
  }

  updateParade() {
    const { items, grabbed } = this.workbench;
    this.chips.forEach((index, i) => {
      if (grabbed?.item === index) return;
      const item = items[index];
      const { x, z, angle, hop } = this.pathAt(i + 1);
      const turn = Math.round((item.angle - angle) / (2 * Math.PI)) * 2 * Math.PI; // The shortest way
      item.moveTo(new THREE.Vector3(x, DESK + item.standHeight + hop * 0.7, z), angle + turn);
      item.group.rotation.z = Math.sin(this.seconds * BEAT_RADIANS + i) * 0.12;
    });
  }

  updateDuck(seconds) {
    const { group } = this.workbench.duck;
    const step = 1 - Math.exp(-7 * seconds);
    let { x, y, z } = this.duckHome.position;
    let angle = this.duckHome.angle;
    if (this.isParade) {
      const place = this.pathAt(0);
      [x, y, z, angle] = [place.x, DESK + place.hop, place.z, place.angle];
    } else if (this.isParty) {
      y += Math.abs(Math.sin(this.seconds * BEAT_RADIANS)) * 1.4;
      angle += Math.sin(this.seconds * BEAT_RADIANS / 2) * 0.8;
    }
    angle += Math.round((group.rotation.y - angle) / (2 * Math.PI)) * 2 * Math.PI;
    group.position.lerp(new THREE.Vector3(x, y, z), step);
    group.rotation.y += (angle - group.rotation.y) * step;
  }
}
