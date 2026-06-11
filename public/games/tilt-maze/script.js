Math.minmax = (value, limit) => Math.max(Math.min(value, limit), -limit);

const distance2D = (p1, p2) =>
  Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);

const getAngle = (p1, p2) => {
  let angle = Math.atan((p2.y - p1.y) / (p2.x - p1.x));
  if (p2.x - p1.x < 0) angle += Math.PI;
  return angle;
};

const closestItCanBe = (cap, ball) => {
  const angle = getAngle(cap, ball);
  const deltaX = Math.cos(angle) * (wallW / 2 + ballSize / 2);
  const deltaY = Math.sin(angle) * (wallW / 2 + ballSize / 2);
  return { x: cap.x + deltaX, y: cap.y + deltaY };
};

const rollAroundCap = (cap, ball) => {
  const impactAngle = getAngle(ball, cap);
  const heading = getAngle(
    { x: 0, y: 0 },
    { x: ball.velocityX, y: ball.velocityY }
  );
  const impactHeadingAngle = impactAngle - heading;
  const velocityMagnitude = distance2D(
    { x: 0, y: 0 },
    { x: ball.velocityX, y: ball.velocityY }
  );
  const velocityMagnitudeDiagonalToTheImpact =
    Math.sin(impactHeadingAngle) * velocityMagnitude;
  const closestDistance = wallW / 2 + ballSize / 2;
  const rotationAngle = Math.atan(
    velocityMagnitudeDiagonalToTheImpact / closestDistance
  );
  const deltaFromCap = {
    x: Math.cos(impactAngle + Math.PI - rotationAngle) * closestDistance,
    y: Math.sin(impactAngle + Math.PI - rotationAngle) * closestDistance,
  };

  const x = ball.x;
  const y = ball.y;
  const velocityX = ball.x - (cap.x + deltaFromCap.x);
  const velocityY = ball.y - (cap.y + deltaFromCap.y);
  const nextX = x + velocityX;
  const nextY = y + velocityY;

  return { x, y, velocityX, velocityY, nextX, nextY };
};

const slow = (number, difference) => {
  if (Math.abs(number) <= difference) return 0;
  if (number > difference) return number - difference;
  return number + difference;
};

const mazeElement = document.getElementById("maze");
const joystickHeadElement = document.getElementById("joystick-head");
const joystickElement = document.getElementById("joystick");
const noteElement = document.getElementById("note");
const timerElement = document.getElementById("timer");

/**************  SOUND EFFECTS (Web Audio, subtle)  **************/
let sfxCtx = null;
let lastTouchSfxTime = 0;

function getSfxCtx() {
  if (!sfxCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    sfxCtx = new Ctx();
  }
  if (sfxCtx.state === "suspended") sfxCtx.resume();
  return sfxCtx;
}

// Browsers require a user gesture before audio can play
["pointerdown", "keydown", "touchstart"].forEach((evt) =>
  window.addEventListener(evt, getSfxCtx, { once: true })
);

// Tiny soft "tick" when a ball touches a maze wall, plus a subtle vibration
function noteWallTouch(impactSpeed) {
  if (impactSpeed < 0.35) return; // ignore resting/grazing contact
  const now = performance.now();
  if (now - lastTouchSfxTime < 80) return;
  lastTouchSfxTime = now;

  const ctx = getSfxCtx();
  if (ctx) {
    const t = ctx.currentTime;
    const vol = Math.min(impactSpeed / 2.5, 1) * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1500, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.04);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  if (navigator.vibrate) navigator.vibrate(8);
}

let previousTimestamp;
let gameInProgress;
let mouseStartX;
let mouseStartY;
let accelerationX;
let accelerationY;
let frictionX;
let frictionY;

const pathW = 25;
const wallW = 10;
const ballSize = 10;
const debugMode = false;

let balls = [];
let ballElements = [];
let walls = [];
let wallElements = [];
let currentCols = 10;
let currentRows = 9;
let currentLevel = 1;
const maxLevels = 8;
const gameStartTimestamp = performance.now();
let stopGlobalTimer = false;
let completionPosted = false;

const postCompletionToParent = (timeMs) => {
  if (completionPosted) return;
  completionPosted = true;
  if (window.parent && window.parent !== window) {
    window.parent.postMessage(
      {
        type: "feud_game_complete",
        game: "tilt-maze",
        time_ms: timeMs,
        timeMs: timeMs,
      },
      "*"
    );
  }
};

