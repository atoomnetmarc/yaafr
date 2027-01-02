// The workbench: puts the parts together, handles the pointer and draws the scene.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import { Adapter } from "./adapter.js";
import { BrokenYaafr } from "./broken-yaafr.js";
import { Celebration } from "./celebration.js";
import { Card, Chip, QFP32, SmallChip } from "./chip.js";
import { DemoBoard } from "./demo-boards.js";
import { createDesk, createLights } from "./desk.js";
import { Duck } from "./duck.js";
import { Laptop } from "./laptop.js";
import { Oscilloscope } from "./oscilloscope.js";
import { PowerSupply } from "./power-supply.js";
import { connectProbes } from "./probes.js";
import { Rescuer } from "./rescuer.js";
import { Room } from "./room.js";
import { Smoke } from "./smoke.js";
import { Sound } from "./sound.js";

const FIELD_OF_VIEW = 32;
const DESIGN_ASPECT = 1.5; // A narrower window puts the camera further away
const FLIGHT_SECONDS = 1.6;
const DRAG_PIXELS = 6;
const DRAG_HEIGHT = 3.4;
const SNAP_DISTANCE = 1.6; // Around a socket or a demo board
const HOVER_HEIGHT = 0.6; // Above the socket
const HOME = "home"; // The card of a chip, or the place of the adapter on the desk
const ADAPTER = "adapter";
const ADAPTER_SOCKET = "X3";
const HIGHLIGHT_SECONDS = 9;
const RIDE_DISTANCE = 0.3; // From here a chip moves together with the adapter
const SHADOW_SECONDS = 1.5; // Objects do not move longer than this after an action

const CARDS_PER_ROW = 5;
const CARD_ANGLES = [0.05, -0.04, 0.02, -0.06, 0.03, -0.03, 0.05];

const VIEWS = {
  yaafr: { target: [-1, 2, 18], camera: [1, 46, 77], aspect: 1.6 }, // With the scope and a part of the laptop,
  patients: { target: [6.8, 0, 29.3], camera: [6.8, 32, 45], aspect: 1.75 },
  supply: { target: [-2, 5, -9], camera: [0, 14, 21] },
  scope: { target: [23, 6.5, -4], camera: [17, 23, 36] },
  boards: { target: [28, 0, 19], camera: [28, 32, 42] },
  desk: { target: [2, 11, 3], camera: [17, 38, 115] },
};

export class Workbench {
  /**
   * @param {HTMLElement} stage
   * @param {HTMLElement} page the terminal on the laptop
   * @param {object[]} patients from patients.js
   * @param {object} on functions for the events: moved(index, from, to), plug(board), knob(board), serial(isOn), start(isPressed),
   *   erase(isAllowed), mode(isHvsp), button(board, index, isPressed), duck() and laptop()
   */
  static async load(stage, page, patients, on) {
    const laptop = new Laptop(page);
    laptop.group.updateMatrixWorld(true);
    const usb = { position: laptop.group.localToWorld(new THREE.Vector3(18, 0.75, 3)), quaternion: laptop.group.quaternion };
    const [rescuer, matrix, players] = await Promise.all([
      Rescuer.load(usb), DemoBoard.load("matrix", [21.4, 12]), DemoBoard.load("players", [32.6, 12]),
    ]);
    return new Workbench(stage, { laptop, rescuer, boards: { matrix, players } }, patients, on);
  }

