/**************  DETERMINISTIC RNG (seed = 4)  **************/
let seed = 4; // same world forever

function seededRandom() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

/**************  DOM ELEMENTS  **************/
const counterDOM = document.getElementById("counter");
const endDOM = document.getElementById("end");
const timerDOM = document.getElementById("timer");

/**************  SOUND EFFECTS (Web Audio, no files needed)  **************/
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// Unlock audio on first user interaction (required by browsers)
["pointerdown", "keydown", "touchstart"].forEach((evt) =>
  window.addEventListener(evt, getAudioCtx, { once: true })
);

// Short upward "hop" blip, like the classic Crossy Road step
function playStepSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  // slight random pitch variation so chained hops don't sound robotic
  const base = 660 + Math.random() * 80;
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 1.6, t + 0.07);
  gain.gain.setValueAtTime(0.22, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.13);
}

// Descending "faahh" when you get hit by a car
function playHitSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  // Two detuned saws sliding down = comedic "faahh" wail
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1400, t);
  filter.frequency.exponentialRampToValueAtTime(300, t + 0.55);

  const wailGain = ctx.createGain();
  wailGain.gain.setValueAtTime(0.28, t);
  wailGain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  filter.connect(wailGain).connect(ctx.destination);

  [0, 8].forEach((detune) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.55);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + 0.6);
  });

  // Low "thump" of the impact itself
  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = "sine";
  thump.frequency.setValueAtTime(120, t);
  thump.frequency.exponentialRampToValueAtTime(40, t + 0.18);
  thumpGain.gain.setValueAtTime(0.5, t);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  thump.connect(thumpGain).connect(ctx.destination);
  thump.start(t);
  thump.stop(t + 0.22);
}

// Soft "bonk" off the Bubble Shield, or a higher "pop" when it bursts
function playShieldSound(popped) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  const start = popped ? 900 : 320;
  osc.frequency.setValueAtTime(start, t);
  osc.frequency.exponentialRampToValueAtTime(popped ? 1800 : 180, t + 0.12);
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.17);
}

// Rising "boing" when Forward Bounce throws the chicken ahead
function playBounceSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(880, t + 0.25);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.31);
}

/**************  TIMER  **************/
let timerInterval = null;
let timerStartTime = null;
// 🔥 new flag so timer only starts once per full game
let hasGameStarted = false;
let completionPosted = false;

// Wall-clock milliseconds the run has spent inside a Time Freeze. Subtracted
// from every reading, so a frozen second costs the player nothing — that is
// what the boost sells, as Rainbow Racers' freeze does.
let frozenMs = 0;
let frozenSince = 0;

function runElapsedMs() {
  const now = performance.now();
  const frozenNow = frozenSince ? now - frozenSince : 0;
  return now - timerStartTime - frozenMs - frozenNow;
}

// Folds a running freeze into frozenMs. Called whenever a boost ends or is
// replaced, so the clock always picks up again from where it stopped.
function bankFrozenTime() {
  if (!frozenSince) return;
  frozenMs += performance.now() - frozenSince;
  frozenSince = 0;
}

function postCompletionToParent(timeMs) {
  if (completionPosted) return;
  completionPosted = true;
  if (window.parent && window.parent !== window) {
    window.parent.postMessage(
      {
        type: "feud_game_complete",
        game: "crossy-road",
        time_ms: timeMs,
        timeMs: timeMs
      },
      "*"
    );
  }
}

function startTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  timerStartTime = performance.now();
  frozenMs = 0;
  frozenSince = 0;
  timerDOM.textContent = "Time: 0.00s";

  timerInterval = setInterval(() => {
    const elapsed = runElapsedMs();
    // Ice blue while a Time Freeze holds the clock still.
    timerDOM.style.color = frozenSince ? "#38bdf8" : "";
    const seconds = Math.floor(elapsed / 1000);
    const centiseconds = Math.floor((elapsed % 1000) / 10);
    timerDOM.textContent = "Time: " + seconds + "." + String(centiseconds).padStart(2, '0') + "s";
  }, 10);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerDOM.style.color = "";
}

/**************  THREE.JS SCENE SETUP  **************/
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // sky blue background

const distance = 500;
let camera;

function getViewportSize() {
  const doc = document.documentElement;
  return {
    width: Math.max(window.innerWidth || doc?.clientWidth || 0, 1),
    height: Math.max(window.innerHeight || doc?.clientHeight || 0, 1)
  };
}

function syncCameraViewport() {
  const { width, height } = getViewportSize();

  if (!camera) {
    camera = new THREE.OrthographicCamera(
      width / -2,
      width / 2,
      height / 2,
      height / -2,
      0.1,
      10000
    );
  } else {
    camera.left = width / -2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = height / -2;
    camera.updateProjectionMatrix();
  }
}

syncCameraViewport();

camera.rotation.x = (50 * Math.PI) / 180;
camera.rotation.y = (20 * Math.PI) / 180;
camera.rotation.z = (10 * Math.PI) / 180;

const initialCameraPositionY = -Math.tan(camera.rotation.x) * distance;
const initialCameraPositionX =
  Math.tan(camera.rotation.y) *
  Math.sqrt(distance ** 2 + initialCameraPositionY ** 2);

camera.position.y = initialCameraPositionY;
camera.position.x = initialCameraPositionX;
camera.position.z = distance;

const zoom = 2;

const chickenSize = 15;
const positionWidth = 42;
const columns = 17;
const boardWidth = positionWidth * columns;

