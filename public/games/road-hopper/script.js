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

/**************  TIMER  **************/
let timerInterval = null;
let timerStartTime = null;
// 🔥 new flag so timer only starts once per full game
let hasGameStarted = false;
let completionPosted = false;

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
  timerDOM.textContent = "Time: 0.00s";

  timerInterval = setInterval(() => {
    const now = performance.now();
    const elapsed = now - timerStartTime;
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

// Reached from a normal step and from the skip boost's teleport.
function checkGoalReached() {
  if (gameOver || currentLane < GOAL_STEPS) return;

  gameOver = true;
  stopTimer();
  if (timerStartTime != null) {
    postCompletionToParent(performance.now() - timerStartTime);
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
// Paid power-ups, three kinds:
//   transparent — the chicken turns translucent and ignores traffic and trees
//   jetpack     — the chicken flies forward on its own, 1.5x the normal step
//                 rate, phasing through everything; every lane flown over
//                 counts toward the goal
//   skip        — instant teleport over the next road/river block to the grass
//                 on the far side; every lane jumped counts toward the goal
//
// This file never decides whether the player may have a boost. The buttons
// live in the parent page and only send "feud_boost_activate" after the server
// has already debited one from the player's wallet, so everything here is
// presentation plus the movement itself.
const BOOST_DEFAULT_MS = 5000;
const BOOST_OPACITY = 0.32;
const JETPACK_SPEED_MULTIPLIER = 1.5;
const SKIP_FLASH_MS = 1600;
// Cap on how far ahead skip will search, so a freak run of road lanes can't
// spin the loop forever.
const SKIP_MAX_LANES = 40;

let activeBoostKey = null;
let boostUntil = 0;
let boostBadgeDOM = null;
let jetpackStartLane = 0;
let skipFlashUntil = 0;
let skipFlashText = "";

function isBoostActive() {
  return activeBoostKey !== null && performance.now() < boostUntil;
}

function isJetpackActive() {
  return activeBoostKey === "jetpack" && performance.now() < boostUntil;
}

// Both timed boosts let the chicken pass through solid things.
function isPhasing() {
  return isBoostActive();
}

// Jet pack flight is just the normal step animation on a shorter clock.
function currentStepTime() {
  return isJetpackActive() ? stepTime / JETPACK_SPEED_MULTIPLIER : stepTime;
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

function ensureLaneExists(index) {
  while (index >= lanes.length) addLane();
}

// Lands on the grass past the next obstacle block. Standing on grass already
// doesn't count — otherwise the boost would buy a single step.
function findNextGrassLane() {
  let target = currentLane + 1;
  const limit = currentLane + SKIP_MAX_LANES;

  ensureLaneExists(target);
  while (target < limit && GRASS_LANE_TYPES.has(lanes[target].type)) {
    target++;
    ensureLaneExists(target);
  }
  while (target < limit && !GRASS_LANE_TYPES.has(lanes[target].type)) {
    target++;
    ensureLaneExists(target);
  }
  return target;
}

function activateSkip() {
  if (gameOver) return 0;

  const target = findNextGrassLane();
  const skipped = target - currentLane;
  if (skipped <= 0) return 0;

  // An in-flight step would otherwise land the chicken a lane past the target.
  moves = [];
  startMoving = false;
  stepStartTimestamp = null;

  currentLane = target;
  counterDOM.innerHTML = currentLane + '/' + GOAL_STEPS;
  syncChickenAndCameraToCurrentPosition();
  updateLastGrassCheckpoint();
  checkGoalReached();

  return skipped;
}

function startBoost(boostKey, durationMs) {
  if (gameOver) return;

  const key = boostKey === "jetpack" || boostKey === "skip" ? boostKey : "transparent";

  if (key === "skip") {
    // Instant, so there is no window to run down: report both edges at once
    // and leave a short badge behind as feedback.
    tellParent("feud_boost_started", { boost_key: key, duration_ms: 0 });
    const skipped = activateSkip();
    skipFlashText = "⏩ Skipped " + skipped + " steps";
    skipFlashUntil = performance.now() + SKIP_FLASH_MS;
    ensureBoostBadge().style.display = "block";
    boostBadgeDOM.textContent = skipFlashText;
    tellParent("feud_boost_ended", { boost_key: key, steps_gained: skipped });
    return;
  }

  const requested = Number(durationMs);
  const ms = Number.isFinite(requested) && requested > 0 ? requested : BOOST_DEFAULT_MS;

  // Re-activating while already boosted extends from now rather than stacking.
  activeBoostKey = key;
  boostUntil = performance.now() + ms;
  jetpackStartLane = currentLane;
  setChickenGhosted(true);
  ensureBoostBadge().style.display = "block";
  tellParent("feud_boost_started", { boost_key: key, duration_ms: ms });
}

function endBoost(notifyParent) {
  const endedKey = activeBoostKey;
  const flown = endedKey === "jetpack" ? Math.max(0, currentLane - jetpackStartLane) : 0;

  activeBoostKey = null;
  boostUntil = 0;
  skipFlashUntil = 0;
  setChickenGhosted(false);
  if (boostBadgeDOM) boostBadgeDOM.style.display = "none";
  if (endedKey && notifyParent !== false) {
    tellParent("feud_boost_ended", { boost_key: endedKey, steps_gained: flown });
  }
}

function updateBoost() {
  const now = performance.now();

  if (skipFlashUntil > 0) {
    if (now >= skipFlashUntil) {
      skipFlashUntil = 0;
      if (!activeBoostKey && boostBadgeDOM) boostBadgeDOM.style.display = "none";
    } else if (boostBadgeDOM) {
      boostBadgeDOM.textContent = skipFlashText;
    }
  }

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
  } else {
    boostBadgeDOM.textContent = "★ Transparent " + (remaining / 1000).toFixed(1) + "s";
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
    if (!isSpace && pressed !== "j" && pressed !== "s") return;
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

  // Move cars/trucks
  lanes.forEach((lane) => {
    if (lane.type === "car" || lane.type === "truck") {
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
  if (
    !gameOver &&
    // Boosted chickens pass straight through traffic.
    !isPhasing() &&
    (lanes[currentLane].type === "car" ||
      lanes[currentLane].type === "truck")
  ) {
    const chickenMinX = chicken.position.x - (chickenSize * zoom) / 2;
    const chickenMaxX = chicken.position.x + (chickenSize * zoom) / 2;
    const vechicleLength = { car: 60, truck: 105 }[lanes[currentLane].type];
    const hasCollision = lanes[currentLane].vechicles.some((vechicle) => {
      const carMinX = vechicle.position.x - (vechicleLength * zoom) / 2;
      const carMaxX = vechicle.position.x + (vechicleLength * zoom) / 2;
      return chickenMaxX > carMinX && chickenMinX < carMaxX;
    });

    if (hasCollision) {
      playHitSound();
      restoreToLastGrassCheckpoint();
    }
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