  constructor(stage, parts, patients, on) {
    Object.assign(this, { stage, on }, parts);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2b3136);
    this.camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 400);
    this.pageScene = new THREE.Scene();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Timer();
    this.message = "YAAFR";
    this.alarmSeconds = 0;
    this.smoking = [];
    this.highlight = { seconds: 0 }; // An item or a control that lights up for some time
    this.attention = null; // A control that lights up until this changes
    this.shadowSeconds = SHADOW_SECONDS;

    this.sound = new Sound();
    this.laptop.sound = this.sound;
    this.laptop.onChange = () => { this.shadowSeconds = SHADOW_SECONDS; };
    this.smoke = new Smoke();
    this.room = new Room();
    this.scope = new Oscilloscope();
    this.supply = new PowerSupply();
    this.powered = { yaafr: this.rescuer, ...this.boards };
    this.duck = new Duck();
    this.desk = createDesk();
    this.brokenYaafr = new BrokenYaafr();
    this.lights = createLights();
    this.cards = patients.map((patient, i) => patient.isYaafr ? this.brokenYaafr : new Card(patient, i + 1, [-6 + (i % CARDS_PER_ROW) * 6.3, 25 + Math.floor(i / CARDS_PER_ROW) * 6.6 + (i % 2) * 0.4], CARD_ANGLES[i % CARD_ANGLES.length]));
    this.chips = patients.map(({ device, pins }) => (pins === QFP32 ? new SmallChip(device) : new Chip(device, pins)));
    this.adapter = new Adapter();
    this.items = [...this.chips, this.adapter];
    this.places = this.items.map(() => HOME);
    this.demoSockets = patients.map(({ demoBoard }) => demoBoard);
    this.cured = new Set(); // The numbers of the chips that can go to a demo board
    this.homeSockets = [...patients.map(({ socket }) => socket), ADAPTER_SOCKET];
    this.scene.add(
      this.desk, ...this.lights, this.laptop.group, this.rescuer.group, this.rescuer.adapter, ...this.rescuer.cables, this.boards.matrix.plug.cable.mesh, this.boards.players.plug.cable.mesh,
      this.boards.matrix.group, this.boards.players.group, this.scope.group, this.supply.group, ...this.supply.wires, this.duck.group, this.room.group, this.smoke.points,
      ...connectProbes(this.scope, this.rescuer), ...this.cards.map(({ mesh }) => mesh), ...this.items.map(({ group }) => group),
    );
    this.pageScene.add(this.laptop.page);
    this.scene.updateMatrixWorld(true);
    this.chips.forEach((chip, i) => {
      this.settle(i);
      chip.jump();
    });

    this.celebration = new Celebration(this);
    this.createTools();
    this.createRenderers();
    this.createControls();
    new ResizeObserver(() => this.resize()).observe(stage);
    this.resize();
    this.jumpTo("yaafr");
  }

  createRenderers() {
    this.pageRenderer = new CSS3DRenderer();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.stage.append(this.pageRenderer.domElement, this.renderer.domElement);
    const generator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.38;
  }

  createControls() {
    const canvas = this.renderer.domElement;
    // Before OrbitControls, so that a grabbed object stops the camera
    canvas.addEventListener("pointerdown", (event) => this.onDown(event));
    canvas.addEventListener("mousedown", (event) => { if (this.grabbed?.isLaptopControl) event.preventDefault(); }); // The terminal keeps the focus
    canvas.addEventListener("pointermove", (event) => this.onMove(event));
    canvas.addEventListener("pointerup", (event) => this.onUp(event));
    canvas.addEventListener("pointercancel", (event) => this.onUp(event));
    for (const type of ["pointerdown", "pointermove"]) {
      this.pageRenderer.domElement.addEventListener(type, ({ target }) => {
        if (!target.closest(".browser")) this.usePage(false);
      });
    }

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      enableDamping: true, minDistance: 9, maxDistance: 190, maxPolarAngle: Math.PI * 0.485, zoomToCursor: true,
    });
    this.controls.addEventListener("start", () => { this.flight = null; });
  }

  /** Gives the pointer to the page on the laptop, or to the scene. */
  usePage(use) {
    this.renderer.domElement.style.pointerEvents = use ? "none" : "auto";
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.stage;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.pageRenderer.setSize(width, height);
  }

  // Camera

  viewOf(name) {
    const halfAngle = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    if (name === "laptop") {
      const { center, normal, width, height } = this.laptop.view;
      const distance = (Math.max(height, width / this.camera.aspect) / 2 / halfAngle) * 1.32;
      const middle = center.clone();
      middle.y -= height * 0.07; // Room for the buttons
      return { target: middle.clone().addScaledVector(normal, 0.1), camera: middle.addScaledVector(normal, distance) };
    }
    const { target, camera } = name === "keyboard" ? this.laptop.keyboardView
      : { target: new THREE.Vector3(...VIEWS[name].target), camera: new THREE.Vector3(...VIEWS[name].camera) };
    const offset = camera.sub(target);
    offset.multiplyScalar(Math.max(1, (VIEWS[name]?.aspect ?? DESIGN_ASPECT) / this.camera.aspect));
    return { target, camera: target.clone().add(offset) };
  }

  jumpTo(name) {
    const view = this.viewOf(name);
    this.camera.position.copy(view.camera);
    this.controls.target.copy(view.target);
  }

  /** Only call this for an action of the visitor that asks for another view. */
  flyTo(name) {
    this.usePage(false);
    this.flight = {
      name,
      from: { camera: this.camera.position.clone(), target: this.controls.target.clone() },
      to: this.viewOf(name),
      progress: 0,
    };
  }

  updateFlight(seconds) {
    if (!this.flight) return;
    const { from, to } = this.flight;
    this.flight.progress = Math.min(1, this.flight.progress + seconds / FLIGHT_SECONDS);
    const eased = THREE.MathUtils.smootherstep(this.flight.progress, 0, 1);
    this.camera.position.lerpVectors(from.camera, to.camera, eased);
    this.controls.target.lerpVectors(from.target, to.target, eased);
    if (this.flight.progress < 1) return;
    if (this.flight.name === "laptop") this.usePage(true); // A finger does not move over the screen first
    this.flight = null;
  }

  // Tools: the objects that react to the pointer

  createTools() {
    const { rescuer, boards } = this;
    const toggle = (slider, event) => () => {
      slider.isOn = !slider.isOn;
      this.sound.click();
      event(slider.isOn);
    };
    const push = (press) => ({
      down: () => {
        this.sound.click();
        press(true);
      },
      up: () => press(false),
    });
    const button = (board, index) => push((isPressed) => {
      board.press(index, isPressed);
      this.on.button(board.kind, index, isPressed);
    });
    const tools = [
      ...this.items.map((item, index) => [item.group, { item: index }]),
      [rescuer.startButton, push((isPressed) => {
        rescuer.pressStart(isPressed);
        this.highlight.seconds = 0;
        this.on.start(isPressed);
      })],
      [rescuer.eraseSwitch.group, { down: toggle(rescuer.eraseSwitch.slider, (isPreserve) => this.on.erase(!isPreserve)) }],
      [rescuer.modeSwitch.group, { down: toggle(rescuer.modeSwitch.slider, (isHvsp) => this.on.mode(isHvsp)) }],
      ...Object.entries(this.powered).map(([name, { plug }]) => [plug.group, { down: toggle(plug.slider, () => this.on.plug(name)) }]),
      ...Object.entries(this.supply.outputs).map(([name, output]) => [output.knob, {
        down: () => this.on.knob(name),
        turn: (pixels) => {
          output.turn(pixels);
          this.on.knob(name);
        },
      }]),
      ...this.cards.map(({ mesh }, index) => [mesh, { item: index }]),
      [rescuer.serialPlug, { down: toggle(rescuer.serial, (isOn) => this.on.serial(isOn)) }],
      [boards.matrix.buttons[0], button(boards.matrix, 0)],
      ...boards.players.buttons.map((cap, index) => [cap, button(boards.players, index)]),
      [this.duck.group, { down: () => {
        this.duck.squeeze();
        this.sound.squeak();
        this.on.duck();
      } }],
      [this.supply.group, { down: () => this.flyTo("supply") }],
      [this.scope.group, { down: () => this.flyTo("scope") }],
      [this.laptop.group, { isLaptop: true }],
    ];
    for (const [object, tool] of tools) object.userData.tool = tool;
    this.toolObjects = tools.map(([object]) => object);
  }

  aim(event) {
    const { left, top, width, height } = this.stage.getBoundingClientRect();
    this.pointer.set(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2);
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  /** The first tool under the pointer. */
  toolAt(event) {
    this.aim(event);
    const [hit] = this.raycaster.intersectObjects(this.toolObjects);
    let object = hit?.object;
    while (object && !object.userData.tool) object = object.parent;
    const tool = object?.userData.tool;
    if (!tool?.isLaptop || hit.object === this.laptop.screen) return tool;
    if (!this.laptop.controlOf(hit.object)) return undefined;
    return { isLaptopControl: true, down: () => this.laptop.press(hit.object), up: () => this.laptop.release() };
  }

  onDown(event) {
    if (this.grabbed) return;
    const tool = this.toolAt(event);
    if (!tool) return;
    if (tool.isLaptop) {
      this.flyTo("laptop");
      this.on.laptop();
      return;
    }
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.grabbed = tool;
    this.shadowSeconds = SHADOW_SECONDS;
    this.pressedAt = this.lastPoint = [event.clientX, event.clientY];
    this.isDragging = false;
    tool.down?.();
  }

  onMove(event) {
    if (this.grabbed) {
      this.shadowSeconds = SHADOW_SECONDS;
      const [x, y] = this.pressedAt;
      this.isDragging ||= Math.hypot(event.clientX - x, event.clientY - y) > DRAG_PIXELS;
      if (this.isDragging && "item" in this.grabbed) this.drag(event, this.grabbed.item);
      const [lastX, lastY] = this.lastPoint;
      this.lastPoint = [event.clientX, event.clientY];
      this.grabbed.turn?.(event.clientX - lastX + lastY - event.clientY);
      return;
    }
    if (event.buttons) return;
    const tool = this.toolAt(event);
    this.renderer.domElement.style.cursor = !tool ? "" : "item" in tool ? "grab" : "pointer";
    if (tool?.isLaptop && !this.flight) this.usePage(true);
  }

  onUp({ type }) {
    const tool = this.grabbed;
    this.grabbed = null;
    this.controls.enabled = true;
    tool?.up?.();
    if (!tool || !("item" in tool)) return;
    if (this.isDragging) this.place(tool.item, this.snapped?.name ?? HOME);
    else if (type === "pointerup") this.tap(tool.item);
    if (this.places[tool.item] !== HOME) this.sound.insert();
    if (this.places[tool.item] === ADAPTER) this.showSocket(tool.item);
    this.snapped = null;
  }

  // Chips and the adapter

  get seats() {
    return [...this.rescuer.sockets, ...Object.values(this.boards), this.adapter.socket];
  }

  /** The number of the chip that is connected to Yaafr, or -1. */
  get inserted() {
    const isAdapterConnected = this.places.at(-1) === ADAPTER_SOCKET;
    return this.chips.findIndex((_, i) => this.isInRescuer(this.places[i]) || (isAdapterConnected && this.places[i] === ADAPTER));
  }

  isInRescuer(place) {
    return this.rescuer.sockets.some(({ name }) => name === place);
  }

  /** Moves an item to the place where it belongs, or back. A tap on the adapter takes its chip out. */
  tap(index) {
    const adapter = this.chips.length;
    const guest = index === adapter ? this.places.indexOf(ADAPTER) : -1;
    if (guest >= 0) this.place(guest, HOME);
    else if (this.places[index] === this.goalOf(index) || this.boards[this.places[index]]) this.place(index, HOME);
    else {
      if (this.goalOf(index) === ADAPTER) this.place(adapter, ADAPTER_SOCKET);
      this.place(index, this.goalOf(index));
    }
  }

  /** Where an item belongs: a rescued chip with a program goes to its demo board. */
  goalOf(item) {
    return (this.cured.has(item) && this.demoSockets[item]) || this.homeSockets[item];
  }

  /** Makes the correct socket of an item light up for some time. */
  showSocket(item) {
    this.highlight = { item, seconds: HIGHLIGHT_SECONDS };
  }

  /** Makes "start", "erase" (SW2) or "serial" light up for some time. "yaafr", "matrix" and "players" are power plugs, and "knob yaafr" is a knob of the power supply. */
  showControl(control) {
    this.highlight = { control, seconds: HIGHLIGHT_SECONDS };
  }

  updateControls() {
    const { rescuer } = this;
    let control = this.attention ?? (this.highlight.seconds > 0 ? this.highlight.control : null);
    if (control === "erase" && !rescuer.eraseSwitch.slider.isOn) control = "start"; // SW2 is ready
    rescuer.eraseSwitch.glow.isOn = control === "erase";
    rescuer.startGlow.isOn = control === "start";
    rescuer.serialGlow.isOn = control === "serial" && !rescuer.serial.isOn;
    for (const [name, { plug }] of Object.entries(this.powered)) {
      plug.glow.isOn = control === name && !plug.slider.isOn;
      this.supply.outputs[name].glow.isOn = control === `knob ${name}`;
    }
  }

  updateHighlight(seconds) {
    this.highlight.seconds -= seconds;
    let item = this.grabbed?.item ?? (this.highlight.seconds > 0 ? this.highlight.item : null) ?? null;
    if (this.places[item] === ADAPTER && item !== this.grabbed?.item) item = this.chips.length; // Now the adapter needs its socket
    const goal = this.goalOf(item);
    const name = this.places[item] === goal ? null : goal;
    for (const socket of [...this.rescuer.sockets, this.adapter, ...Object.values(this.boards)]) socket.glow.isOn = Boolean(name) && socket.name === name;
  }

  /** The point under the pointer at a height above the desk. */
  pointAt(height) {
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
  }

  drag(event, index) {
    const item = this.items[index];
    this.aim(event);
    const point = this.pointAt(DRAG_HEIGHT);
    if (!point) return;
    if (this.places[index] === ADAPTER) this.adapter.isClosed = false;
    this.riding = null;
    const old = this.rescuer.sockets.find(({ name }) => name === this.places[index]);
    if (old) old.isClosed = false;
    // The pointer is on the socket that the visitor sees, so measure at the height of that socket
    const near = this.seats
      .filter(({ pins }) => pins === item.pins)
      .map((seat) => ({ seat, distance: seat.distanceTo(this.pointAt(seat.place.position.y) ?? point) }))
      .sort((a, b) => a.distance - b.distance)[0];
    this.snapped = near?.distance < SNAP_DISTANCE ? near.seat : null;
    const position = this.snapped ? this.snapped.place.position : point;
    if (this.snapped) position.y += HOVER_HEIGHT;
    item.moveTo(position, 0);
  }

  /** Sends an item to its place. */
  settle(index) {
    const seat = this.seats.find(({ name }) => name === this.places[index]);
    const { position, angle } = seat ? seat.place : (this.cards[index]?.placeOf(this.chips[index]) ?? this.adapter.home);
    this.items[index].moveTo(position, angle);
  }

  /** Puts an item in a socket or on its place on the desk. All sockets of Yaafr share their wires, so only one of them has an item. */
  place(index, name) {
    const from = this.places[index];
    const other = this.places.findIndex((place, i) => i !== index && place !== HOME && (place === name || (this.isInRescuer(place) && this.isInRescuer(name))));
    if (other >= 0) this.place(other, HOME);
    this.places[index] = name;
    if (from === ADAPTER) this.riding = null;
    this.shadowSeconds = SHADOW_SECONDS;
    this.settle(index);
    for (const socket of this.rescuer.sockets) socket.isClosed = this.places.includes(socket.name);
    this.adapter.isClosed = this.places.includes(ADAPTER);
    if (from !== name) this.on.moved(index, from, name);
  }

  /** A chip in the adapter moves together with it. */
  updateRider() {
    const rider = this.chips[this.places.indexOf(ADAPTER)];
    if (!rider || this.celebration.isParade || (this.isDragging && this.grabbed?.item === this.places.indexOf(ADAPTER))) return;
    const { position, angle } = this.adapter.socket.place;
    rider.moveTo(position, angle);
    if (rider.group.position.distanceTo(position) < RIDE_DISTANCE) this.riding = rider;
    if (this.riding === rider) rider.jump();
  }

  // Effects

  /** Lets the magic smoke out of a chip. */
  burn(index) {
    this.markBurnt(index);
    this.startSmoke(this.chips[index].group);
  }

  markBurnt(index) {
    this.chips[index].print.redraw(true);
  }

  /** Puts the items and the camera where they were in a saved game. */
  restore({ places, camera, target }) {
    // The adapter first, because a chip can be in it
    for (let index = places.length - 1; index >= 0; index--) this.place(index, places[index]);
    for (const item of this.items) item.jump();
    this.camera.position.fromArray(camera);
    this.controls.target.fromArray(target);
  }

  /** Shows the broken Yaafr with its chip. */
  async showBrokenYaafr(index) {
    await this.brokenYaafr.show();
    this.settle(index);
    this.chips[index].jump();
    this.shadowSeconds = SHADOW_SECONDS;
  }

  /** Puts a new chip in the place of a chip that burned. */
  renew(index) {
    this.chips[index].print.redraw(false);
    this.cards[index].stamp();
  }

  /** The "capacitor" or the "regulator" at the power input of a board explodes. */
  explode(board, part) {
    const { scorch, regulator } = this.powered[board];
    scorch.visible = true;
    this.supply.outputs[board].dip();
    this.startSmoke(part === "capacitor" ? scorch : regulator);
  }

  repair(board) {
    this.powered[board].scorch.visible = false;
  }

  startSmoke(source) {
    this.smoking.push({ source, seconds: 5 });
    this.sound.pop();
  }

  updateSmoke(seconds) {
    for (const smoking of this.smoking) {
      const { source } = smoking;
      smoking.seconds -= seconds;
      if (Math.random() < seconds * 40) {
        const position = source.getWorldPosition(new THREE.Vector3());
        position.y += 0.3;
        this.smoke.puff(position, { density: 0.4, size: 1.3, life: 3.2, rise: 6, spread: 0.7 });
      }
      this.alarmSeconds = 4;
    }
    this.smoking = this.smoking.filter((smoking) => smoking.seconds > 0);
    this.alarmSeconds = Math.max(0, this.alarmSeconds - seconds);
    const drawingHeight = this.renderer.domElement.height;
    this.smoke.update(seconds, drawingHeight / (2 * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))));
  }

  draw(time) {
    this.clock.update(time);
    const seconds = Math.min(this.clock.getDelta(), 0.1);
    this.updateFlight(seconds);
    this.controls.update();
    this.updateHighlight(seconds);
    this.updateControls();
    this.laptop.update(seconds);
    this.rescuer.update(seconds);
    this.supply.update(seconds);
    this.brokenYaafr.update(seconds, this.supply.outputs.yaafr.volts);
    for (const { plug, glow } of Object.values(this.boards)) {
      plug.update(seconds);
      glow.update();
    }
    for (const item of this.items) item.update(seconds);
    this.updateRider();
    this.celebration.update(seconds);
    this.duck.update(seconds);
    this.updateSmoke(seconds);
    const isAlarm = this.alarmSeconds > 0;
    this.room.update(this.message, isAlarm);
    if (isAlarm) this.sound.soundAlarm();
    this.shadowSeconds -= seconds;
    this.renderer.shadowMap.needsUpdate = this.shadowSeconds > 0;
    this.renderer.render(this.scene, this.camera);
    this.pageRenderer.render(this.pageScene, this.camera);
  }

  start() {
    this.renderer.setAnimationLoop((time) => this.draw(time));
  }
}