const stepTime = 200; // ms per step
const GOAL_STEPS = 110;
const GRASS_LANE_TYPES = new Set(["field", "forest"]);

let lanes;
let currentLane;
let currentColumn;
let lastGrassLane;
let lastGrassColumn;

let previousTimestamp;
let startMoving;
let moves;
let stepStartTimestamp;

let gameOver = false; // when true, no more movement

/**************  TEXTURES  **************/
function Texture(width, height, rects) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "rgba(0,0,0,0.6)";
  rects.forEach((rect) => {
    context.fillRect(rect.x, rect.y, rect.w, rect.h);
  });
  return new THREE.CanvasTexture(canvas);
}

const carFrontTexture = new Texture(40, 80, [{ x: 0, y: 10, w: 30, h: 60 }]);
const carBackTexture = new Texture(40, 80, [{ x: 10, y: 10, w: 30, h: 60 }]);
const carRightSideTexture = new Texture(110, 40, [
  { x: 10, y: 0, w: 50, h: 30 },
  { x: 70, y: 0, w: 30, h: 30 }
]);
const carLeftSideTexture = new Texture(110, 40, [
  { x: 10, y: 10, w: 50, h: 30 },
  { x: 70, y: 10, w: 30, h: 30 }
]);

const truckFrontTexture = new Texture(30, 30, [{ x: 15, y: 0, w: 10, h: 30 }]);
const truckRightSideTexture = new Texture(25, 30, [
  { x: 0, y: 15, w: 10, h: 10 }
]);
const truckLeftSideTexture = new Texture(25, 30, [
  { x: 0, y: 5, w: 10, h: 10 }
]);

/**************  CONSTANT TABLES  **************/
const laneTypes = ["car", "truck", "forest"];
const laneSpeeds = [2, 2.5, 3];
const vechicleColors = [0xa52523, 0xbdb638, 0x78b14b];
const threeHeights = [20, 45, 60];

/**************  OBJECT BUILDERS  **************/
function Wheel() {
  const wheel = new THREE.Mesh(
    new THREE.BoxBufferGeometry(12 * zoom, 33 * zoom, 12 * zoom),
    new THREE.MeshLambertMaterial({ color: 0x333333, flatShading: true })
  );
  wheel.position.z = 6 * zoom;
  return wheel;
}

function Car() {
  const car = new THREE.Group();
  const color =
    vechicleColors[Math.floor(seededRandom() * vechicleColors.length)];

  const main = new THREE.Mesh(
    new THREE.BoxBufferGeometry(60 * zoom, 30 * zoom, 15 * zoom),
    new THREE.MeshPhongMaterial({ color, flatShading: true })
  );
  main.position.z = 12 * zoom;
  main.castShadow = true;
  main.receiveShadow = true;
  car.add(main);

  const cabin = new THREE.Mesh(
    new THREE.BoxBufferGeometry(33 * zoom, 24 * zoom, 12 * zoom),
    [
      new THREE.MeshPhongMaterial({
        color: 0xcccccc,
        flatShading: true,
        map: carBackTexture
      }),
      new THREE.MeshPhongMaterial({
        color: 0xcccccc,
        flatShading: true,
        map: carFrontTexture
      }),
      new THREE.MeshPhongMaterial({
        color: 0xcccccc,
        flatShading: true,
        map: carRightSideTexture
      }),
      new THREE.MeshPhongMaterial({
        color: 0xcccccc,
        flatShading: true,
        map: carLeftSideTexture
      }),
      new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true }),
      new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true })
    ]
  );
  cabin.position.x = 6 * zoom;
  cabin.position.z = 25.5 * zoom;
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  car.add(cabin);

  const frontWheel = new Wheel();
  frontWheel.position.x = -18 * zoom;
  car.add(frontWheel);

  const backWheel = new Wheel();
  backWheel.position.x = 18 * zoom;
  car.add(backWheel);

  car.castShadow = true;
  car.receiveShadow = false;

  return car;
}

function Truck() {
  const truck = new THREE.Group();
  const color =
    vechicleColors[Math.floor(seededRandom() * vechicleColors.length)];

  const base = new THREE.Mesh(
    new THREE.BoxBufferGeometry(100 * zoom, 25 * zoom, 5 * zoom),
    new THREE.MeshLambertMaterial({ color: 0xb4c6fc, flatShading: true })
  );
  base.position.z = 10 * zoom;
  truck.add(base);

  const cargo = new THREE.Mesh(
    new THREE.BoxBufferGeometry(75 * zoom, 35 * zoom, 40 * zoom),
    new THREE.MeshPhongMaterial({ color: 0xb4c6fc, flatShading: true })
  );
  cargo.position.x = 15 * zoom;
  cargo.position.z = 30 * zoom;
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  truck.add(cargo);

  const cabin = new THREE.Mesh(
    new THREE.BoxBufferGeometry(25 * zoom, 30 * zoom, 30 * zoom),
    [
      new THREE.MeshPhongMaterial({ color, flatShading: true }),
      new THREE.MeshPhongMaterial({
        color,
        flatShading: true,
        map: truckFrontTexture
      }),
      new THREE.MeshPhongMaterial({
        color,
        flatShading: true,
        map: truckRightSideTexture
      }),
      new THREE.MeshPhongMaterial({
        color,
        flatShading: true,
        map: truckLeftSideTexture
      }),
      new THREE.MeshPhongMaterial({ color, flatShading: true }),
      new THREE.MeshPhongMaterial({ color, flatShading: true })
    ]
  );
  cabin.position.x = -40 * zoom;
  cabin.position.z = 20 * zoom;
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  truck.add(cabin);

  const frontWheel = new Wheel();
  frontWheel.position.x = -38 * zoom;
  truck.add(frontWheel);

  const middleWheel = new Wheel();
  middleWheel.position.x = -10 * zoom;
  truck.add(middleWheel);

  const backWheel = new Wheel();
  backWheel.position.x = 30 * zoom;
  truck.add(backWheel);

  return truck;
}