const mulberry32 = (seed) => {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const gridToPixels = ({ column, row }) => ({
  x: column * (pathW + wallW) + (wallW / 2 + pathW / 2),
  y: row * (pathW + wallW) + (wallW / 2 + pathW / 2),
});

const levelDimensions = (level) => {
  const cols = Math.min(6 + Math.floor((level - 1) / 2), 15);
  const rows = Math.max(cols - 1, 6);
  return { cols, rows };
};

const generateWalls = (cols, rows, level) => {
  // Maze generation using recursive backtracker to ensure full connectivity.
  const rng = mulberry32(1000 + level * 999);

  const verticalWalls = Array.from({ length: cols + 1 }, () =>
    Array(rows).fill(true)
  ); // walls between columns
  const horizontalWalls = Array.from({ length: rows + 1 }, () =>
    Array(cols).fill(true)
  ); // walls between rows

  const visited = Array.from({ length: cols }, () => Array(rows).fill(false));

  const shuffleDirs = (dirs) => {
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    return dirs;
  };

  const carve = (cx, cy) => {
    visited[cx][cy] = true;
    const dirs = shuffleDirs(["N", "S", "E", "W"]);
    dirs.forEach((dir) => {
      let nx = cx;
      let ny = cy;
      if (dir === "N") ny -= 1;
      if (dir === "S") ny += 1;
      if (dir === "E") nx += 1;
      if (dir === "W") nx -= 1;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return;
      if (visited[nx][ny]) return;

      // knock down wall between (cx,cy) and (nx,ny)
      if (dir === "N") horizontalWalls[cy][cx] = false;
      if (dir === "S") horizontalWalls[cy + 1][cx] = false;
      if (dir === "E") verticalWalls[cx + 1][cy] = false;
      if (dir === "W") verticalWalls[cx][cy] = false;

      carve(nx, ny);
    });
  };

  carve(0, 0);

  const wallList = [];

  // Convert horizontal walls to drawable segments (merge consecutive walls in a row)
  for (let r = 0; r < rows + 1; r++) {
    let runStart = null;
    let runLength = 0;
    for (let c = 0; c < cols; c++) {
      if (horizontalWalls[r][c]) {
        if (runStart === null) runStart = c;
        runLength += 1;
      } else if (runLength > 0) {
        wallList.push({
          x: runStart * (pathW + wallW),
          y: r * (pathW + wallW),
          horizontal: true,
          length: runLength * (pathW + wallW),
        });
        runStart = null;
        runLength = 0;
      }
    }
    if (runLength > 0) {
      wallList.push({
        x: runStart * (pathW + wallW),
        y: r * (pathW + wallW),
        horizontal: true,
        length: runLength * (pathW + wallW),
      });
    }
  }

  // Convert vertical walls to drawable segments (merge consecutive walls in a column)
  for (let c = 0; c < cols + 1; c++) {
    let runStart = null;
    let runLength = 0;
    for (let r = 0; r < rows; r++) {
      if (verticalWalls[c][r]) {
        if (runStart === null) runStart = r;
        runLength += 1;
      } else if (runLength > 0) {
        wallList.push({
          x: c * (pathW + wallW),
          y: runStart * (pathW + wallW),
          horizontal: false,
          length: runLength * (pathW + wallW),
        });
        runStart = null;
        runLength = 0;
      }
    }
    if (runLength > 0) {
      wallList.push({
        x: c * (pathW + wallW),
        y: runStart * (pathW + wallW),
        horizontal: false,
        length: runLength * (pathW + wallW),
      });
    }
  }

  return wallList;
};

const uniqueKey = (pos) => `${pos.column}-${pos.row}`;

const getBallGridStarts = (count, cols, rows) => {
  const seen = new Set();
  const addPos = (pos, list) => {
    const key = uniqueKey(pos);
    if (!seen.has(key)) {
      seen.add(key);
      list.push(pos);
    }
  };

  const picks = [];
  const midCol = Math.floor(cols / 2);
  const midRow = Math.floor(rows / 2);

  [
    { column: 0, row: 0 },
    { column: cols - 1, row: 0 },
    { column: 0, row: rows - 1 },
    { column: cols - 1, row: rows - 1 },
    { column: midCol, row: 0 },
    { column: midCol, row: rows - 1 },
    { column: 0, row: midRow },
    { column: cols - 1, row: midRow },
  ].forEach((pos) => addPos(pos, picks));

  // Fill the perimeter with spaced positions
  for (let c = 1; c < cols - 1 && picks.length < count; c += 2) {
    addPos({ column: c, row: 0 }, picks);
    if (picks.length < count) addPos({ column: c, row: rows - 1 }, picks);
  }
  for (let r = 1; r < rows - 1 && picks.length < count; r += 2) {
    addPos({ column: 0, row: r }, picks);
    if (picks.length < count) addPos({ column: cols - 1, row: r }, picks);
  }

  // If still missing, sprinkle near corners inward
  let offset = 1;
  while (picks.length < count && offset < Math.min(cols, rows) - 1) {
    addPos({ column: offset, row: offset }, picks);
    addPos({ column: cols - 1 - offset, row: offset }, picks);
    addPos({ column: offset, row: rows - 1 - offset }, picks);
    addPos({ column: cols - 1 - offset, row: rows - 1 - offset }, picks);
    offset += 1;
  }

  return picks.slice(0, count);
};

const rebuildBalls = (ballCount) => {
  const starts = getBallGridStarts(ballCount, currentCols, currentRows);
  balls = starts.map((start) => {
    const { x, y } = gridToPixels(start);
    return { x, y, velocityX: 0, velocityY: 0 };
  });

  // Adjust DOM ball elements to match count
  while (ballElements.length < balls.length) {
    const ball = document.createElement("div");
    ball.setAttribute("class", "ball");
    mazeElement.appendChild(ball);
    ballElements.push(ball);
  }
  while (ballElements.length > balls.length) {
    const el = ballElements.pop();
    mazeElement.removeChild(el);
  }

  balls.forEach(({ x, y }, index) => {
    ballElements[index].style.cssText = `left: ${x}px; top: ${y}px; `;
  });
};

const rebuildWalls = () => {
  wallElements.forEach((el) => mazeElement.removeChild(el));
  wallElements = [];
  walls = generateWalls(currentCols, currentRows, currentLevel);
  walls.forEach(({ x, y, horizontal, length }) => {
    const wall = document.createElement("div");
    wall.setAttribute("class", "wall");
    wall.style.cssText = `
        left: ${x}px;
        top: ${y}px;
        width: ${wallW}px;
        height: ${length}px;
        transform: rotate(${horizontal ? -90 : 0}deg);
      `;
    mazeElement.appendChild(wall);
    wallElements.push(wall);
  });
};

const resizeMaze = () => {
  mazeElement.style.width = `${(pathW + wallW) * currentCols}px`;
  mazeElement.style.height = `${(pathW + wallW) * currentRows}px`;
};

const levelCounterElement = document.getElementById('level-counter');

const setLevelNote = () => {
  noteElement.innerHTML = `Level ${currentLevel} of ${maxLevels}: Click the joystick to start!
          <p>Move every ball to the center. Press space to reset this level.</p>`;
  noteElement.style.opacity = 1;
  if (levelCounterElement) levelCounterElement.textContent = `Level ${currentLevel}/${maxLevels}`;
};

const formatTime = (ms) => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centiseconds).padStart(2, "0")}`;
};

const setTimerDisplay = (ms) => {
  timerElement.textContent = formatTime(ms);
};

const tickGlobalTimer = (timestamp) => {
  if (stopGlobalTimer) return;
  setTimerDisplay(timestamp - gameStartTimestamp);
  requestAnimationFrame(tickGlobalTimer);
};

const resetGame = () => {
  previousTimestamp = undefined;
  gameInProgress = false;
  mouseStartX = undefined;
  mouseStartY = undefined;
  accelerationX = undefined;
  accelerationY = undefined;
  frictionX = undefined;
  frictionY = undefined;

  const { cols, rows } = levelDimensions(currentLevel);
  currentCols = cols;
  currentRows = rows;
  resizeMaze();
  rebuildWalls();
  const ballCount = 4 + Math.floor((currentLevel - 1) / 2);
  rebuildBalls(ballCount);

  mazeElement.style.transform = "rotateY(0deg) rotateX(0deg)";

  joystickHeadElement.style.cssText = `
        left: 0;
        top: 0;
        animation: glow;
        cursor: grab;
      `;

  setLevelNote();
};

resetGame();

const beginJoystickPress = (clientX, clientY) => {
  // Always re-anchor on a fresh press so the joystick doesn't "stick"
  // at a stale offset when the user releases and grabs it again.
  mouseStartX = clientX;
  mouseStartY = clientY;
  if (!gameInProgress) {
    gameInProgress = true;
    window.requestAnimationFrame(main);
    noteElement.style.opacity = 0;
  }
  joystickHeadElement.style.cssText = `
        left: 0;
        top: 0;
        animation: none;
        cursor: grabbing;
      `;
};

// Bind press handlers to the whole joystick circle (not just the small head)
// so the player can grab anywhere on the joystick to start dragging.
[joystickElement, joystickHeadElement].forEach((el) => {
  el.addEventListener("mousedown", function (event) {
    beginJoystickPress(event.clientX, event.clientY);
  });
  el.addEventListener("touchstart", function (event) {
    event.preventDefault();
    beginJoystickPress(event.touches[0].clientX, event.touches[0].clientY);
  });
});

// Releasing the joystick must clear the anchor and recenter the head, so
// the next press starts from a clean state instead of an out-of-range delta.
const releaseJoystick = () => {
  mouseStartX = undefined;
  mouseStartY = undefined;
  accelerationX = 0;
  accelerationY = 0;
  frictionX = 0;
  frictionY = 0;
  if (gameInProgress) {
    mazeElement.style.transform = "rotateY(0deg) rotateX(0deg)";
  }
  joystickHeadElement.style.cssText = `
        left: 0;
        top: 0;
        animation: none;
        cursor: grab;
      `;
};
window.addEventListener("mouseup", releaseJoystick);
window.addEventListener("touchend", releaseJoystick);
window.addEventListener("touchcancel", releaseJoystick);

window.addEventListener("mousemove", function (event) {
  if (mouseStartX === undefined) {
    // No active press — ignore stray mouse moves so the joystick doesn't
    // jump or stick at a stale offset.
    return;
  }
  if (!gameInProgress) {
    // Auto-start the game on the first mouse move so the player doesn't
    // have to click the joystick head first.
    gameInProgress = true;
    window.requestAnimationFrame(main);
    noteElement.style.opacity = 0;
    joystickHeadElement.style.cssText = `
          animation: none;
          cursor: grabbing;
        `;
  }
  if (gameInProgress) {
    const mouseDeltaX = -Math.minmax(mouseStartX - event.clientX, 15);
    const mouseDeltaY = -Math.minmax(mouseStartY - event.clientY, 15);

    joystickHeadElement.style.cssText = `
          left: ${mouseDeltaX}px;
          top: ${mouseDeltaY}px;
          animation: none;
          cursor: grabbing;
        `;

    const rotationY = mouseDeltaX * 0.8;
    const rotationX = mouseDeltaY * 0.8;

    mazeElement.style.transform = `rotateY(${rotationY}deg) rotateX(${-rotationX}deg)`;

    const gravity = 3.5;
    const friction = 0.01;

    accelerationX = gravity * Math.sin((rotationY / 180) * Math.PI);
    accelerationY = gravity * Math.sin((rotationX / 180) * Math.PI);
    frictionX = gravity * Math.cos((rotationY / 180) * Math.PI) * friction;
    frictionY = gravity * Math.cos((rotationX / 180) * Math.PI) * friction;
  }
});

window.addEventListener("touchmove", function (event) {
  if (mouseStartX === undefined) {
    // No active touch on the joystick — ignore stray scroll/swipe moves.
    return;
  }
  if (!gameInProgress) {
    // Auto-start the game on the first touch move so the player doesn't
    // have to tap the joystick head first.
    event.preventDefault();
    gameInProgress = true;
    window.requestAnimationFrame(main);
    noteElement.style.opacity = 0;
    joystickHeadElement.style.cssText = `
          animation: none;
          cursor: grabbing;
        `;
  }
  if (gameInProgress) {
    event.preventDefault();
    const mouseDeltaX = -Math.minmax(mouseStartX - event.touches[0].clientX, 15);
    const mouseDeltaY = -Math.minmax(mouseStartY - event.touches[0].clientY, 15);

    joystickHeadElement.style.cssText = `
          left: ${mouseDeltaX}px;
          top: ${mouseDeltaY}px;
          animation: none;
          cursor: grabbing;
        `;

    const rotationY = mouseDeltaX * 0.8;
    const rotationX = mouseDeltaY * 0.8;

    mazeElement.style.transform = `rotateY(${rotationY}deg) rotateX(${-rotationX}deg)`;

    const gravity = 3.5;
    const friction = 0.01;

    accelerationX = gravity * Math.sin((rotationY / 180) * Math.PI);
    accelerationY = gravity * Math.sin((rotationX / 180) * Math.PI);
    frictionX = gravity * Math.cos((rotationY / 180) * Math.PI) * friction;
    frictionY = gravity * Math.cos((rotationX / 180) * Math.PI) * friction;
  }
});

window.addEventListener("keydown", function (event) {
  if (event.key !== " ") return;
  event.preventDefault();
  resetGame();
});

function main(timestamp) {
  if (!gameInProgress) return;

  if (previousTimestamp === undefined) {
    previousTimestamp = timestamp;
    window.requestAnimationFrame(main);
    return;
  }

  const maxVelocity = 2.5;
  const timeElapsed = (timestamp - previousTimestamp) / 16;

  if (accelerationX != undefined && accelerationY != undefined) {
    const velocityChangeX = accelerationX * timeElapsed;
    const velocityChangeY = accelerationY * timeElapsed;
    const frictionDeltaX = frictionX * timeElapsed;
    const frictionDeltaY = frictionY * timeElapsed;

    balls.forEach((ball) => {
      if (velocityChangeX === 0) {
        ball.velocityX = slow(ball.velocityX, frictionDeltaX);
      } else {
        ball.velocityX = ball.velocityX + velocityChangeX;
        ball.velocityX =
          ball.velocityX - Math.sign(velocityChangeX) * frictionDeltaX;
        ball.velocityX = Math.minmax(ball.velocityX, maxVelocity);
      }

      if (velocityChangeY === 0) {
        ball.velocityY = slow(ball.velocityY, frictionDeltaY);
      } else {
        ball.velocityY = ball.velocityY + velocityChangeY;
        ball.velocityY =
          ball.velocityY - Math.sign(velocityChangeY) * frictionDeltaY;
        ball.velocityY = Math.minmax(ball.velocityY, maxVelocity);
      }

      ball.nextX = ball.x + ball.velocityX;
      ball.nextY = ball.y + ball.velocityY;

      if (debugMode) console.log("tick", ball);

      walls.forEach((wall, wi) => {
        if (wall.horizontal) {
          if (
            ball.nextY + ballSize / 2 >= wall.y - wallW / 2 &&
            ball.nextY - ballSize / 2 <= wall.y + wallW / 2
          ) {
            const wallStart = {
              x: wall.x,
              y: wall.y,
            };
            const wallEnd = {
              x: wall.x + wall.length,
              y: wall.y,
            };

            if (
              ball.nextX + ballSize / 2 >= wallStart.x - wallW / 2 &&
              ball.nextX < wallStart.x
            ) {
              const distance = distance2D(wallStart, {
                x: ball.nextX,
                y: ball.nextY,
              });
              if (distance < ballSize / 2 + wallW / 2) {
                if (debugMode && wi > 4)
                  console.warn("too close h head", distance, ball);

                const closest = closestItCanBe(wallStart, {
                  x: ball.nextX,
                  y: ball.nextY,
                });
                const rolled = rollAroundCap(wallStart, {
                  x: closest.x,
                  y: closest.y,
                  velocityX: ball.velocityX,
                  velocityY: ball.velocityY,
                });

                Object.assign(ball, rolled);
              }
            }

            if (
              ball.nextX - ballSize / 2 <= wallEnd.x + wallW / 2 &&
              ball.nextX > wallEnd.x
            ) {
              const distance = distance2D(wallEnd, {
                x: ball.nextX,
                y: ball.nextY,
              });
              if (distance < ballSize / 2 + wallW / 2) {
                if (debugMode && wi > 4)
                  console.warn("too close h tail", distance, ball);

                const closest = closestItCanBe(wallEnd, {
                  x: ball.nextX,
                  y: ball.nextY,
                });
                const rolled = rollAroundCap(wallEnd, {
                  x: closest.x,
                  y: closest.y,
                  velocityX: ball.velocityX,
                  velocityY: ball.velocityY,
                });

                Object.assign(ball, rolled);
              }
            }

            if (ball.nextX >= wallStart.x && ball.nextX <= wallEnd.x) {
              if (ball.nextY < wall.y) {
                ball.nextY = wall.y - wallW / 2 - ballSize / 2;
              } else {
                ball.nextY = wall.y + wallW / 2 + ballSize / 2;
              }
              ball.y = ball.nextY;
              noteWallTouch(Math.abs(ball.velocityY));
              ball.velocityY = -ball.velocityY / 3;

              if (debugMode && wi > 4) console.error("crossing h line, HIT", ball);
            }
          }
        } else {
          if (
            ball.nextX + ballSize / 2 >= wall.x - wallW / 2 &&
            ball.nextX - ballSize / 2 <= wall.x + wallW / 2
          ) {
            const wallStart = {
              x: wall.x,
              y: wall.y,
            };
            const wallEnd = {
              x: wall.x,
              y: wall.y + wall.length,
            };

            if (
              ball.nextY + ballSize / 2 >= wallStart.y - wallW / 2 &&
              ball.nextY < wallStart.y
            ) {
              const distance = distance2D(wallStart, {
                x: ball.nextX,
                y: ball.nextY,
              });
              if (distance < ballSize / 2 + wallW / 2) {
                if (debugMode && wi > 4)
                  console.warn("too close v head", distance, ball);

                const closest = closestItCanBe(wallStart, {
                  x: ball.nextX,
                  y: ball.nextY,
                });
                const rolled = rollAroundCap(wallStart, {
                  x: closest.x,
                  y: closest.y,
                  velocityX: ball.velocityX,
                  velocityY: ball.velocityY,
                });

                Object.assign(ball, rolled);
              }
            }

            if (
              ball.nextY - ballSize / 2 <= wallEnd.y + wallW / 2 &&
              ball.nextY > wallEnd.y
            ) {
              const distance = distance2D(wallEnd, {
                x: ball.nextX,
                y: ball.nextY,
              });
              if (distance < ballSize / 2 + wallW / 2) {
                if (debugMode && wi > 4)
                  console.warn("too close v tail", distance, ball);

                const closest = closestItCanBe(wallEnd, {
                  x: ball.nextX,
                  y: ball.nextY,
                });
                const rolled = rollAroundCap(wallEnd, {
                  x: closest.x,
                  y: closest.y,
                  velocityX: ball.velocityX,
                  velocityY: ball.velocityY,
                });

                Object.assign(ball, rolled);
              }
            }

            if (ball.nextY >= wallStart.y && ball.nextY <= wallEnd.y) {
              if (ball.nextX < wall.x) {
                ball.nextX = wall.x - wallW / 2 - ballSize / 2;
              } else {
                ball.nextX = wall.x + wallW / 2 + ballSize / 2;
              }
              ball.x = ball.nextX;
              noteWallTouch(Math.abs(ball.velocityX));
              ball.velocityX = -ball.velocityX / 3;

              if (debugMode && wi > 4) console.error("crossing v line, HIT", ball);
            }
          }
        }
      });

      ball.x = ball.x + ball.velocityX;
      ball.y = ball.y + ball.velocityY;
    });

    balls.forEach(({ x, y }, index) => {
      ballElements[index].style.cssText = `left: ${x}px; top: ${y}px; `;
    });
  }

  const center = {
    x: ((pathW + wallW) * currentCols) / 2,
    y: ((pathW + wallW) * currentRows) / 2,
  };

  if (balls.every((ball) => distance2D(ball, center) < 70 / 2)) {
    gameInProgress = false;
    if (currentLevel < maxLevels) {
      const completed = currentLevel;
      currentLevel += 1;
      resetGame();
      noteElement.innerHTML = `Level ${completed} complete! Click the joystick to start Level ${currentLevel}.`;
      noteElement.style.opacity = 1;
    } else {
      stopGlobalTimer = true;
      const totalTime = performance.now() - gameStartTimestamp;
      const seconds = Math.floor(totalTime / 1000);
      const centiseconds = Math.floor((totalTime % 1000) / 10);
      const ms = centiseconds.toString().padStart(2, '0');
      postCompletionToParent(totalTime);
      noteElement.innerHTML = `Congrats, you did it! All ${maxLevels} levels finished in ${seconds}.${ms} seconds!`;
      noteElement.style.opacity = 1;
    }
  } else {
    previousTimestamp = timestamp;
    window.requestAnimationFrame(main);
  }
}

// start global timer loop immediately
requestAnimationFrame(tickGlobalTimer);
