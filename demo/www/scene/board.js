// A circuit board: a picture of the board with the KiCad models of its parts.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const THICKNESS = 0.16;
const CENTIMETRES = 100; // The models are in metres
const STANDOFF = 0.9;

/** One mesh for each material, so that the graphics card draws the parts quickly. */
function mergeParts(model, skip) {
  const groups = new Map();
  model.updateMatrixWorld(true);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    for (let object = mesh; object; object = object.parent) if (skip.includes(object.name)) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) if (!["position", "normal"].includes(name)) geometry.deleteAttribute(name);
    geometry.applyMatrix4(mesh.matrixWorld);
    const key = mesh.material.name;
    if (!groups.has(key)) groups.set(key, { material: mesh.material, geometries: [] });
    groups.get(key).geometries.push(geometry);
  });
  return [...groups.values()].map(({ material, geometries }) => {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.material.roughness = 0.45;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
}

function standoffs(width, depth) {
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.9 });
  return [[0.5, 0.5], [width - 0.5, 0.5], [0.5, depth - 0.5], [width - 0.5, depth - 0.5]].map(([x, z]) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, STANDOFF, 6), brass);
    mesh.position.set(x, -STANDOFF / 2, z);
    mesh.castShadow = true;
    return mesh;
  });
}

/**
 * Makes a board on standoffs. The origin is the top left corner of the board, at its bottom side.
 * `origin` is the origin of the model on the board, and `skip` has the parts that are not needed.
 */
export async function loadBoard({ name, width, depth, color, origin = 0, skip = [], position: [x, z] }) {
  const [model, texture] = await Promise.all([
    new GLTFLoader().loadAsync(`assets/${name}.glb`),
    new THREE.TextureLoader().loadAsync(`assets/${name}.webp`),
  ]);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  const edge = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const print = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.42 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, THICKNESS, depth), [edge, edge, print, edge, edge, edge]);
  board.position.set(width / 2, THICKNESS / 2, depth / 2);
  board.castShadow = board.receiveShadow = true;

  const parts = new THREE.Group();
  parts.scale.setScalar(CENTIMETRES);
  parts.position.set(origin, 0, origin);
  parts.add(...mergeParts(model.scene, skip));

  const group = new THREE.Group();
  group.position.set(x, STANDOFF + 0.13, z);
  group.add(board, parts, ...standoffs(width, depth));
  return group;
}