function Three() {
  const three = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.BoxBufferGeometry(15 * zoom, 15 * zoom, 20 * zoom),
    new THREE.MeshPhongMaterial({ color: 0x4d2926, flatShading: true })
  );
  trunk.position.z = 10 * zoom;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  three.add(trunk);

  const height =
    threeHeights[Math.floor(seededRandom() * threeHeights.length)];

  const crown = new THREE.Mesh(
    new THREE.BoxBufferGeometry(30 * zoom, 30 * zoom, height * zoom),
    new THREE.MeshLambertMaterial({ color: 0x7aa21d, flatShading: true })
  );
  crown.position.z = (height / 2 + 20) * zoom;
  crown.castShadow = true;
  crown.receiveShadow = false;
  three.add(crown);

  return three;
}

function Road() {
  const road = new THREE.Group();

  const createSection = (color) =>
    new THREE.Mesh(
      new THREE.PlaneBufferGeometry(boardWidth * zoom, positionWidth * zoom),
      new THREE.MeshPhongMaterial({ color })
    );

  const middle = createSection(0x454a59);
  middle.receiveShadow = true;
  road.add(middle);

  const left = createSection(0x393d49);
  left.position.x = -boardWidth * zoom;
  road.add(left);

  const right = createSection(0x393d49);
  right.position.x = boardWidth * zoom;
  road.add(right);

  return road;
}

function Grass() {
  const grass = new THREE.Group();

  const createSection = (color) =>
    new THREE.Mesh(
      new THREE.BoxBufferGeometry(
        boardWidth * zoom,
        positionWidth * zoom,
        3 * zoom
      ),
      new THREE.MeshPhongMaterial({ color })
    );

  const middle = createSection(0xbaf455);
  middle.receiveShadow = true;
  grass.add(middle);

  const left = createSection(0x99c846);
  left.position.x = -boardWidth * zoom;
  grass.add(left);

  const right = createSection(0x99c846);
  right.position.x = boardWidth * zoom;
  grass.add(right);

  grass.position.z = 1.5 * zoom;
  return grass;
}

function Lane(index) {
  this.index = index;
  this.type =
    index <= 0
      ? "field"
      : laneTypes[Math.floor(seededRandom() * laneTypes.length)];

  switch (this.type) {
    case "field": {
      this.mesh = new Grass();
      break;
    }
    case "forest": {
      this.mesh = new Grass();

      this.occupiedPositions = new Set();
      this.threes = [1, 2, 3, 4].map(() => {
        const three = new Three();
        let position;
        do {
          position = Math.floor(seededRandom() * columns);
        } while (this.occupiedPositions.has(position));
        this.occupiedPositions.add(position);
        three.position.x =
          (position * positionWidth + positionWidth / 2) * zoom -
          (boardWidth * zoom) / 2;
        this.mesh.add(three);
        return three;
      });
      break;
    }
    case "car": {
      this.mesh = new Road();
      this.direction = seededRandom() >= 0.5;

      const occupiedPositions = new Set();
      this.vechicles = [1, 2, 3].map(() => {
        const vechicle = new Car();
        let position;
        do {
          position = Math.floor((seededRandom() * columns) / 2);
        } while (occupiedPositions.has(position));
        occupiedPositions.add(position);
        vechicle.position.x =
          (position * positionWidth * 2 + positionWidth / 2) * zoom -
          (boardWidth * zoom) / 2;
        if (!this.direction) vechicle.rotation.z = Math.PI;
        this.mesh.add(vechicle);
        return vechicle;
      });

      this.speed = laneSpeeds[Math.floor(seededRandom() * laneSpeeds.length)];
      break;
    }
    case "truck": {
      this.mesh = new Road();
      this.direction = seededRandom() >= 0.5;

      const occupiedPositions = new Set();
      this.vechicles = [1, 2].map(() => {
        const vechicle = new Truck();
        let position;
        do {
          position = Math.floor((seededRandom() * columns) / 3);
        } while (occupiedPositions.has(position));
        occupiedPositions.add(position);
        vechicle.position.x =
          (position * positionWidth * 3 + positionWidth / 2) * zoom -
          (boardWidth * zoom) / 2;
        if (!this.direction) vechicle.rotation.z = Math.PI;
        this.mesh.add(vechicle);
        return vechicle;
      });

      this.speed = laneSpeeds[Math.floor(seededRandom() * laneSpeeds.length)];
      break;
    }
  }
}

