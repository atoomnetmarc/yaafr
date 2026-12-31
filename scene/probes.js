// The cables from the oscilloscope to header J2 of Yaafr: BNC plugs on one side, Dupont plugs on the other side.

import * as THREE from "three";
import { THICKNESS } from "./board.js";
import { Cable } from "./cable.js";
import { PITCH } from "./chip.js";
import { CHANNELS, connectorPosition } from "./oscilloscope.js";

const HEADER = { x: 6.35, pin1: 6.477, top: THICKNESS + 0.85 }; // On the board
// Where a wire leaves its BNC plug. The ground wire comes out of the side of the first plug.
const EXIT = [[0, 0, 2.5], [0, -1.2, 3.8]];
const GROUND = { pin: 9, color: 0x17181a, exit: [[-0.3, 0, 1.9], [-1.1, -0.5, 2.3], [-1.3, -1.6, 3.6]] };
const HOUSING = 1.4; // Length of a Dupont plug
const SPACING = 0.24;

const surface = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const steel = surface(0xc9ccd1, 0.25, 0.9);

function bncPlug(color) {
  const group = new THREE.Group();
  const add = (radius, length, z, material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24).rotateX(Math.PI / 2), material);
    mesh.position.z = z;
    mesh.castShadow = true;
    group.add(mesh);
  };
  add(0.62, 1.1, 0.55, steel);
  add(0.5, 0.35, 1.25, steel);
  add(0.36, 1.2, 1.95, surface(0x17181a, 0.6));
  add(0.38, 0.2, 2.2, surface(color, 0.5));
  return group;
}

/** Connects the channels of the oscilloscope and one ground wire. Returns the meshes of the cables. */
export function connectProbes(scope, rescuer) {
  const starts = CHANNELS.map(({ color }, channel) => {
    const plug = bncPlug(color);
    plug.position.copy(connectorPosition(channel));
    scope.group.add(plug);
    return plug;
  });
  scope.group.updateMatrixWorld(true);
  rescuer.group.updateMatrixWorld(true);

  const wires = [{ ...GROUND, plug: starts[0] }, ...CHANNELS.map(({ pin, color }, channel) => ({ pin, color, exit: EXIT, plug: starts[channel] }))];
  return wires.map(({ pin, color, exit, plug }, i) => {
    const side = (i - 2) * SPACING;
    const z = HEADER.pin1 - (pin - 1) * PITCH;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.245, HOUSING, 0.245), surface(0x17181a, 0.5));
    housing.position.set(HEADER.x, HEADER.top + HOUSING / 2, z);
    housing.castShadow = true;
    rescuer.group.add(housing);

    const cable = new Cable(0.085, color);
    const end = rescuer.group.localToWorld(new THREE.Vector3(HEADER.x, HEADER.top + HOUSING, z));
    const at = (x, y, depth) => new THREE.Vector3(x, y, depth);
    cable.lay([
      ...exit.map((point) => plug.localToWorld(at(...point))),
      at(28 + side, 0.6, 4.6 + side), at(20, 0.6, 9.4 + side), at(12, 0.3, 10.2 + side), at(4.5 + side, 0.3, 10.4 + side),
      at(1.6 + side, 3, 10.9), at(end.x + side * 1.3, 5.4 + i * 0.1, end.z - 2), at(end.x + side * 0.4, end.y + 1, end.z - 0.2), end,
    ]);
    return cable.mesh;
  });
}
