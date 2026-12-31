// The rubber duck, for rubber duck debugging.

import * as THREE from "three";

const SQUEEZE_SECONDS = 0.45;

export class Duck {
  constructor() {
    this.group = new THREE.Group();
    this.squeezed = SQUEEZE_SECONDS;
    const rubber = new THREE.MeshPhysicalMaterial({ color: 0xffc91f, roughness: 0.35, clearcoat: 0.5 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf0691e, roughness: 0.4 });
    const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15 });
    const add = (radius, scale, position, material) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), material);
      mesh.scale.set(...scale);
      mesh.position.set(...position);
      mesh.castShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    add(2, [0.95, 0.72, 1.25], [0, 1.35, 0], rubber);
    add(1.3, [1, 1, 1], [0, 3.5, 1.1], rubber);
    add(0.9, [0.8, 0.6, 1], [0, 2.1, -2.3], rubber).rotation.x = 0.6;
    for (const side of [-1, 1]) {
      add(1.1, [0.35, 0.6, 1], [side * 1.75, 1.7, -0.3], rubber).rotation.x = 0.25;
      add(0.2, [1, 1, 1], [side * 0.62, 3.85, 2.1], black);
    }
    add(0.62, [1, 0.28, 1], [0, 3.36, 2.45], orange);
    add(0.55, [1, 0.24, 0.9], [0, 3.16, 2.35], orange);
    this.group.position.set(9, 0.13, 5);
    this.group.rotation.y = -0.45;
  }

  /** The reward for a visitor who saw all endings. */
  crown() {
    if (this.hasCrown) return;
    this.hasCrown = true;
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.2, metalness: 1, side: THREE.DoubleSide });
    const crown = new THREE.Group();
    crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.68, 0.45, 32, 1, true), gold));
    for (let i = 0; i < 6; i++) {
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 12), gold);
      const angle = (i / 6) * Math.PI * 2;
      point.position.set(Math.cos(angle) * 0.7, 0.45, Math.sin(angle) * 0.7);
      crown.add(point);
    }
    crown.position.set(0, 4.75, 0.95);
    crown.rotation.x = -0.12;
    this.group.add(crown);
  }

  squeeze() {
    this.squeezed = 0;
  }

  update(seconds) {
    this.squeezed = Math.min(SQUEEZE_SECONDS, this.squeezed + seconds);
    const progress = this.squeezed / SQUEEZE_SECONDS;
    const press = Math.sin(progress * Math.PI * 3) * (1 - progress) * 0.28;
    this.group.scale.set(1 + press * 0.6, 1 - press, 1 + press * 0.6);
  }
}