/**************  LANE MANAGEMENT  **************/
const generateLanes = () =>
  [-9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map((index) => {
      const lane = new Lane(index);
      lane.mesh.position.y = index * positionWidth * zoom;
      scene.add(lane.mesh);
      return lane;
    })
    .filter((lane) => lane.index >= 0);

const addLane = () => {
  const index = lanes.length;
  const lane = new Lane(index);
  lane.mesh.position.y = index * positionWidth * zoom;
  // A lane built mid-freeze (the chicken keeps walking) joins the grey world.
  if (isFreezeActive()) setObjectFrozen(lane.mesh, true);
  scene.add(lane.mesh);
  lanes.push(lane);
};

function getLaneWorldY(laneIndex) {
  return laneIndex * positionWidth * zoom;
}

function getColumnWorldX(columnIndex) {
  return (
    (columnIndex * positionWidth + positionWidth / 2) * zoom -
    (boardWidth * zoom) / 2
  );
}

function syncChickenAndCameraToCurrentPosition() {
  const positionY = getLaneWorldY(currentLane);
  const positionX = getColumnWorldX(currentColumn);

  chicken.position.x = positionX;
  chicken.position.y = positionY;
  chicken.position.z = 0;

  camera.position.y = initialCameraPositionY + positionY;
  camera.position.x = initialCameraPositionX + positionX;

  dirLight.position.y = initialDirLightPositionY + positionY;
  dirLight.position.x = initialDirLightPositionX + positionX;
}

function updateLastGrassCheckpoint() {
  const lane = lanes[currentLane];
  if (lane && GRASS_LANE_TYPES.has(lane.type)) {
    lastGrassLane = currentLane;
    lastGrassColumn = currentColumn;
  }
}

function restoreToLastGrassCheckpoint() {
  moves = [];
  startMoving = false;
  stepStartTimestamp = null;

  currentLane = lastGrassLane;
  currentColumn = lastGrassColumn;
  counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;

  syncChickenAndCameraToCurrentPosition();
}

// Reached from a normal step and from a jetpack-driven one.
function checkGoalReached() {
  if (gameOver || currentLane < GOAL_STEPS) return;

  gameOver = true;
  stopTimer();
  if (timerStartTime != null) {
    postCompletionToParent(runElapsedMs());
  }
  endDOM.style.visibility = "visible";
}

/**************  CHICKEN & LIGHTS  **************/
function Chicken() {
  const chicken = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxBufferGeometry(
      chickenSize * zoom,
      chickenSize * zoom,
      20 * zoom
    ),
    new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true })
  );
  body.position.z = 10 * zoom;
  body.castShadow = true;
  body.receiveShadow = true;
  chicken.add(body);

  const rowel = new THREE.Mesh(
    new THREE.BoxBufferGeometry(2 * zoom, 4 * zoom, 2 * zoom),
    new THREE.MeshLambertMaterial({ color: 0xf0619a, flatShading: true })
  );
  rowel.position.z = 21 * zoom;
  rowel.castShadow = true;
  rowel.receiveShadow = false;
  chicken.add(rowel);

  return chicken;
}

const chicken = new Chicken();
scene.add(chicken);

/**************  BOOST  **************/
// Paid power-ups:
//   transparent — the chicken turns translucent and ignores traffic and trees
//   jetpack     — the chicken flies forward on its own, 1.5x the normal step
//                 rate, phasing through everything; every lane flown over
//                 counts toward the goal
//   freeze      — Time Freeze. Time stops: traffic holds still and cannot hit
//                 the chicken, the race clock stops counting, and everything
//                 but the chicken drains to grey. The chicken keeps its colour
//                 and walks straight through trees, as in the ghost boost.
//   shield      — Bubble Shield. A bubble that soaks up the next 3 hits from
//                 traffic: blue, then yellow after the 1st, red after the
//                 2nd, and the 3rd pops it. No timer of its own; the server's
//                 window is only a cap. Trees still block.
//   bounce      — Forward Bounce. While it runs, a hit sends the chicken
//                 FORWARD to the next grass lane instead of back to the last.
//
// This file never decides whether the player may have a boost. The buttons
// live in the parent page and only send "feud_boost_activate" after the server
// has already debited one from the player's wallet, so everything here is
// presentation plus the movement itself.
const BOOST_DEFAULT_MS = 5000;
const BOOST_OPACITY = 0.32;
const JETPACK_SPEED_MULTIPLIER = 1.5;
const SHIELD_HITS = 3;
// Bubble colour by hits left: red on the last one, yellow, then blue when fresh.
const SHIELD_COLORS = [0xef4444, 0xfacc15, 0x38bdf8];
// How far ahead a bounce looks for grass it can land on. Grass turns up every
// few lanes, so this is only a guard against an endless loop.
const BOUNCE_SEARCH_LANES = 30;
// Lanes kept built beyond the chicken: the same margin a normal forward step
// keeps, so a bounce never lands at the edge of the generated world.
const LANES_AHEAD = 10;

const BOOST_KEYS = new Set(["transparent", "jetpack", "freeze", "shield", "bounce"]);
// Boosts the traffic can't touch, and boosts that walk through trees. Shield
// and Bounce are in neither: each changes what a hit does and leaves the rest
// of the road as dangerous as ever.
const TRAFFIC_IMMUNE_KEYS = new Set(["transparent", "jetpack", "freeze"]);
const PHASING_KEYS = new Set(["transparent", "jetpack", "freeze"]);
// Of the phasing boosts, only these turn the chicken see-through. Time Freeze
// walks through trees too, but its chicken stays solid: it is the one thing
// left in colour.
const GHOSTED_KEYS = new Set(["transparent", "jetpack"]);
// The sky's own colour, put back when a freeze thaws.
const SKY_COLOR = 0x87ceeb;

let activeBoostKey = null;
let boostUntil = 0;
let boostBadgeDOM = null;
let jetpackStartLane = 0;
let shieldHitsLeft = 0;
let bounceLanesGained = 0;

// Vehicles that have already had their hit soaked up by the shield. They pass
// through the chicken until they've cleared it, or a car still overlapping it
// a frame later would count as a second hit (or, once the bubble has popped,
// a real one). Only ever holds vehicles of sparedLane.
const sparedVehicles = new Set();
let sparedLane = -1;

// The bubble is its own scene object that follows the chicken, rather than a
// child of it, so setChickenGhosted never touches its material.
const bubble = new THREE.Mesh(
  new THREE.SphereBufferGeometry(17 * zoom, 20, 14),
  new THREE.MeshPhongMaterial({
    color: SHIELD_COLORS[SHIELD_COLORS.length - 1],
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    flatShading: true
  })
);
bubble.visible = false;
scene.add(bubble);

function isBoostActive() {
  return activeBoostKey !== null && performance.now() < boostUntil;
}

function isJetpackActive() {
  return activeBoostKey === "jetpack" && performance.now() < boostUntil;
}

// Traffic stands still while this is running.
function isFreezeActive() {
  return activeBoostKey === "freeze" && performance.now() < boostUntil;
}

function isShieldActive() {
  return activeBoostKey === "shield" && performance.now() < boostUntil && shieldHitsLeft > 0;
}

function isBounceActive() {
  return activeBoostKey === "bounce" && performance.now() < boostUntil;
}

// Walking through trees is what transparent, jetpack and Time Freeze buy.
function isPhasing() {
  return isBoostActive() && PHASING_KEYS.has(activeBoostKey);
}

// Traffic cannot hit the chicken during transparent, jetpack or freeze. Freeze
// needs this as much as the phasing boosts do: a stopped car sits on the
// crossing for the whole window, so without immunity every step into that
// lane bounces the player straight back to the checkpoint and the boost reads
// as a lockout.
function isTrafficImmune() {
  return isBoostActive() && TRAFFIC_IMMUNE_KEYS.has(activeBoostKey);
}

// Jet pack flight is just the normal step animation on a shorter clock.
function currentStepTime() {
  if (isJetpackActive()) return stepTime / JETPACK_SPEED_MULTIPLIER;
  return stepTime;
}

function tellParent(type, payload) {
  if (!window.parent || window.parent === window) return;
  window.parent.postMessage(Object.assign({ type: type, game: "road-hopper" }, payload || {}), "*");
}

function ensureBoostBadge() {
  if (boostBadgeDOM) return boostBadgeDOM;
  boostBadgeDOM = document.createElement("div");
  boostBadgeDOM.id = "boostBadge";
  boostBadgeDOM.style.cssText = [
    "position:fixed",
    "top:12px",
    "left:50%",
    "transform:translateX(-50%)",
    "z-index:60",
    "display:none",
    "padding:6px 14px",
    "border-radius:999px",
    "background:rgba(0,0,0,0.55)",
    "border:1px solid rgba(250,204,21,0.55)",
    "color:#facc15",
    "font-family:inherit",
    "font-size:12px",
    "font-weight:700",
    "letter-spacing:0.14em",
    "text-transform:uppercase",
    "pointer-events:none",
    "white-space:nowrap"
  ].join(";");
  document.body.appendChild(boostBadgeDOM);
  return boostBadgeDOM;
}

// Walks every mesh under the chicken group because the body and the rowel use
// different material types.
function setChickenGhosted(ghosted) {
  chicken.traverse((node) => {
    const isMesh = node.isMesh || node instanceof THREE.Mesh;
    if (!isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      material.transparent = ghosted;
      material.opacity = ghosted ? BOOST_OPACITY : 1;
      material.depthWrite = !ghosted;
      material.needsUpdate = true;
    });
    // A ghost shouldn't cast a solid shadow.
    node.castShadow = !ghosted;
  });
}

function toGray(color) {
  const g = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;
  color.setRGB(g, g, g);
}

// Time Freeze drains an object to grey. Each material keeps its own colour in
// userData, so the thaw puts back exactly what was there, and a material that
// is already grey is left alone.
function setObjectFrozen(object, frozen) {
  object.traverse((node) => {
    if (!node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material.color) return;
      const thawColor = material.userData.thawColor;
      if (frozen && thawColor === undefined) {
        material.userData.thawColor = material.color.getHex();
        toGray(material.color);
      } else if (!frozen && thawColor !== undefined) {
        material.color.setHex(thawColor);
        delete material.userData.thawColor;
      }
    });
  });
}

// Everything in the scene but the chicken. Walks the scene rather than
// `lanes`, which leaves out the lanes behind the start.
function setWorldFrozen(frozen) {
  scene.children.forEach((child) => {
    if (child !== chicken) setObjectFrozen(child, frozen);
  });
  scene.background.setHex(SKY_COLOR);
  if (frozen) toGray(scene.background);
}

function ensureLaneExists(index) {
  while (index >= lanes.length) addLane();
}

function setBubbleColor() {
  const index = Math.max(0, Math.min(SHIELD_COLORS.length - 1, shieldHitsLeft - 1));
  bubble.material.color.setHex(SHIELD_COLORS[index]);
}

function startBoost(boostKey, durationMs) {
  if (gameOver) return;

  const key = BOOST_KEYS.has(boostKey) ? boostKey : "transparent";

  const requested = Number(durationMs);
  const ms = Number.isFinite(requested) && requested > 0 ? requested : BOOST_DEFAULT_MS;

  // Whatever was running before stops holding the clock; a new freeze starts
  // holding it again from now.
  bankFrozenTime();
  if (key === "freeze") frozenSince = performance.now();
  setWorldFrozen(key === "freeze");

  // Re-activating while already boosted extends from now rather than stacking.
  activeBoostKey = key;
  boostUntil = performance.now() + ms;
  jetpackStartLane = currentLane;
  bounceLanesGained = 0;
  shieldHitsLeft = key === "shield" ? SHIELD_HITS : 0;
  setBubbleColor();
  bubble.visible = key === "shield";
  // Only Ghost and Jet Pack turn the chicken see-through; the rest act on the
  // world or on what a hit does, so the chicken stays solid.
  setChickenGhosted(GHOSTED_KEYS.has(key));
  ensureBoostBadge().style.display = "block";
  tellParent("feud_boost_started", { boost_key: key, duration_ms: ms });
}

function endBoost(notifyParent) {
  const endedKey = activeBoostKey;
  let gained = 0;
  if (endedKey === "jetpack") gained = Math.max(0, currentLane - jetpackStartLane);
  if (endedKey === "bounce") gained = bounceLanesGained;

  activeBoostKey = null;
  boostUntil = 0;
  shieldHitsLeft = 0;
  bounceLanesGained = 0;
  bubble.visible = false;
  bankFrozenTime();
  setWorldFrozen(false);
  setChickenGhosted(false);
  if (boostBadgeDOM) boostBadgeDOM.style.display = "none";
  if (endedKey && notifyParent !== false) {
    tellParent("feud_boost_ended", { boost_key: endedKey, steps_gained: gained });
  }
}

// Bubble Shield soaks up a hit. The third one pops it and ends the boost.
function absorbShieldHit() {
  shieldHitsLeft--;
  playShieldSound(shieldHitsLeft <= 0);
  if (shieldHitsLeft <= 0) {
    endBoost(true);
    return;
  }
  setBubbleColor();
}

// The landing for a Forward Bounce: the next grass lane ahead with no tree in
// the chicken's column. Lanes are built from the seeded RNG strictly in
// order, so building the ones ahead early changes nothing about them.
function findBounceLanding() {
  for (let index = currentLane + 1; index <= currentLane + BOUNCE_SEARCH_LANES; index++) {
    ensureLaneExists(index);
    const lane = lanes[index];
    if (!GRASS_LANE_TYPES.has(lane.type)) continue;
    if (lane.type === "forest" && lane.occupiedPositions.has(currentColumn)) continue;
    return index;
  }
  return null;
}

// Forward Bounce: the hit throws the chicken on to the next grass lane rather
// than back to the last one. Every lane up to the landing, and a screen's
// worth beyond it, is built before the chicken moves, so it never lands on
// track that isn't there yet.
function bounceForward() {
  const landing = findBounceLanding();
  if (landing == null) {
    playHitSound();
    restoreToLastGrassCheckpoint();
    return;
  }
  ensureLaneExists(landing + LANES_AHEAD);

  moves = [];
  startMoving = false;
  stepStartTimestamp = null;

  bounceLanesGained += landing - currentLane;
  currentLane = landing;
  updateLastGrassCheckpoint();
  counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;
  syncChickenAndCameraToCurrentPosition();
  playBounceSound();
  checkGoalReached();
}

function updateBoost() {
  const now = performance.now();

  if (!activeBoostKey) return;

  if (now >= boostUntil) {
    endBoost(true);
    return;
  }

  // Keep the flight going: one queued step at a time, so the animation clock
  // stays in charge of the pace.
  if (activeBoostKey === "jetpack" && !gameOver && moves.length === 0) {
    move("forward", true);
  }

  const remaining = Math.max(0, boostUntil - now);
  if (!boostBadgeDOM) return;
  if (activeBoostKey === "jetpack") {
    const flown = Math.max(0, currentLane - jetpackStartLane);
    boostBadgeDOM.textContent = "🚀 Jet Pack " + (remaining / 1000).toFixed(1) + "s · +" + flown;
  } else if (activeBoostKey === "freeze") {
    boostBadgeDOM.textContent = "❄ Time Freeze " + (remaining / 1000).toFixed(1) + "s";
  } else if (activeBoostKey === "shield") {
    // No countdown: the bubble lasts until it has taken its hits.
    boostBadgeDOM.textContent = "🫧 Bubble Shield · " + shieldHitsLeft + " hit" + (shieldHitsLeft === 1 ? "" : "s") + " left";
  } else if (activeBoostKey === "bounce") {
    boostBadgeDOM.textContent = "⏫ Forward Bounce " + (remaining / 1000).toFixed(1) + "s · +" + bounceLanesGained;
  } else {
    boostBadgeDOM.textContent = "👻 Ghost " + (remaining / 1000).toFixed(1) + "s";
  }
}

window.addEventListener("message", (event) => {
  const data = event && event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "feud_boost_activate") {
    startBoost(data.boost_key || data.boostKey, data.duration_ms || data.durationMs);
  }
});

hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.6);
scene.add(hemiLight);

const initialDirLightPositionX = -100;
const initialDirLightPositionY = -100;
dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
dirLight.position.set(initialDirLightPositionX, initialDirLightPositionY, 200);
dirLight.castShadow = true;
dirLight.target = chicken;
scene.add(dirLight);

dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
var d = 500;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;

backLight = new THREE.DirectionalLight(0x000000, 0.4);
backLight.position.set(200, 200, 50);
backLight.castShadow = true;
scene.add(backLight);

/**************  INIT + RESTART  **************/
function initaliseValues() {
  // reset seed so the world is identical every time
  seed = 4;
  completionPosted = false;

  gameOver = false;
  endDOM.style.visibility = "hidden";

  // A restart abandons any boost still running on the previous run.
  endBoost(true);

  if (lanes) {
    lanes.forEach((lane) => scene.remove(lane.mesh));
  }

  lanes = generateLanes();

  currentLane = 0;
  currentColumn = Math.floor(columns / 2);
  lastGrassLane = currentLane;
  lastGrassColumn = currentColumn;

  previousTimestamp = null;
  startMoving = false;
  moves = [];
  stepStartTimestamp = null;

  syncChickenAndCameraToCurrentPosition();

  counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;

  // 🔥 Only start timer the very first time
  if (!hasGameStarted) {
    hasGameStarted = true;
    startTimer();
  }
}

initaliseValues();

/**************  RENDERER  **************/
const renderer = new THREE.WebGLRenderer({
  antialias: true
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function syncRendererViewport() {
  const { width, height } = getViewportSize();
  renderer.setSize(width, height);
}

syncRendererViewport();
document.body.appendChild(renderer.domElement);

function syncViewport() {
  syncCameraViewport();
  syncRendererViewport();
}

window.addEventListener("resize", syncViewport);
window.addEventListener("orientationchange", syncViewport);
window.addEventListener("load", syncViewport);
requestAnimationFrame(syncViewport);

/**************  INPUT  **************/
document
  .getElementById("forward")
  .addEventListener("click", () => move("forward"));
document
  .getElementById("backward")
  .addEventListener("click", () => move("backward"));
document.getElementById("left").addEventListener("click", () => move("left"));
document.getElementById("right").addEventListener("click", () => move("right"));

window.addEventListener("keydown", (event) => {
  if (event.keyCode == "38") move("forward");
  else if (event.keyCode == "40") move("backward");
  else if (event.keyCode == "37") move("left");
  else if (event.keyCode == "39") move("right");
  else {
    // The iframe holds focus for the whole run, so the parent page never sees
    // these keypresses. Relay them out and let the parent decide whether the
    // player actually has that boost to spend — this file grants nothing on
    // its own.
    const isSpace = event.code === "Space" || event.keyCode === 32;
    const pressed = isSpace ? " " : String(event.key || "").toLowerCase();
    // J jet pack, F Time Freeze, B Bubble Shield, N Forward Bounce.
    if (!isSpace && !["j", "f", "b", "n"].includes(pressed)) return;
    event.preventDefault();
    tellParent("feud_boost_requested", { key: pressed });
  }
});

function move(direction, silent) {
  if (gameOver) return;

  // While boosted the chicken walks straight through trees.
  const phasing = isPhasing();

  const finalPositions = moves.reduce(
    (position, move) => {
      if (move === "forward")
        return { lane: position.lane + 1, column: position.column };
      if (move === "backward")
        return { lane: position.lane - 1, column: position.column };
      if (move === "left")
        return { lane: position.lane, column: position.column - 1 };
      if (move === "right")
        return { lane: position.lane, column: position.column + 1 };
    },
    { lane: currentLane, column: currentColumn }
  );

  if (direction === "forward") {
    if (
      !phasing &&
      lanes[finalPositions.lane + 1].type === "forest" &&
      lanes[finalPositions.lane + 1].occupiedPositions.has(
        finalPositions.column
      )
    )
      return;
    if (!stepStartTimestamp) startMoving = true;
    addLane();
  } else if (direction === "backward") {
    if (finalPositions.lane === 0) return;
    if (
      !phasing &&
      lanes[finalPositions.lane - 1].type === "forest" &&
      lanes[finalPositions.lane - 1].occupiedPositions.has(
        finalPositions.column
      )
    )
      return;
    if (!stepStartTimestamp) startMoving = true;
  } else if (direction === "left") {
    if (finalPositions.column === 0) return;
    if (
      !phasing &&
      lanes[finalPositions.lane].type === "forest" &&
      lanes[finalPositions.lane].occupiedPositions.has(
        finalPositions.column - 1
      )
    )
      return;
    if (!stepStartTimestamp) startMoving = true;
  } else if (direction === "right") {
    if (finalPositions.column === columns - 1) return;
    if (
      !phasing &&
      lanes[finalPositions.lane].type === "forest" &&
      lanes[finalPositions.lane].occupiedPositions.has(
        finalPositions.column + 1
      )
    )
      return;
    if (!stepStartTimestamp) startMoving = true;
  }
  moves.push(direction);
  // Jet pack steps land every ~130ms; the step sound at that rate is a drill.
  if (!silent) playStepSound();
}

/**************  MAIN LOOP  **************/
function animate(timestamp) {
  requestAnimationFrame(animate);

  if (!previousTimestamp) previousTimestamp = timestamp;
  const delta = timestamp - previousTimestamp;
  previousTimestamp = timestamp;

  updateBoost();

  // Move cars/trucks. The freeze boost skips this entirely, so every vehicle
  // holds its position — nothing else in the loop needs to know, and the cars
  // resume from exactly where they stopped once the window closes.
  const trafficFrozen = isFreezeActive();

  lanes.forEach((lane) => {
    if (!trafficFrozen && (lane.type === "car" || lane.type === "truck")) {
      const aBitBeforeTheBeginingOfLane =
        (-boardWidth * zoom) / 2 - positionWidth * 2 * zoom;
      const aBitAfterTheEndOFLane =
        (boardWidth * zoom) / 2 + positionWidth * 2 * zoom;
      lane.vechicles.forEach((vechicle) => {
        if (lane.direction) {
          vechicle.position.x =
            vechicle.position.x < aBitBeforeTheBeginingOfLane
              ? aBitAfterTheEndOFLane
              : (vechicle.position.x -= (lane.speed / 16) * delta);
        } else {
          vechicle.position.x =
            vechicle.position.x > aBitAfterTheEndOFLane
              ? aBitBeforeTheBeginingOfLane
              : (vechicle.position.x += (lane.speed / 16) * delta);
        }
      });
    }
  });

  // Start a move
  if (startMoving) {
    stepStartTimestamp = timestamp;
    startMoving = false;
  }

  // Animate the current step
  if (stepStartTimestamp) {
    const activeStepTime = currentStepTime();
    const moveDeltaTime = timestamp - stepStartTimestamp;
    const moveDeltaDistance =
      Math.min(moveDeltaTime / activeStepTime, 1) * positionWidth * zoom;
    const jumpDeltaDistance =
      Math.sin(Math.min(moveDeltaTime / activeStepTime, 1) * Math.PI) * 8 * zoom;

    switch (moves[0]) {
      case "forward": {
        const positionY =
          currentLane * positionWidth * zoom + moveDeltaDistance;
        camera.position.y = initialCameraPositionY + positionY;
        dirLight.position.y = initialDirLightPositionY + positionY;
        chicken.position.y = positionY;
        chicken.position.z = jumpDeltaDistance;
        break;
      }
      case "backward": {
        const positionY =
          currentLane * positionWidth * zoom - moveDeltaDistance;
        camera.position.y = initialCameraPositionY + positionY;
        dirLight.position.y = initialDirLightPositionY + positionY;
        chicken.position.y = positionY;
        chicken.position.z = jumpDeltaDistance;
        break;
      }
      case "left": {
        const positionX =
          (currentColumn * positionWidth + positionWidth / 2) * zoom -
          (boardWidth * zoom) / 2 -
          moveDeltaDistance;
        camera.position.x = initialCameraPositionX + positionX;
        dirLight.position.x = initialDirLightPositionX + positionX;
        chicken.position.x = positionX;
        chicken.position.z = jumpDeltaDistance;
        break;
      }
      case "right": {
        const positionX =
          (currentColumn * positionWidth + positionWidth / 2) * zoom -
          (boardWidth * zoom) / 2 +
          moveDeltaDistance;
        camera.position.x = initialCameraPositionX + positionX;
        dirLight.position.x = initialDirLightPositionX + positionX;
        chicken.position.x = positionX;
        chicken.position.z = jumpDeltaDistance;
        break;
      }
    }

    // Step completed
    if (moveDeltaTime > activeStepTime) {
      switch (moves[0]) {
        case "forward": {
          currentLane++;
          counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;
          checkGoalReached();
          break;
        }
        case "backward": {
          currentLane--;
          counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;
          break;
        }
        case "left": {
          currentColumn--;
          break;
        }
        case "right": {
          currentColumn++;
          break;
        }
      }
      updateLastGrassCheckpoint();
      moves.shift();
      stepStartTimestamp = moves.length === 0 ? null : timestamp;
    }
  }

  // Hit test: if hit, auto-restart (timer now keeps running)
  const onRoad =
    lanes[currentLane].type === "car" || lanes[currentLane].type === "truck";
  if (sparedLane !== currentLane || !onRoad) {
    sparedVehicles.clear();
    sparedLane = currentLane;
  }
  if (
    !gameOver &&
    // Boosted chickens pass straight through traffic.
    !isTrafficImmune() &&
    onRoad
  ) {
    const chickenMinX = chicken.position.x - (chickenSize * zoom) / 2;
    const chickenMaxX = chicken.position.x + (chickenSize * zoom) / 2;
    const vechicleLength = { car: 60, truck: 105 }[lanes[currentLane].type];
    const hitBy = lanes[currentLane].vechicles.filter((vechicle) => {
      const carMinX = vechicle.position.x - (vechicleLength * zoom) / 2;
      const carMaxX = vechicle.position.x + (vechicleLength * zoom) / 2;
      return chickenMaxX > carMinX && chickenMinX < carMaxX;
    });

    // A vehicle the shield already absorbed stays harmless until it has
    // cleared the chicken.
    sparedVehicles.forEach((vechicle) => {
      if (!hitBy.includes(vechicle)) sparedVehicles.delete(vechicle);
    });

    if (hitBy.some((vechicle) => !sparedVehicles.has(vechicle))) {
      if (isShieldActive()) {
        hitBy.forEach((vechicle) => sparedVehicles.add(vechicle));
        absorbShieldHit();
      } else if (isBounceActive()) {
        bounceForward();
      } else {
        playHitSound();
        restoreToLastGrassCheckpoint();
      }
    }
  }

  // The bubble rides along with the chicken, hop included.
  if (bubble.visible) {
    bubble.position.set(
      chicken.position.x,
      chicken.position.y,
      chicken.position.z + 11 * zoom
    );
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
