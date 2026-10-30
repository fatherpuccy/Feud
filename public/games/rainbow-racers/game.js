/*remap

_SYNTAX,a
false,0
true,1
null,0
const,let
Infinity,1e9

_MISC,a
_index,a
_position,b
_isStartFinish,c
_vertices,d
_indices,e
_checkpoints,f
_splinePoints,g
_slipPads,h
_padRadius,i
_idx,j
_padLane,k

_AUDIO,a
_module,a
_loop,b
_samples,c
_buffer,d
_gainNode,e
_timer,f

_CAR,a
_name,a
_accentColor,b
_carVAO,c
_laneOffset,d
_baseOffset,e
_targetOffset,f
_acceleration,g
_braking,h
_maxSpeed,i
_turnSpeed,j
_yaw,k
_pitch,l
_roll,m
_speed,n
_racePosition,o
_lap,p
_audio,q
_currentLapTime,r
_points,s
_finished,t
_skill,u
_steer,v
_lastYaw,w
_nextCheckpointIdx,x
_lastIdx,y
_nextPad,z
_progress,A
_uid,C

_CARS/PARTICLES
_x,X
_y,Y
_z,Z

_PARTICLES,a
_vx,a
_vy,b
_vz,c
_life,d
_size,e
_color,f

_TRACKDEFS,a
_trackName,a
_radius,b
_numPoints,c
_hillAmp1,d
_hillAmp2,e
_seed,f
_trackWidth,g
_checkPointCount,h
_aiCarCount,i
_aiSpeed,j
_aiSkill,k
_numberOfLaps,l
_boosterCount,m
_gradient,n

_SHADERS,a
_vUv,A
_aColor,B
_vColor,C
_aPos,D
_uPos,E
_vPos,G
_pt,I
_worldPos,J
_skyY,K
_uCamEye,L
_uCamLook,M
_uSky,O
_uRot,R
_uLean,S
_rel,T
_diff,U
_depth,V
_fogColor,W
_fog,X
_lightDir,Y
_light,Z

*/

/*
  Rainbow Racers, adapted for the Feud Game Library.

  Original game by Antix Development for js13k 2026, MIT licensed (see LICENSE).
  Feud changes, shared with the rest of the library:
    - no menus: the page opens on the grid of one fixed race
    - the race starts when the Feud countdown ends (feud_game_start)
    - fixed 60 Hz simulation, so display refresh rate cannot change race speed
    - opponents use a seeded RNG, so every player faces the same field
    - auto-run with steering on keys or by holding a side of the screen
    - crossing the line after the last lap posts
      { type: "feud_game_complete", game, time_ms } to the host
*/

const GAME_SLUG = 'rainbow-racers';

const KEY_ALIASES = { arrowleft: 'a', arrowright: 'd', arrowup: 'w', arrowdown: 's' };
const keyName = e => {
  const k = String(e.key || '').toLowerCase();
  return KEY_ALIASES[k] || k;
};

onkeydown = e => {
  if (/^Arrow/.test(e.key) || e.key === ' ') e.preventDefault();
  keys[keyName(e)] = true;
  resumeAudio();
};
onkeyup = e => keys[keyName(e)] = false;

// Touch/mouse steering: +1 while only the left half is held, -1 for the right.
let touchSteer = 0;
const steerPointers = new Map();

const updateTouchSteer = e => {
  let left = 0, right = 0;
  steerPointers.forEach(x => (x < innerWidth / 2) ? left = 1 : right = 1);
  touchSteer = (left === right) ? 0 : left ? 1 : -1;
};

const releasePointer = e => {
  steerPointers.delete(e.pointerId);
  updateTouchSteer();
};

addEventListener('pointerdown', e => {
  // Mouse keeps its default so a click still focuses the frame for the keyboard.
  if (e.pointerType !== 'mouse') e.preventDefault();
  steerPointers.set(e.pointerId, e.clientX);
  updateTouchSteer();
  resumeAudio();
}, { passive: false });

addEventListener('pointermove', e => {
  if (!steerPointers.has(e.pointerId)) return;
  steerPointers.set(e.pointerId, e.clientX);
  updateTouchSteer();
});

addEventListener('pointerup', releasePointer);
addEventListener('pointercancel', releasePointer);
addEventListener('pointerout', e => { if (!e.relatedTarget) releasePointer(e); });

onblur = e => {
  for (const k in keys) keys[k] = false;
  steerPointers.clear();
  touchSteer = 0;
};

const PREGAME_MENU  = 0;
const MAIN_MENU     = 1;
const OPTIONS_MENU  = 2;
const INSTANT_MENU  = 3;
const CAMPAIGN_MENU = 4;
const HUD_MENU      = 5;
const ENDGAME_MENU  = 6;

//#region GEOMETRY

const addQuad = (verts, indices, cx, cy, cz, size, color) => {
  const vStart = verts.length / 6;
  const s = size / 2;
  verts.push(
    cx - s, cy, cz - s, ...color,
    cx + s, cy, cz - s, ...color,
    cx + s, cy, cz + s, ...color,
    cx - s, cy, cz + s, ...color
  );
  indices.push(vStart, vStart + 1, vStart + 2, vStart, vStart + 2, vStart + 3);
};

const addBox = (verts, indices, cx, cy, cz, w, h, d, R = 0, color, U, F) => {

  const BOX_BASE = [
    -0.5,-0.5, 0.5,  0.5,-0.5, 0.5,  0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    0.5,-0.5,-0.5, -0.5,-0.5,-0.5, -0.5, 0.5,-0.5,  0.5, 0.5,-0.5,
    -0.5, 0.5,-0.5, -0.5, 0.5, 0.5,  0.5, 0.5, 0.5,  0.5, 0.5,-0.5,
    -0.5,-0.5,-0.5,  0.5,-0.5,-0.5,  0.5,-0.5, 0.5, -0.5,-0.5, 0.5,
    0.5,-0.5, 0.5,  0.5,-0.5,-0.5,  0.5, 0.5,-0.5,  0.5, 0.5, 0.5,
    -0.5,-0.5,-0.5, -0.5,-0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5,-0.5
  ];

  const vStart = verts.length / 6;

  // If R is a rotation angle (number), compute the standard Y-rotation basis vectors.
  if (typeof R === 'number') {
    const c = Math.cos(R), s = Math.sin(R);
    R = [c, 0, s]; U = [0, 1, 0]; F = [-s, 0, c];
  }

  for (let i = 0; i < 24; i++) {
    const lx = BOX_BASE[i * 3] * w;
    const ly = BOX_BASE[i * 3 + 1] * h;
    const lz = BOX_BASE[i * 3 + 2] * d;

    // Transform local box space using basis vectors R, U, F.
    verts.push(
      cx + lx * R[0] + ly * U[0] + lz * F[0],
      cy + lx * R[1] + ly * U[1] + lz * F[1],
      cz + lx * R[2] + ly * U[2] + lz * F[2],
      ...color
    );
  }

  for (let i = 0; i < 6; i++) {
    const o = vStart + i * 4;
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
};

// Generates spline control points for closed-loop racetrack.
const generateTrack = (baseRadius, numPoints, hillAmplitude1, hillAmplitude2) => {

  controlPoints = [];

  const cx = cy = 0;

  // Wave Frequencies: Determines bend density around the 360° circle.
  const f1 = 2 + randomFloat(); // Primary layout wave (~2 to 3 major turns).
  const f2 = 3 + randomFloat(); // Secondary layout wave (~3 to 4 minor chicanes).

  // Phase Shifts (0 to ~2π): Offsets wave starting positions for unique layouts.
  const p1 = randomFloat() * 6;
  const p2 = randomFloat() * 6;

  // Feud: third wave — 5 to 7 lobes of tighter, linked turns.
  const f3 = 5 + ((randomFloat() * 3) | 0);
  const p3 = randomFloat() * 6;

  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2; // Step angle uniformly around the full circle in radians.
    let v = Math.sin(angle * f1 + p1) * 520 + Math.sin(angle * f2 + p2) * 280 + Math.sin(angle * f3 + p3) * 150; // Radial perturbation: major turn wave + minor chicane wave + Feud's switchback wave.
    if (v < 0) v *= 1.1; // Asymmetry: Sharpen inward turns (hairpins) slightly more than outward curves.
    const r = Math.max(850, baseRadius + v); // Final radius with safety clamp to prevent self-intersecting center pinches.
    const y = Math.sin(angle * 2 + p1) * hillAmplitude1 + Math.cos(angle * 5 + p2) * hillAmplitude2; // Vertical elevation: Overlapping waves create seamless looping hills.
    controlPoints.push([cx + Math.cos(angle) * r, y, cy + Math.sin(angle) * r]); // Polar-to-Cartesian 3D coordinate conversion [X, Y, Z].
  }

  // return controlPoints;
};

// build track mesh.
const buildTrackMesh = (earlyExit = false) => {
  
  const catmullRom = (p0, p1, p2, p3, t) => {
    const t2 = t * t, t3 = t2 * t;
    const c0 = -t + 2 * t2 - t3;
    const c1 = 2 - 5 * t2 + 3 * t3;
    const c2 = t + 4 * t2 - 3 * t3;
    const c3 = -t2 + t3;
    return p0.map((v, i) => 0.5 * (v * c0 + p1[i] * c1 + p2[i] * c2 + p3[i] * c3));
  };

  const segmentsPerSpan = 30;

  const N = controlPoints.length;
  splinePoints = [];

  for (let i = 0; i < N; i++) {
    const p0 = controlPoints[(i - 1 + N) % N];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % N];
    const p3 = controlPoints[(i + 2) % N];
    for (let s = 0; s < segmentsPerSpan; s++) {
      splinePoints.push(catmullRom(p0, p1, p2, p3, s / segmentsPerSpan));
    }
  }

  totalSplinePoints = splinePoints.length; // Set global variable.

  if (earlyExit) return; // Exit early if generating an instant race track.

  const vertices = [];
  const indices = [];

  for (let i = 0; i < totalSplinePoints; i++) {
    const prev = splinePoints[(i - 1 + totalSplinePoints) % totalSplinePoints];
    const next = splinePoints[(i + 1) % totalSplinePoints];
    const curr = splinePoints[i];

    const dx = next[0] - prev[0], dz = next[2] - prev[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;

    for (let k = 0; k < 7; k++) {
      const fracLeft = (k / 7 - 0.5) * 2;
      const fracRight = ((k + 1) / 7 - 0.5) * 2;
      const color = ROYGBIV[k];

      vertices.push(curr[0] + nx * halfTrack * fracLeft, curr[1], curr[2] + nz * halfTrack * fracLeft, ...color);
      vertices.push(curr[0] + nx * halfTrack * fracRight, curr[1], curr[2] + nz * halfTrack * fracRight, ...color);

      const idx = (i * 7 + k) * 2;
      const nextIdx = (((i + 1) % totalSplinePoints) * 7 + k) * 2;

      indices.push(idx, idx + 1, nextIdx, nextIdx, idx + 1, nextIdx + 1);
    }
  }

  trackData = {
    _vertices: new Float32Array(vertices),
    _indices: new Uint16Array(indices),
    _splinePoints: splinePoints
  };
};

// Build checkpoints.
// Note: Are the really good enough? They could be more "rainbow" themed, especially the start/finish line!!
const buildCheckpointsMesh = checkPointCount => {
  const vertices = [], indices = [];
  const _checkpoints = [];
  const step = (totalSplinePoints / checkPointCount) || 0;

  for (let i = 0; i < checkPointCount; i++) {
    const _index = i * step;
    const _position = splinePoints[_index];
    const next = splinePoints[(_index + 1) % totalSplinePoints];

    const dx = next[0] - _position[0];
    const dz = next[2] - _position[2];
    const len = Math.hypot(dx, dz) || 1;

    // Basis Vectors along track orientation.
    const F = [dx / len, 0, dz / len]; // Forward.
    const U = [0, 1, 0];               // Up.
    const R = [F[2], 0, -F[0]];        // Right (perpendicular across track).

    // const rotY = Math.atan2(dx, dz);
    const _isStartFinish = (i === 0);
    // checkpoints.push({ _index: idx, pos: curr, rotY, isStartFinish });
    _checkpoints.push({ _index, _position, _isStartFinish});

    const thickness = 24;
    const gateWidth = trackWidth + 120;
    const gateHeight = trackWidth + 26; // TRACK_WIDTH + 50 - thickness.

    const colPillar = _isStartFinish ? [0.25, 0.25, 0.3] : [0.1, 0.8, 0.95];
    const colTop = _isStartFinish ? [0.95, 0.85, 0.15] : [0.2, 0.95, 1.0];
    const colBottom = _isStartFinish ? [0.2, 0.2, 0.2] : [0.05, 0.65, 0.85];

    const halfW = gateWidth / 2;
    const halfH = gateHeight / 2;
    const baseY = _position[1] - halfH;

    [
      [-halfW, halfH, 0, thickness, gateHeight + thickness, thickness, colPillar], // Left Pillar.
      [ halfW, halfH, 0, thickness, gateHeight + thickness, thickness, colPillar], // Right Pillar.
      [ 0, gateHeight + thickness, 0, gateWidth + thickness, thickness, thickness, colTop], // Top Crossbar.
      [ 0, -thickness, 0, gateWidth + thickness, thickness, thickness, colBottom] // Bottom Crossbar.
    ].forEach(([lx, ly, lz, w, h, d, col]) => {
      addBox(
        vertices, indices,
        _position[0] + lx * R[0], baseY + ly, _position[2] + lx * R[2],
        w, h, d, R, col, U, F
      );
    });
  }

  return {
    _vertices: new Float32Array(vertices),
    _indices: new Uint16Array(indices),
    _checkpoints
  };
};

// Feud: the gold pads are hazards, not boosters. Each one slides left and
// right across the rainbow on its own slow sweep, and a unicorn that touches
// one is knocked back down the track (see setBack). Each pad is its own little
// mesh around the origin, drawn at wherever it has slid to this tick, since a
// pad baked into the track mesh could not move. Everything about the sweep
// comes off the seeded track RNG and a tick count, so the pads dance
// identically for every player and only driving decides the time.
const buildSlipPadsMesh = padCount => {
  const _slipPads = [];
  const step = totalSplinePoints / padCount;

  const padWidth = trackWidth / 7;  // Exactly 1 rainbow stripe wide.
  const padLength = trackWidth / 3; // Extended length along track direction.
  const padHeight = 0.3; // Thin flush strip above asphalt.

  for (let b = 0; b < padCount; b++) {
    const vertices = [], indices = [];
    // Step along track points.
    const _idx = Math.floor((b + 0.5) * step) % totalSplinePoints;
    const curr = splinePoints[_idx];
    const next = splinePoints[(_idx + 1) % totalSplinePoints];

    const dx = next[0] - curr[0];
    const dy = next[1] - curr[1];
    const dz = next[2] - curr[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const lenXZ = Math.hypot(dx, dz) || 1;

    // 3D Basis vectors incorporating track slope/pitch.
    const F = [dx / len, dy / len, dz / len];
    const R = [dz / lenXZ, 0, -dx / lenXZ];
    const U = [
      -dx * dy / (len * lenXZ),
      lenXZ / len,
      -dz * dy / (len * lenXZ)
    ];

    // Anchor on the centre line, slightly above the surface to prevent
    // Z-fighting. The pad slides away from here along R every tick.
    const anchorX = curr[0] + U[0] * 0.3;
    const anchorY = curr[1] + U[1] * 0.3;
    const anchorZ = curr[2] + U[2] * 0.3;

    // Built around the origin so it can be drawn wherever it has slid to.
    addBox(
      vertices, indices,
      0, 0, 0,
      padWidth, padHeight, padLength,
      R, ROYGBIV[COLOR_GOLD], U, F
    );

    // How far across it sweeps, and how fast. The sweep stays clear of the
    // edge so a pad never hangs off the rainbow, and the periods are all
    // different so the five of them never fall into step.
    const travel = (halfTrack - padWidth * 0.75) * (0.55 + randomFloat() * 0.45);
    const periodTicks = (4 + randomFloat() * 5) * 60;
    const phase = randomFloat() * Math.PI * 2;

    _slipPads.push({
      _mesh: { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) },
      _vao: null,
      _anchorX: anchorX, _anchorY: anchorY, _anchorZ: anchorZ,
      _rx: R[0], _rz: R[2],
      _travel: travel,
      _rate: Math.PI * 2 / periodTicks,
      _phase: phase,
      // Where it is right now, and how far off the centre line that is.
      x: anchorX + R[0] * Math.sin(phase) * travel,
      y: anchorY,
      z: anchorZ + R[2] * Math.sin(phase) * travel,
      _padLane: Math.sin(phase) * travel,
      _padRadius: padWidth * 0.95,
      _idx,
      // Golden Touch pulls a pad off its sweep and into the player's lane.
      // _pull blends from the sweep (0) to that lane (1); _laneLimit is the
      // widest it may go, the same edge clearance the sweep keeps.
      _pull: 0,
      _pullLane: 0,
      _laneLimit: halfTrack - padWidth * 0.75,
    });
  }

  return { _slipPads };
};

// Slide every pad along its own sweep. Driven by the simulation tick rather
// than a wall clock, so the pads are in the same place at the same point of
// the race for everybody.
//
// While Golden Touch is hunting, the next pad ahead of the player leaves its
// sweep and slides into the player's lane, so they run into it rather than
// having to chase it. Once released it eases back onto its sweep instead of
// snapping there.
const GOLDEN_PULL_RATE = 0.03;
const GOLDEN_RELEASE_RATE = 0.01;

const updateSlipPads = e => {
  const target = goldenTargetPad();
  slipPadData._slipPads.forEach(pad => {
    const sweep = Math.sin(simTick * pad._rate + pad._phase) * pad._travel;
    if (pad === target) {
      pad._pull = Math.min(1, pad._pull + GOLDEN_PULL_RATE);
      const lane = (playerCar._x - pad._anchorX) * pad._rx + (playerCar._z - pad._anchorZ) * pad._rz;
      pad._pullLane = Math.max(-pad._laneLimit, Math.min(pad._laneLimit, lane));
    } else if (pad._pull > 0) {
      pad._pull = Math.max(0, pad._pull - GOLDEN_RELEASE_RATE);
    }
    pad._padLane = sweep + (pad._pullLane - sweep) * pad._pull;
    pad.x = pad._anchorX + pad._rx * pad._padLane;
    pad.z = pad._anchorZ + pad._rz * pad._padLane;
  });
};

// Feud: the rails Rainbow Rails puts up along both edges of the rainbow. Built
// once with the track and only drawn while that boost runs. One low box per
// spline segment per side, banded through the rainbow's colours. Split into
// as many meshes as it takes to keep each under the 16-bit index limit.
const buildRailsMeshes = e => {
  const meshes = [];
  let vertices = [], indices = [];
  const flush = () => {
    if (indices.length) meshes.push({ _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) });
    vertices = []; indices = [];
  };

  const railWidth = 3, railHeight = 6;
  const offset = halfTrack + railWidth / 2;

  for (let i = 0; i < totalSplinePoints; i++) {
    const curr = splinePoints[i];
    const next = splinePoints[(i + 1) % totalSplinePoints];
    const dx = next[0] - curr[0], dy = next[1] - curr[1], dz = next[2] - curr[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const lenXZ = Math.hypot(dx, dz) || 1;
    const F = [dx / len, dy / len, dz / len];
    const R = [dz / lenXZ, 0, -dx / lenXZ];
    const U = [0, 1, 0];
    const color = ROYGBIV[(i >> 1) % 7];

    for (const side of [-1, 1]) {
      if (vertices.length / 6 + 24 > 65535) flush();
      addBox(
        vertices, indices,
        (curr[0] + next[0]) / 2 + R[0] * offset * side,
        (curr[1] + next[1]) / 2 + railHeight / 2,
        (curr[2] + next[2]) / 2 + R[2] * offset * side,
        railWidth, railHeight, len + 1,
        R, color, U, F
      );
    }
  }
  flush();
  return meshes;
};

// Fluff up the clouds.
const buildOuterCloudsMesh = e => {

  const maxDistance = 1e4;
  const yRange =  [-1300, 1300]; // No lower, or menu clouds look wonky (well wonkier LOL).

  const vertices = [];
  const indices = [];

  const minY = yRange[0], maxY = yRange[1];
  const minDist = (trackWidth / 2) + 350;

  for (let i = 0; i < totalSplinePoints; i += 3) {
    const pt = splinePoints[i];
    const distFromCenter = Math.hypot(pt[0], pt[2]) || 1;
    const outX = pt[0] / distFromCenter, outZ = pt[2] / distFromCenter;

    const cloudDist = minDist + Math.random() * Math.max(0, maxDistance - minDist);
    const cloudX = pt[0] + outX * cloudDist;
    const cloudZ = pt[2] + outZ * cloudDist;
    const cloudY = minY + Math.random() * (maxY - minY);

    const subBoxes = 2 + (Math.random() * 4) || 0;
    for (let b = 0; b < subBoxes; b++) {
      const bx = cloudX + (Math.random() - 0.5) * 140;
      const by = cloudY + (Math.random() - 0.5) * 50;
      const bz = cloudZ + (Math.random() - 0.5) * 140;

      const scaleMult = 1.0 + (cloudDist / 1200);
      const bw = (100 + Math.random() * 140) * scaleMult;
      const bh = (40 + Math.random() * 70) * scaleMult;
      const bd = (90 + Math.random() * 120) * scaleMult;

      const shade = 0.90 + Math.random() * 0.10;
      addBox(vertices, indices, bx, by, bz, bw, bh, bd, 0, [shade, shade * 0.98, shade * 1.02]);
      
      // boxes.push({ x: bx, z: bz, w: bw, d: bd });
    }
  }

  return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) };
  // return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices), boxes };
};

// Erect my namesakes!
const buildInnerCliffMesh = e => {
  const vertices = [];
  const indices = [];
  // const boxes = [];

  // Note: Possibly could prune/tweak to save bytes.
  const stonePalette = [
    [0.46, 0.48, 0.52], 
    [0.52, 0.48, 0.55], 
    [0.66, 0.48, 0.45], 
    [0.40, 0.42, 0.46], 
    [0.60, 0.54, 0.52], 
  ];

  const innerOffsetDist = trackWidth / 2 + 180; // Distance inward from track center.
  const minPillarSpacing = 150; // Minimum space between pillars along inner ring.

  let lastPlacedX = lastPlacedZ = -1e9;

  for (let i = 0; i < totalSplinePoints; i++) {
    const prev = splinePoints[(i - 1 + totalSplinePoints) % totalSplinePoints];
    const next = splinePoints[(i + 1) % totalSplinePoints];
    const curr = splinePoints[i];

    // Calculate local track direction (tangent).
    const dx = next[0] - prev[0];
    const dz = next[2] - prev[2];
    const len = Math.hypot(dx, dz) || 1;

    // Determine inward vector perpendicular to track direction.
    let nx = -dz / len;
    let nz = dx / len;
    const dotProduct = (curr[0] * nx + curr[2] * nz);
    if (dotProduct > 0) {
      nx = -nx;
      nz = -nz;
    }

    // Compute position on the "inner track" offset line.
    const cliffX = curr[0] + nx * innerOffsetDist;
    const cliffZ = curr[2] + nz * innerOffsetDist;

    // Enforce minimum arc-length distance spacing along the inner ring.
    const distFromLast = Math.hypot(cliffX - lastPlacedX, cliffZ - lastPlacedZ);
    if (distFromLast < minPillarSpacing) {
      continue; // Skip if too close to the previous pillar.
    }

    // Box size & corner radius.
    const bw = 70 + Math.random() * 75;
    const bd = 70 + Math.random() * 75;
    const boxRadius = Math.hypot(bw, bd) / 2; // Max distance from box center to its corners.

    // Track Safety Distance Check: ensure pillar won't encroach on ANY track point.
    const minSafeDist = (trackWidth / 2) + boxRadius + 30; // 30 unit safety buffer.
    const minSafeDistSq = minSafeDist * minSafeDist;

    let encroaches = false;
    for (let s = 0; s < totalSplinePoints; s++) {
      const sp = splinePoints[s];
      const sdx = cliffX - sp[0];
      const sdz = cliffZ - sp[2];
      if (sdx * sdx + sdz * sdz < minSafeDistSq) {
        encroaches = true;
        break; // Pillar center is too close to track segment s.
      }
    }

    if (encroaches) {
      continue; // Skip this pillar to keep track apex clear.
    }

    lastPlacedX = cliffX;
    lastPlacedZ = cliffZ;

    // Spawn safe pillar.
    const bh = 1400 + Math.random() * 800;
    const by = -1500 + bh / 2;

    const baseCol = stonePalette[Math.floor(Math.random() * stonePalette.length)];
    const shade = 0.85 + Math.random() * 0.25;
    const color = [baseCol[0] * shade, baseCol[1] * shade, baseCol[2] * shade];

    const rotY = Math.random() * 7;

    addBox(vertices, indices, cliffX, by, cliffZ, bw, bh, bd, rotY, color);
    // boxes.push({ x: cliffX, z: cliffZ, w: bw, d: bd });
  }

  return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) };
  // return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices), boxes };
};

// Create a mesh from the given data.
const createCarMesh = accentIdx => {
 const accentColor = ROYGBIV[accentIdx];

  const vertices = [], indices = [];

  [
    [-3, -2, -5, 3, 2, 4, 0, ROYGBIV[COLOR_PURPLE]], // rb_foot.
    [3, -2, -5, 3, 2, 4, 0, ROYGBIV[COLOR_PURPLE]], // lb_foot.
    [3, -2, 2, 3, 2, 4, 0, ROYGBIV[COLOR_PURPLE]], // lf_foot.
    [-3, -2, 2, 3, 2, 4, 0, ROYGBIV[COLOR_PURPLE]], // rf_foot.
    
    [-3, 1, 2, 3, 4, 4, 0, ROYGBIV[COLOR_WHITE]], // rf_leg.
    [3, 1, 2, 3, 4, 4, 0, ROYGBIV[COLOR_WHITE]], // lf_leg.
    [-3, 1, -5, 3, 4, 4, 0, ROYGBIV[COLOR_WHITE]], // rb_leg.
    [3, 1, -5, 3, 4, 4, 0, ROYGBIV[COLOR_WHITE]], // lb_leg.

    [0, 5, -1, 9, 6, 11, 0, ROYGBIV[COLOR_WHITE]], // torso.
    [0, 6, -9, 2, 4, 3, 0, accentColor], // tail_end.
    [0, 8, -7, 2, 4, 4, 0, accentColor], // tail_top.

    [0, 7, 4, 5, 7, 5, 0, ROYGBIV[COLOR_WHITE]], // neck.

    [0, 14, 5, 5, 8, 8, 0, ROYGBIV[COLOR_WHITE]], // head.
    [3, 18, 3, 1, 3, 2, 0, ROYGBIV[COLOR_WHITE]], // lear.
    [-3, 18, 3, 1, 3, 2, 0, ROYGBIV[COLOR_WHITE]], // rear.
    [0, 13, 10, 5, 4, 4, 0, ROYGBIV[COLOR_WHITE]], // snout.
    [0, 19, 7, 1, 5, 1, 0, ROYGBIV[COLOR_GOLD]], // horn.
    [0, 16, 7, 6, 2, 2, 0, ROYGBIV[COLOR_BLACK]], // eyes.
    [0, 15, 3, 3, 8, 5, 0, accentColor], // mane.

  ].forEach(data => {
    addBox(vertices, indices, ...data);
  });

  return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) };
};

// Build the mesh for the endgame scene (which is very lame, but an endgame scene nontheless).
const buildPodiumMesh = e => {

  const vertices = [], indices = [];

  const SIZE = 24;
  [//x      y    z  w     h   d
    [0,     -5,  0, SIZE, 30, SIZE, 0, ROYGBIV[COLOR_WHITE]], // Middle (1st).
    [SIZE,  -10, 0, SIZE, 20, SIZE, 0, ROYGBIV[COLOR_WHITE]], // Left (2nd.)
    [-SIZE, -10, 0, SIZE, 20, SIZE, 0, ROYGBIV[COLOR_WHITE]], // Right (3rd).
  ].forEach(data => {
    addBox(vertices, indices, ...data);
  });

  return { _vertices: new Float32Array(vertices), _indices: new Uint16Array(indices) };
};

//#endregion





//#region WEBGL
// GL constants.
const STATIC_DRAW           = 35044;
const FLOAT                 = 5126;
const ARRAY_BUFFER          = 34962;
const ELEMENT_ARRAY_BUFFER  = 34963;
const VERTEX_SHADER         = 35633;
const FRAGMENT_SHADER       = 35632;
const DEPTH_TEST            = 2929;
const TRIANGLES             = 4;
const UNSIGNED_SHORT        = 5123;
const BLEND                 = 3042;
const SRC_ALPHA             = 770;
const ONE                   = 1;
const DYNAMIC_DRAW          = 35048;

const gl = c.getContext('webgl2');

if (!gl) {
  document.body.innerHTML = '<p style="color:#fff;font:600 18px system-ui,sans-serif;padding:24px;text-align:center">Rainbow Racers needs WebGL 2. Please try a newer browser.</p>';
  throw new Error('WebGL 2 unavailable');
}

const skyVsSource=`#version 300 es\nout vec2 _vUv;void main(){vec2 p=vec2((gl_VertexID == 2)?3.0:-1.0,(gl_VertexID == 1)?3.0:-1.0);_vUv=p*0.5+0.5;gl_Position=vec4(p,0.9999,1.0);}`;
const skyFsSource = `#version 300 es\nprecision highp float;uniform vec3 _uSky[2];in vec2 _vUv;out vec4 fragColor;void main(){fragColor=vec4(mix(_uSky[0],_uSky[1],_vUv.y),1.0);}`;
const vsSource = `#version 300 es\nlayout(location=0) in vec3 _aPos;layout(location=1) in vec3 _aColor;uniform vec3 _uPos,_uCamEye,_uCamLook;uniform vec2 _uRot,_uLean,_uProj;out vec3 _vColor;out vec3 _worldPos;void main(){_vColor=_aColor;vec3 p=_aPos;float h=max(0.0,p.y+2.0);float h2=h*h;p.x+=_uLean.x*h2*0.015;float _pt=_uRot.x+_uLean.y*h2*0.0025,sx=sin(_pt),cx=cos(_pt);p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);float sy=sin(_uRot.y),cy=cos(_uRot.y);p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);_worldPos=p+_uPos;vec3 F=normalize(_uCamLook-_uCamEye);vec3 R=normalize(cross(F,vec3(0,1,0)));vec3 U=cross(R,F);vec3 _rel=_worldPos-_uCamEye;vec3 _vPos=vec3(dot(_rel,R),dot(_rel,U),dot(_rel,F));gl_Position=vec4(_vPos.x*_uProj.x,_vPos.y*_uProj.y,_vPos.z*1.00025-2.0,_vPos.z);}`;
const fsSource = `#version 300 es\nprecision highp float;in vec3 _vColor;in vec3 _worldPos;uniform vec3 _uSky[2];uniform float _uH,_uGray,_uWhite;out vec4 fragColor;void main(){vec3 N=normalize(cross(dFdx(_worldPos),dFdy(_worldPos)));vec3 _lightDir=normalize(vec3(-0.4,0.8,-0.5));float _diff=max(dot(N,_lightDir),0.0);float _light=0.70+0.30*_diff;float _depth=gl_FragCoord.z/gl_FragCoord.w;float _fog=clamp((_depth-500.0)/4500.0,0.0,1.0);float _skyY=clamp(gl_FragCoord.y/_uH,0.0,1.0);vec3 _fogColor=mix(_uSky[0],_uSky[1],_skyY);vec3 _col=mix(_vColor*_light,_fogColor,_fog);_col=mix(_col,vec3(dot(_col,vec3(0.299,0.587,0.114))),_uGray);fragColor=vec4(mix(_col,vec3(1.0),_uWhite),1.0);}`;

const createProgram = (vs, fs) => {
  const p = gl.createProgram();
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  };
  compile(VERTEX_SHADER, vs);
  compile(FRAGMENT_SHADER, fs);
  gl.linkProgram(p);
  return p;
};

const createBufferObject = mesh => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vbo = gl.createBuffer();
  gl.bindBuffer(ARRAY_BUFFER, vbo);
  gl.bufferData(ARRAY_BUFFER, mesh._vertices, STATIC_DRAW);

  const ebo = gl.createBuffer();
  gl.bindBuffer(ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(ELEMENT_ARRAY_BUFFER, mesh._indices, STATIC_DRAW);

  gl.vertexAttribPointer(0, 3, FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(1, 3, FLOAT, false, 24, 12);
  gl.enableVertexAttribArray(1);

  return { vao, count: mesh._indices.length };
};

const skyProgram = createProgram(skyVsSource, skyFsSource);
const sceneProgram = createProgram(vsSource, fsSource);

const uSkyLoc = gl.getUniformLocation(skyProgram, '_uSky');
const uSceneSkyLoc = gl.getUniformLocation(sceneProgram, '_uSky');

const uPos = gl.getUniformLocation(sceneProgram, '_uPos');
const uRot = gl.getUniformLocation(sceneProgram, '_uRot');
const uCamEye = gl.getUniformLocation(sceneProgram, '_uCamEye');
const uCamLook = gl.getUniformLocation(sceneProgram, '_uCamLook');
const uLeanLoc = gl.getUniformLocation(sceneProgram, '_uLean');


//#endregion





//#region AUDIO

// This sound system is a modified version of ZzFXM (https://github.com/keithclark/ZzFXM), which also includes ZzFX (https://github.com/.KilledByAPixel/ZzFX).

let sounds = [];

let currentMusic;

let musicToStop = [];
let renderingInstrument;

// ZzFX by Frank Force (modified).

let zzfxVolume = 1;

let zzfxAudioContext;

const zzfxSampleRate = 44100;

// Create the `AudioContext` object which enables audio output.
const createAudioContext = e => {
  zzfxAudioContext = new AudioContext();
  enableAudio(options.S);
};

// Play an array of samples.
const playSamples = (...samples) => {

  const audioBuffer = zzfxAudioContext.createBuffer(samples.length, samples[0].length, zzfxSampleRate);
  const audioBufferSourceNode = zzfxAudioContext.createBufferSource();
  const gainNode = zzfxAudioContext.createGain();

  samples.map((d, i) => audioBuffer.getChannelData(i).set(d));
  audioBufferSourceNode.buffer = audioBuffer;
  audioBufferSourceNode.connect(gainNode); // `AudioBufferSourceNode` is connected to a `GainNode`.
  gainNode.connect(zzfxAudioContext.destination); // `GainNode` is connected to the `AudioContext` for granular volume control.
  audioBufferSourceNode.start();

  return [audioBufferSourceNode, gainNode];
};

// Build an array of samples.
const newSound = (
  volume = 1, 
  randomness = 0,
  frequency = 220,
  attack = 0,
  sustain = 0,
  release = .1,
  shape = 0,
  shapeCurve = 1,
  slide = 0, 
  deltaSlide = 0, 
  pitchJump = 0, 
  pitchJumpTime = 0, 
  repeatTime = 0, 
  noise = 0,
  modulation = 0,
  bitCrush = 0,
  delay = 0,
  sustainVolume = 1,
  decay = 0,
  tremolo = 0,
  filter = 0
) => {
  // init parameters
  let sampleRate = zzfxSampleRate,
    PI2 = Math.PI*2, 
    abs = Math.abs, 
    sign = v => v<0?-1:1, 
    startSlide = slide *= 500 * PI2 / sampleRate / sampleRate,
    startFrequency = frequency *= 1 * PI2 / sampleRate,
    modOffset = 0, // modulation offset  
    repeat = 0,  // repeat offset
    crush = 0,   // bit crush offset
    jump = 1,    // pitch jump timer
    length,    // sample length
    _samples = [],    // sample buffer
    t = 0,     // sample time
    i = 0,     // sample index 
    s = 0,     // sample value
  f,       // wave frequency

  // biquad LP/HP filter
  quality = 2, w = PI2 * abs(filter) * 2 / sampleRate,
  cos = Math.cos(w), alpha = Math.sin(w) / 2 / quality,
  a0 = 1 + alpha, a1 = -2*cos / a0, a2 = (1 - alpha) / a0,
  b0 = (1 + sign(filter) * cos) / 2 / a0, 
  b1 = -(sign(filter) + cos) / a0, b2 = b0,
  x2 = 0, x1 = 0, y2 = 0, y1 = 0;

  // scale by sample rate
  const minAttack = 9; // prevent pop if attack is 0
  attack = attack * sampleRate || minAttack;
  decay *= sampleRate;
  sustain *= sampleRate;
  release *= sampleRate;
  delay *= sampleRate;
  deltaSlide *= 500 * PI2 / sampleRate**3;
  modulation *= PI2 / sampleRate;
  pitchJump *= PI2 / sampleRate;
  pitchJumpTime *= sampleRate;
  repeatTime = repeatTime * sampleRate | 0;
  volume *= zzfxVolume;

  // generate waveform
  for(length = attack + decay + sustain + release + delay | 0;
    i < length; _samples[i++] = s * volume) {
    if (!(++crush%(bitCrush*100|0))) {
      s = shape? shape>1? shape>2? shape>3? shape>4? // wave shape
        (t/PI2%1 < shapeCurve/2? 1 : -1) :     // 5 square duty
        Math.sin(t**3) :               // 4 noise
        Math.max(Math.min(Math.tan(t),1),-1):    // 3 tan
        1-(2*t/PI2%2+2)%2:             // 2 saw
        1-4*abs(Math.round(t/PI2)-t/PI2):      // 1 triangle
        Math.sin(t);                 // 0 sin

      s = (repeatTime ?
          1 - tremolo + tremolo*Math.sin(PI2*i/repeatTime) // tremolo
          : 1) *
        (shape>4?s:sign(s)*abs(s)**shapeCurve) * // shape curve
        (i < attack ? i/attack :         // attack
        i < attack + decay ?           // decay
        1-((i-attack)/decay)*(1-sustainVolume) : // decay falloff
        i < attack  + decay + sustain ?      // sustain
        sustainVolume :              // sustain volume
        i < length - delay ?           // release
        (length - i - delay)/release *       // release falloff
        sustainVolume :              // release volume
        0);                    // post release

      s = delay ? s/2 + (delay > i ? 0 :       // delay
        (i<length-delay? 1 : (length-i)/delay) * // release delay 
        _samples[i-delay|0]/2/volume) : s;        // sample delay

      if (filter)                  // apply filter
        s = y1 = b2*x2 + b1*(x2=x1) + b0*(x1=s) - a2*y2 - a1*(y2=y1);
    }

    f = (frequency += slide += deltaSlide) *// frequency
      Math.cos(modulation*modOffset++);   // modulation
    t += f + f*noise*Math.sin(i**5);    // noise

    if (jump && ++jump > pitchJumpTime) { 
      frequency += pitchJump;
      startFrequency += pitchJump;
      jump = 0;
    } 

    if (repeatTime && !(++repeat % repeatTime)) { 
      frequency = startFrequency;
      slide = startSlide;
      jump ||= 1;
    }
  }

  if (!renderingInstrument) { // Save it to the sounds array if it wasn't created as an instrument.
    sounds.push({
      _samples
    });
  }

  return _samples;
};

// ZzFX Music Renderer v2.0.3 by Keith Clark and Frank Force (modified).
const renderMusic = (
  instruments,
  patterns,
  sequence,
  BPM = 125
) => {
  renderingInstrument = 1;

  const beatLength = (zzfxSampleRate / BPM * 60) >> 2;

  let channelCount = 0;
  for (const pat of patterns) {
    if (pat.length > channelCount) channelCount = pat.length;
  }
  if (channelCount === 0 || sequence.length === 0) return [[], []];

  // Pattern length = MAX channel length, not channel-0 length. Authoring
  // tools that trim trailing zeros per channel for compact storage can
  // leave channel 0 shorter than its siblings; using channel 0's length
  // for the pattern boundary makes longer sibling channels overshoot,
  // which silently mixes adjacent patterns' edges together. With max-
  // channel-length, no channel can overshoot its allotted pattern span.

  const patternMaxLens = patterns.map((pat) => {
    let m = 0;
    for (const ch of pat) if (ch && ch.length > m) m = ch.length;
    return m;
  });

  let totalSteps = 0;
  for (const patternIndex of sequence) {
    totalSteps += (patternMaxLens[patternIndex] ?? 2) - 2;
  }
  const totalSamples = totalSteps * beatLength;
  if (totalSamples <= 0) return [[], []];

  const leftChannelBuffer = new Array(totalSamples).fill(0);
  const rightChannelBuffer = new Array(totalSamples).fill(0);
  const sampleCache = {};

  for (let channelIndex = 0; channelIndex < channelCount; channelIndex++) {
    let sampleBuffer = [];
    let sampleOffset = 0;
    let notFirstBeat = 0;
    let instrument = 0;
    let panning = 0;
    let attenuation = 0;
    let outSampleOffset = 0;

    sequence.forEach((patternIndex, sequenceIndex) => {
      const patternChannel = patterns[patternIndex]?.[channelIndex] || [0, 0, 0];

      const canonicalLen = patternMaxLens[patternIndex] ?? 2;
      const nextSampleOffset =
        outSampleOffset +
        (canonicalLen - 2 - (notFirstBeat ? 0 : 1)) * beatLength;

      const isSequenceEnd = sequenceIndex === sequence.length - 1;
      let k = outSampleOffset;

      // Inner loop iterates the PATTERN's canonical row count, not
      // the current channel's length. Trimmed-trailing-zeros channels
      // still get their rest rows walked, so any active note's
      // release tail keeps writing across rows it would have written
      // in the un-trimmed source. Matches DAW-side renderer behavior.
      for (
        let i = 2;
        i < canonicalLen + (isSequenceEnd ? 1 : 0);
        notFirstBeat = ++i
      ) {

        const note = patternChannel[i] ?? 0;

        const stop =
          (i === canonicalLen + (isSequenceEnd ? 1 : 0) - 1 && isSequenceEnd) ||
          instrument !== (patternChannel[0] || 0) ||
          note ||
          0;

        for (
          let j = 0;
          j < beatLength && notFirstBeat;
          j++ > beatLength - 99 && stop
            ? (attenuation += (attenuation < 1 ? 1 : 0) / 99)
            : 0
        ) {
          const sample = ((1 - attenuation) * (sampleBuffer[sampleOffset++] ?? 0)) / 2 || 0;
          leftChannelBuffer[k] = leftChannelBuffer[k] - sample * panning + sample;
          rightChannelBuffer[k] = rightChannelBuffer[k++] + sample * panning + sample;
        }

        if (note) {
          attenuation = note % 1;

          panning = patternChannel[1] ?? 0;

          const noteInt = note | 0;
          if (noteInt) {
            sampleOffset = 0;
            instrument = patternChannel[0] || 0;
            const cacheKey = `${instrument}|${noteInt}`;
            if (!sampleCache[cacheKey]) {
              const instrumentParameters = [...(instruments[instrument] ?? [])];
              if (instrumentParameters[2] !== undefined) {
                instrumentParameters[2] *= 2 ** ((noteInt - 12) / 12);
              }
              sampleCache[cacheKey] =
                noteInt > 0 ? newSound(...instrumentParameters) : [];
            }
            sampleBuffer = sampleCache[cacheKey];
          }
        }
      }

      outSampleOffset = nextSampleOffset;
    });
  }
  renderingInstrument = 0;

  return [leftChannelBuffer, rightChannelBuffer];
};

// Play the sound with the given id, at the given volume.
const playSound = (id, vol = 1) => {
  if (options.S) {

    const sound = sounds[id];
    const oldGainNode = sound._gainNode;

    const [buffer, gainNode] = playSamples(sound._samples);
    gainNode.gain.value = vol;

    sound._buffer = buffer;
    sound._gainNode = gainNode;

    if(oldGainNode) oldGainNode.gain.linearRampToValueAtTime(0, zzfxAudioContext.currentTime + .01);
  }
};

// Play the given music object.
const playMusic = musicObject => {
  currentMusic = musicObject;

  if (options.M) {

    let samples = musicObject._samples;
    // if (!samples) samples = renderMusic(...musicObject.module);

    const [buffer, gainNode] = playSamples(...samples);

    gainNode.gain.value = 0;
    gainNode.gain.linearRampToValueAtTime(.10, zzfxAudioContext.currentTime + 1); // Fade to full volume over 1 second.

    buffer.loop = musicObject._loop;

    musicObject._buffer = buffer;
    musicObject._gainNode = gainNode;
    musicObject._samples = samples;
  }
};

// Stop the given music object.
const stopMusic = musicObject => {
  if (musicObject && musicObject._gainNode) {
    musicObject._gainNode.gain.linearRampToValueAtTime(0, zzfxAudioContext.currentTime + 1); // Fade to silent over .01 seconds.
    musicObject._timer = 1; // The music will be stopped after 1 second.
    musicToStop.push(musicObject);
  }
};

// Enable the audio according to the given state.
const enableAudio = state => {
  if (zzfxAudioContext) (state || options.S) ? zzfxAudioContext.resume() : zzfxAudioContext.suspend();
};


// Initialize car audio for engine sounds.
const initCarAudio = car => {
  if (!zzfxAudioContext) return;

  const osc = zzfxAudioContext.createOscillator();
  const gain = zzfxAudioContext.createGain();
  const panner = zzfxAudioContext.createStereoPanner ? zzfxAudioContext.createStereoPanner() : null;

  osc.type = 'sawtooth';
  osc.frequency.value = 40; // Idle engine pitch (Hz).
  gain.gain.value = 0;       // Start muted.

  // Connect graph: Osc -> Panner -> Gain -> Destination.
  if (panner) {
    osc.connect(panner);
    panner.connect(gain);
  } else {
    osc.connect(gain); // Fallback if StereoPanner is unsupported.
  }
  gain.connect(zzfxAudioContext.destination);

  osc.start();

  car._audio = { osc, gain, panner };
};

// Play a sound effect according to the distance from the player car.
const playSpatialFX = (id, car) => {
  const dist = Math.hypot(car._x - playerCar._x, car._z - playerCar._z);
  if (dist < 500) playSound(id, 1 - dist / 500);
};

//#endregion





//#region RNG
// Random number generator.
let randomState;

// Get a random float between 0.0 and 0.999...
let randomFloat = () => {
  randomState ^= randomState << 13;
  randomState ^= randomState >>> 17;
  randomState ^= randomState << 5;
  return (randomState >>> 0) / 4294967296;
};

// Get a random integer in given range (inclusive).
let randomInt = (min, max) => ~~(randomFloat() * (max - min + 1)) + min;

// Feud: opponents draw their lane choices from their own fixed seed (mulberry32)
// instead of Math.random, so every player lines up against the same field.
let aiRandomState = 1;
const aiRandom = e => {
  aiRandomState = aiRandomState + 0x6D2B79F5 | 0;
  let t = Math.imul(aiRandomState ^ aiRandomState >>> 15, 1 | aiRandomState);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
//#endregion





//#region OPTIONS
const NAMESPACE = 'com.antix.unicorn'; // Persistent data filename.

// Feud: fixed controls and nothing persisted between runs.
const options = {
  L: 'a', // Steer left.
  R: 'd', // Steer right.
  A: 'w', // Accelerate (the unicorn auto-runs; kept for reference).
  B: 's', // Brake.
  N: 'YOU',
  M: true, // Music. Feud skips the pregame menu as if PLAY WITH AUDIO was chosen.
  S: true, // Sound effects.
};

const saveoptions = e => {};
//#endregion

// Set 1080p dimensions for both canvases.
// Feud: fill the page. Against a 16:9 box, the short side renders at 1080p
// resolution and the long side stretches to the window's shape. Wide screens
// keep the original 60 degree vertical view; tall ones keep its horizontal view.
const uProjLoc = gl.getUniformLocation(sceneProgram, '_uProj');
const uHeightLoc = gl.getUniformLocation(sceneProgram, '_uH');
const uGrayLoc = gl.getUniformLocation(sceneProgram, '_uGray');
const uWhiteLoc = gl.getUniformLocation(sceneProgram, '_uWhite');

const fitCanvases = e => {
  const aspect = Math.max(innerWidth, 1) / Math.max(innerHeight, 1);
  const wide = aspect >= 16 / 9;
  const w = wide ? Math.round(1080 * aspect) : (aspect < 1 ? 1080 : 1920);
  const h = wide ? 1080 : Math.round(w / aspect);
  if (c.width === w && c.height === h) return;

  c.width = u.width = w;
  c.height = u.height = h;

  gl.viewport(0, 0, w, h);
  gl.useProgram(sceneProgram);
  gl.uniform2f(uProjLoc, wide ? 1.732 / aspect : 0.974, wide ? 1.732 : 0.974 * aspect);
  gl.uniform1f(uHeightLoc, h);
};

fitCanvases();
addEventListener('resize', fitCanvases);

let lastTime = 0;
const targetFPS = 60;
const interval = 1e3 / targetFPS; // ~16.66ms.

// Game modes.
const MODE_MENUS      = 0;
const MODE_PLAYING    = 1;
const MODE_COUNTDOWN  = 3;
const MODE_POSTRACE   = 4;

let gameMode = MODE_MENUS;

let instantRacing;

let playersEnabled;

// Key Listener.
const keys = {};

// AI car names.
const carNames = [
  'STARLIGHT', 
  'MISTY', 
  'THUNDER', 
  'DANCER', 
  'MELODY', 
  'CRYSTAL', 
];

const allCarNames = [0, ...carNames];

let accentColors = [0, 0, 0, 0, 0, 0, 0]; // Car color indices.

let pointsMap = {};

// Color indices.
const COLOR_RED     = 0;
const COLOR_ORANGE  = 1;
const COLOR_YELLOW  = 2;
const COLOR_GREEN   = 3;
const COLOR_BLUE    = 4;
const COLOR_INDIGO  = 5;
const COLOR_VIOLET  = 6;
const COLOR_BLACK   = 7;
const COLOR_WHITE   = 8;
const COLOR_GOLD    = 9;
const COLOR_PURPLE  = 10;

// RGB colors.
const ROYGBIV = [
  // Rainbow colors.
  [0.98, 0.48, 0.50], // Red.
  [0.98, 0.68, 0.42], // Orange.
  [0.98, 0.92, 0.45], // Yellow.
  [0.48, 0.88, 0.55], // Green.
  [0.42, 0.75, 0.98], // Blue.
  [0.55, 0.52, 0.92], // Indigo.
  [0.85, 0.52, 0.88], // Violet.

  // Colors used by unicorn model.
  [0.00, 0.00, 0.00], // Black (eyes).
  [1.00, 1.00, 1.00], // White (body).
  [1.00, 0.88, 0.20], // Gold (Horn).
  [0.80, 0.00, 0.80], // Purple (hooves).
];

let currentSky;

// Note: If low on bytes, this can be trimmed as currently the horizon color is the same for all palettes.
// Each track has 6 floats: [horizon R,G,B, zenith R,G,B].
const skyGradients = [
  [0.82, 0.91, 0.98,  0.91, 0.28, 0.23], // Red.
  [0.82, 0.91, 0.98,  1.00, 0.63, 0.3], // Orange.
  [0.82, 0.91, 0.98,  0.88, 0.89, 0.34], // Yellow.
  [0.82, 0.91, 0.98,  0.42, 0.93, 0.42], // Green.
  [0.82, 0.91, 0.98,  0.35, 0.65, 0.98], // Blue (used for menus).
  [0.82, 0.91, 0.98,  0.38, 0.00, 0.70], // Indigo.
  [0.82, 0.91, 0.98,  0.72, 0.56, 0.96], // Violet.

  // [0.03, 0.03, 0.04,  0.30, 0.10, 0.40], // Deep purple/blue bad.
  // [0.02, 0.02, 0.06,  0.10, 0.30, 0.50], // Dark blue transition.
  // [1.00, 0.60, 0.20,  0.80, 0.20, 0.10], // Orange to red.
  // [1.00, 0.80, 0.40,  0.60, 0.20, 0.60], // Warm pink/purple.
  // [0.95, 0.50, 0.70,  0.20, 0.30, 0.60], // Pink to deep purple.
];

// Car stuff.
const CAR_LENGTH = 12;
const CAR_HEIGHT = 12;
const CAR_WIDTH = 12;
const CAR_RADIUS = 6.5; // A tad more than half.

const BOOST_FALLOFF = 0.060;

let playerCar;
let aiCars;
let allCars;

let particles;

let nextCheckpointIdx;
let totalCheckpoints;

let minX, maxX, minZ, maxZ; // Track bounds.

let bestLapTimeBeaten;

// Camera.
let camDist;
let cameraTarget;
let camEye = [0, 0, 0];
let camLook = [0, 0, 0];

let endgameCamera;
let endgameYaw = 0;

let menuCameraRot = 0;
let menuPitch = 0;

const floatHeight = 3.0; // How many units above the track surface the cars hover.

// Create a new car.
const newCar = (
  _name, 
  _uid, 
  _laneOffset, 
  _acceleration, // Performance.
  _braking, 
  _maxSpeed, 
  _turnSpeed, 
  _skill, 
  _x, // Position.
  _y, 
  _z, 
  _yaw = 0, // Orientation.

  // The rest do not need to be passed by the caller.
  _pitch = 0,  // Orientation.
  _roll = 0, 
  _speed = 0, 
  _baseOffset = _laneOffset, 
  _targetOffset = _laneOffset, 
  _racePosition = 0,  // 1st, 2nd, 3rd, etc.
  _lap = 1, 
  _audio = null, 
  _currentLapTime = 0, 
  _points = 0,
  _finished = false, 
  _steer = 0, 
  _lastYaw = 0,
  _nextCheckpointIdx = 1, 
  _lastIdx = 0, 
  _nextPad = 0, 
  _progress = 0, 
  // Feud: slip-pad state. See setBack.
  _setback = 0,       // Ticks left of being pushed back down the track.
  _setbackImmune = 0, // Ticks before a pad can catch it again.
  _dodgePad = 0,      // Whether it is bothering to avoid the pad it is coming up on.
  // _fly = false, 
  _accentColor = 0, 
  _carVAO = null, 
  _place = '-', 

) => 
({
  _name, 
  _uid, 
  _accentColor, 
  _carVAO, 
  _laneOffset,
  _baseOffset, 
  _targetOffset, 
  _acceleration,
  _braking, 
  _maxSpeed, 
  _turnSpeed, 
  _x,
  _y, 
  _z, 
  _yaw, 
  _pitch, 
  _roll, 
  _speed, 
  _racePosition, 
  _lap, 
  _audio, 
  _currentLapTime, 
  _points, 
  _finished, 
  _skill, 
  _steer, 
  _lastYaw, 
  _nextCheckpointIdx, 
  _lastIdx, 
  _nextPad, 
  _progress, 
  _setback, 
  _setbackImmune, 
  _dodgePad, 
  // _fly, 
  _place, 
});

// Note: Particles are currently kind of dogshit.
const newParticle = (
  _x, 
  _y, 
  _z, 
  _vx, 
  _vy, 
  _vz, 
  _life, 
  _size, 
  _color, 

) => {
  particles.push({
    _x, 
    _y, 
    _z, 
    _vx, 
    _vy, 
    _vz, 
    _life, 
    _size, 
    _color, 
  });
};

// Track definitions.
const trackDefs = [

  { // 1.
    _seed: 3, 

    _trackName: 'PONY PRAIRIE', 
    _radius: 900, // +50.
    _numPoints: 16, // +2.
    _trackWidth: 190, // -10.
    _aiSkill: .6, // +.05.
    _aiSpeed: 7, // +.1.
    _gradient: 0, // +1.

    _hillAmp1: 0, 
    _hillAmp2: 0, 

    _numberOfLaps: 2, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5, 
  }, 

  { // 2.
    _seed: 508734282, 

    _trackName: 'ROLLING MEADOWS', 
    _radius: 950, 
    _numPoints: 18, 
    _trackWidth: 180, 
    _aiSkill: .65, 
    _aiSpeed: 7.1, 
    _gradient: 1, 

    _hillAmp1: 30, 
    _hillAmp2: 15, 

    _numberOfLaps: 2, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5, 
  }, 

  { // 3.
    _seed: 1443149963, 

    _trackName: 'RAINBOW TRIANGLE', 
    _radius: 1e3,
    _numPoints: 20,
    _trackWidth: 170,
    _aiSkill: .7, 
    _aiSpeed: 7.2, 
    _gradient: 2, 

    _hillAmp1: 25,
    _hillAmp2: 30,

    _numberOfLaps: 3, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5,
  }, 

  { // 4.
    _seed: 82049198, 

    _trackName: 'STARFIRE STRAITS', 
    _radius: 1050,
    _numPoints: 22,
    _trackWidth: 160,
    _aiSkill: .75, 
    _aiSpeed: 7.3, 
    _gradient: 3, 

    _hillAmp1: 35,
    _hillAmp2: 45,

    _numberOfLaps: 3, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5,
  }, 

  { // 5.
    _seed: -274107259,

    _trackName: 'STARDUST COASTER', 
    _radius: 1100, 
    _numPoints: 24, 
    _trackWidth: 150, 
    _aiSkill: .8, 
    _aiSpeed: 7.4, 
    _gradient: 4, 

    _hillAmp1: 80, 
    _hillAmp2: 90, 

    _numberOfLaps: 4, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5, 
  }, 

  { // 6.
    _seed: 227259495, 

    _trackName: 'MOONSHINE MILE', 
    _radius: 1150, 
    _numPoints: 26, 
    _trackWidth: 140, 
    _aiSkill: .85, 
    _aiSpeed: 7.5, 
    _gradient: 5, 

    _hillAmp1: 30, 
    _hillAmp2: 45, 

    _numberOfLaps: 5, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5, 
  }, 

  { // 7.
    _seed: 1350335388, 

    _trackName: 'PRISM PEAK', 
    _radius: 1200, 
    _numPoints: 28, 
    _trackWidth: 130, 
    _aiSkill: .9, 
    _aiSpeed: 7.6, 
    _gradient: 6, 

    _hillAmp1: 35, 
    _hillAmp2: 40, 

    _numberOfLaps: 6, 
    _aiCarCount: 6, 
    _boosterCount: 3, 
    _checkPointCount: 5, 
  }, 

  // { // 8.
  //   _trackName: INSTANT_MENU, 
  // }, 

];

const MAX_TRACKS = 7;

let currentTrackIdx;
let currentTrack;

let trackWidth; // Width of the current track.
let halfTrack;
let maxEdgeDistance;

let numberOfLaps;

let finshedCarCount;
let cupCompleted;
let raceFinished;


const renderMenuClouds = e => {

  // return;

  menuCameraRot += 0.0005;
  menuPitch += 0.003;
  
  const lookX = Math.sin(menuCameraRot);
  const lookZ = Math.cos(menuCameraRot);
  const lookY = 100 + (Math.sin(menuPitch) * 100);
  
  gl.useProgram(sceneProgram);
  gl.uniform3fv(uSceneSkyLoc, currentSky);
  gl.uniform3fv(uCamEye, [lookX, 100, lookZ]);
  gl.uniform3fv(uCamLook, [lookX * 1e3, lookY, lookZ * 1e3]);

  gl.uniform3f(uPos, 0, 0, 0);
  gl.uniform2f(uRot, 0, 0);
  gl.uniform2f(uLeanLoc, 0, 0);
  gl.bindVertexArray(cloudVAO.vao);
  gl.drawElements(TRIANGLES, cloudVAO.count, UNSIGNED_SHORT, 0);
};

let controlPoints;
let trackData;
let splinePoints;
let totalSplinePoints;
let cloudData;
let cliffData;
let checkpointData;
let slipPadData;
// Feud: counts simulation steps once the race is running, so the slip pads
// sweep on the race's own clock rather than on wall time.
let simTick = 0;

let trackVAO;
let cloudVAO;
let cliffVAO;
let checkpointVAO;
let slipPadVAOs = [];
let railVAOs = [];

let currentTrackVAOs = []; // Keep track of previous track objects.

const carVAOs = [];

for (let i = 0; i < 7; i++) {
  carVAOs.push(createBufferObject(createCarMesh(i)));
}

const podiumVAO = createBufferObject(buildPodiumMesh(130));

const emptyVAO = gl.createVertexArray();

// Particle VAO Setup.
const pVAO = gl.createVertexArray();
const pVBO = gl.createBuffer();
const pEBO = gl.createBuffer();

gl.bindVertexArray(pVAO);
gl.bindBuffer(ARRAY_BUFFER, pVBO);
gl.bindBuffer(ELEMENT_ARRAY_BUFFER, pEBO);

gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
gl.enableVertexAttribArray(0);

gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
gl.enableVertexAttribArray(1);

//gl.bindVertexArray(null); // Unbind to leave WebGL in a clean state.

gl.enable(DEPTH_TEST);





// Generate a new race track.
const newTrack = (t, trackOnly = false) => {

  currentTrack = t;

  currentSky = skyGradients[t._gradient];

  camDist = 75;

  numberOfLaps = t._numberOfLaps;
  finshedCarCount = 0;
  raceFinished = false;

  trackWidth = t._trackWidth;
  halfTrack = trackWidth / 2;
  maxEdgeDistance = halfTrack + (CAR_WIDTH / 2);

  particles = [];
  aiCars = [];

  allCars = [];

  // Clean up GPU memory from the last level.
  currentTrackVAOs.forEach(obj => gl.deleteVertexArray(obj.vao));
  currentTrackVAOs = [];
  slipPadVAOs.forEach(obj => gl.deleteVertexArray(obj.vao));
  slipPadVAOs = [];
  railVAOs.forEach(obj => gl.deleteVertexArray(obj.vao));
  railVAOs = [];

  randomState = t._seed;
  
  //beginclip
  aiRandomState = t._seed ^ 0x5eed;
  //endclip

  // Generate the new track.
  generateTrack(t._radius, t._numPoints, t._hillAmp1, t._hillAmp2);

  buildTrackMesh();

  if (trackOnly) return;

  cloudData = buildOuterCloudsMesh();
  cliffData = buildInnerCliffMesh();
  checkpointData = buildCheckpointsMesh(t._checkPointCount);
  slipPadData = buildSlipPadsMesh(t._boosterCount);
  simTick = 0;

  trackVAO = createBufferObject(trackData);
  cloudVAO = createBufferObject(cloudData);
  cliffVAO = createBufferObject(cliffData);
  checkpointVAO = createBufferObject(checkpointData);
  // Each pad owns its VAO: they are drawn one at a time at wherever they have
  // slid to, so they cannot ride along in the static track batch.
  slipPadVAOs = slipPadData._slipPads.map(pad => (pad._vao = createBufferObject(pad._mesh)));
  railVAOs = buildRailsMeshes().map(createBufferObject);

  // Pads are deliberately NOT in currentTrackVAOs: that list is drawn in one
  // batch at the origin, and a pad has to be drawn at its own position. They
  // are freed with the rest of the track above.
  currentTrackVAOs.push(trackVAO, cloudVAO, cliffVAO, checkpointVAO);

  const startPosition = splinePoints[0], initP1 = splinePoints[1];
  const startYaw = Math.atan2(initP1[0] - startPosition[0], initP1[2] - startPosition[2]);
  const startLanes = [0, -18, 18, -36, 36, -54, 54]; // Max 6 ai cars!

  let uid = 0;

  playerCar = newCar(
    options.N, // Name.
    uid++, // uid.
    1, // laneOffset.
    0.14, // acceleration.
    0.10, // braking.
    7.5, // maxSpeed.
    0.030, // turnSpeed.
    0, // skill.
    startPosition[0], // x.
    startPosition[1], // y.
    startPosition[2], // z.
    startYaw,
  );

  // Create AI cars.
  for (let i = 0; i < t._aiCarCount; i++) {
    const offset = (aiRandom() - 0.5) * (trackWidth - 50);

    aiCars.push(newCar(
      carNames[i], 
      uid++, // uid.
      offset, // laneOffset.
      0.14, // acceleration.
      0.10, // braking.
      currentTrack._aiSpeed, // maxSpeed.
      0.030, // turnSpeed.
      t._aiSkill, // sko;;/
      startPosition[0] + startLanes[i + 1], // x.
      startPosition[1], // y.
      startPosition[2], // z.
      startYaw,
    ));
  }

  const initialIdx = findClosestTrackPoint(playerCar._x, playerCar._z)._index;
  playerCar._lap = initialIdx > totalSplinePoints / 2 ? 0 : 1;
  playerCar._lastIdx = initialIdx;

  // Set AI colors & handle Lap 0 starting positions.
  aiCars.forEach((ai, i) => {
    const initialIdx = findClosestTrackPoint(ai._x, ai._z)._index;
    // If AI starts behind the finish line (high spline index), start on Lap 0.
    ai._lap = initialIdx > totalSplinePoints / 2 ? 0 : 1;
    ai._lastIdx = initialIdx;
    ai._color = ROYGBIV[i % ROYGBIV.length]; // Assign ROYGBIV color.
  });

  // Get track bounds (used for drawing minimap).
  minX = minZ = Infinity;
  maxX = maxZ = -Infinity;
  splinePoints.forEach(([x, y, z]) => {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  });

  nextCheckpointIdx = 1;
  totalCheckpoints = checkpointData._checkpoints.length;

  cameraTarget = playerCar;

  allCars = [playerCar, ...aiCars];

  allCars.forEach(car => {
    car._points = pointsMap[car._name] || 0;
    car._accentColor = accentColors[car._uid];
    car._carVAO = carVAOs[accentColors[car._uid]];
  });
};

// Continuous Segment Projection.
const findClosestTrackPoint = (x, z) => {
  let minDistSq = Infinity;
  let bestPoint = [0, 0, 0];
  let bestIdx = 0;

  for (let i = 0; i < totalSplinePoints; i++) {
    const p1 = splinePoints[i];
    const p2 = splinePoints[(i + 1) % totalSplinePoints];

    const dx = p2[0] - p1[0];
    const dz = p2[2] - p1[2];
    const lenSq = dx * dx + dz * dz || 1;

    let t = ((x - p1[0]) * dx + (z - p1[2]) * dz) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const projX = p1[0] + t * dx;
    const projZ = p1[2] + t * dz;
    const projY = p1[1] + t * (p2[1] - p1[1]);

    const distSq = (x - projX) ** 2 + (z - projZ) ** 2;

    if (distSq < minDistSq) {
      minDistSq = distSq;
      bestPoint = [projX, projY, projZ];
      bestIdx = i;
    }
  }

  return {
    _point: bestPoint,
    _index: bestIdx,
    _dist: Math.sqrt(minDistSq)
  };
};

// Resolve collision between the given cars.
const resolveCollision = (a, b) => {
  const dx = b._x - a._x;
  const dz = b._z - a._z;
  const dist = Math.hypot(dx, dz);
  const minDist = CAR_RADIUS * 2;

  if (dist < minDist && dist > 0.001) {
    if (a === playerCar || b === playerCar) playSound(FX_COLLIDE);

    const nx = dx / dist;
    const nz = dz / dist;

    // Calculate speeds & impulse.
    const speedA = a._speed;
    const speedB = b._speed;
    const totalSpeed = Math.max(speedA + speedB, 1.0);
    const bounciness = 0.6;
    const impulse = totalSpeed * (1 + bounciness) * 0.25;

    // Direct Positional Shove.
    const push = (minDist - dist) * 0.5 + impulse * 0.6;
    a._x -= nx * push;
    a._z -= nz * push;
    b._x += nx * push;
    b._z += nz * push;

    // Forward Speed Re-projection (nose to tail bumps).
    const v1x = Math.sin(a._yaw) * speedA;
    const v1z = Math.cos(a._yaw) * speedA;
    const v2x = Math.sin(b._yaw) * speedB;
    const v2z = Math.cos(b._yaw) * speedB;

    const newV1x = v1x - impulse * nx;
    const newV1z = v1z - impulse * nz;
    const newV2x = v2x + impulse * nx;
    const newV2z = v2z + impulse * nz;

    a._speed = newV1x * Math.sin(a._yaw) + newV1z * Math.cos(a._yaw);
    b._speed = newV2x * Math.sin(b._yaw) + newV2z * Math.cos(b._yaw);

    // Create a few random sparks.
    for (let i = 0; i < 2; i++) {
      newParticle(
        (a._x + b._x) * 0.5,
        (a._y + b._y) * 0.5 + 2,
        (a._z + b._z) * 0.5,
        (Math.random() - 0.5) * 4,
        Math.random() * 2,
        (Math.random() - 0.5) * 4,
        0.8 + Math.random() * 0.5,
        0.5 + Math.random() * 0.5,
        [1.0, 0.85, 0.2]
      );
    }
  }
};

// Feud: a unicorn that touches a gold pad is knocked back down the track. It
// keeps facing the way it was going and slides backwards along the circuit,
// losing the ground it had just made along with all its speed, then picks up
// again from where the pad put it. Steering is locked while it slides, so the
// lost ground and the lost momentum are the whole cost of a pad.
const SETBACK_TICKS = 40;         // ~0.7s of being pushed back.
const SETBACK_SPEED = 3.0;        // Units per tick backwards: ~120 in total.
const SETBACK_IMMUNE_TICKS = 60;  // Grace after, so one pad cannot re-trigger.

const setBack = car => {
  car._setback = SETBACK_TICKS;
  car._setbackImmune = SETBACK_TICKS + SETBACK_IMMUNE_TICKS;
  car._speed = 0;

  playSpatialFX(FX_COLLIDE, car);

  // A scatter of gold where the unicorn lost its footing.
  for (let i = 0; i < 8; i++) {
    newParticle(
      car._x + (Math.random() - 0.5) * CAR_WIDTH,
      car._y + 3 + Math.random() * 2,
      car._z + (Math.random() - 0.5) * CAR_LENGTH,
      (Math.random() - 0.5) * 5,
      1 + Math.random() * 2,
      (Math.random() - 0.5) * 5,
      1.0,
      0.6 + Math.random() * 0.6,
      [1.0, 0.85, 0.2]
    );
  }
};

// A car crossing the start/finish line going forwards: another lap, or home.
const crossFinishLine = car => {
  if (car._finished) {
    // Already home; coasting back over the line changes nothing.

  } else if (car._lap === numberOfLaps) {  // Car crossed finish line forward.
    car._finished = true;

    car._place = ++finshedCarCount;

    if (car === playerCar) finishRun(car._place);

    if (finshedCarCount >= allCars.length) raceFinished = true;

  } else {

    car._lap++;
  }

  car._currentLapTime = 0;
};

// Upate the given car.
const updateCar = car => {

  // Process car passing through checkpoints.
  const targetGate = checkpointData._checkpoints[car._nextCheckpointIdx];
  const distToGate = Math.hypot(car._x - targetGate._position[0], car._z - targetGate._position[2]);

  if (distToGate < trackWidth / 1.1) { // Passed through checkpoint.
    playSpatialFX((targetGate._isStartFinish) ? FX_FINISHLINE : FX_CHECKPOINT, car);

    car._nextCheckpointIdx = (car._nextCheckpointIdx + 1) % totalCheckpoints;
  }

  // Calculate turn delta (steering).
  const dYaw = Math.atan2(
    Math.sin(car._yaw - (car._lastYaw ?? car._yaw)),
    Math.cos(car._yaw - (car._lastYaw ?? car._yaw))
  );

  car._lastYaw = car._yaw;
  car._steer = (car._steer || 0) + (Math.max(-1, Math.min(1, dYaw * 15)) - (car._steer || 0)) * 0.2;

  // Smooth forward lean based on speed ("leaning into the wind").
  const tp = Math.max(0, car._speed / (car._maxSpeed || 1));
  car._pitch = (car._pitch || 0) + (tp - (car._pitch || 0)) * 0.05;

  // If the car has finished, slow down to stop and turn to face the opposite way (kind of).
  if (car._finished) {
    car._speed *= 0.9; // Brake.

    // Face opposite to the track start direction.
    const p0 = splinePoints[0], p1 = splinePoints[1];
    const targetYaw = Math.atan2(p0[0] - p1[0], p0[2] - p1[2]);

    let diff = targetYaw - car._yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // Normalize to [-PI, PI].
    car._yaw += diff * 0.07;
  }    

  // Knocked back: hold the track's own direction and slide backwards along it,
  // so the unicorn loses ground rather than its bearings. Negative speed with
  // the nose pointing forwards is what makes it read as being shoved back down
  // the circuit instead of driving off in reverse.
  if (car._setback > 0) {
    car._setback--;

    const on = findClosestTrackPoint(car._x, car._z);
    const at = splinePoints[on._index];
    const next = splinePoints[(on._index + 1) % totalSplinePoints];
    const trackYaw = Math.atan2(next[0] - at[0], next[2] - at[2]);

    let diff = trackYaw - car._yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // Shortest way round.
    car._yaw += diff * 0.35;
    car._roll *= 0.85;

    car._speed = car._setback > 0 ? -SETBACK_SPEED : 0;

  } else if (car._setbackImmune > 0) {
    car._setbackImmune--;
  }

  // Process car whether finished or not.
  car._x += Math.sin(car._yaw) * car._speed;
  car._z += Math.cos(car._yaw) * car._speed;

  // Rainbow Rails catch the unicorn at the edge before the grass can slow it.
  if (car === playerCar && railsUp()) holdRails(car);

  const halfLen = CAR_LENGTH / 2;
  const speedLookAhead = Math.max(0, car._speed) * 1.2;
  const frontDist = halfLen + speedLookAhead;

  const frontX = car._x + Math.sin(car._yaw) * frontDist;
  const frontZ = car._z + Math.cos(car._yaw) * frontDist;
  const backX = car._x - Math.sin(car._yaw) * halfLen;
  const backZ = car._z - Math.cos(car._yaw) * halfLen;

  const frontTrackY = findClosestTrackPoint(frontX, frontZ)._point[1];
  const backTrackY = findClosestTrackPoint(backX, backZ)._point[1];
  const centerTrack = findClosestTrackPoint(car._x, car._z);
  const centerTrackY = centerTrack._point[1];

  const targetPitch = Math.atan2(frontTrackY - backTrackY, CAR_LENGTH + speedLookAhead);
  car._pitch += (targetPitch - car._pitch) * Math.min(1.0, 0.20 + Math.abs(car._speed) * 0.08);

  const reqCenter = centerTrackY;
  const reqFront = frontTrackY - frontDist * Math.sin(car._pitch);
  const reqRear = backTrackY + halfLen * Math.sin(car._pitch);

  const targetY = Math.max(reqCenter, reqFront, reqRear);

  // Note: This prolly needs to go since we will prolly just delete all cars at cup end.

  car._y += (targetY - car._y) * 0.35;
  if (car._y < targetY) car._y = targetY;

  // if (!car._fly) {
  //   car._y += (targetY - car._y) * 0.35;
  //   if (car._y < targetY) car._y = targetY;
  // }

  if (centerTrack._dist > halfTrack - CAR_RADIUS) {
    // Make sparks if the car is at all off the track.
    for (let i = 0; i < 4; i++) {
      newParticle(
        car._x + (Math.random() - 0.5) * CAR_WIDTH,
        car._y + 5.0 + Math.random(),
        car._z + (Math.random() - 0.5) * CAR_LENGTH,
        (Math.random() - 0.5) * 3,
        0,
        (Math.random() - 0.5) * 3,
        1,
        1.0,
        [1.0, 0.0, 0.0]
      );
    }

  } else if (car._speed > 0.5) {

    const yaw = car._yaw;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);

    const pSpeed = 1 + Math.random() * 2; // Particle ejection speed

    const wSpread = (Math.random() - 0.5) * CAR_WIDTH; // Random offset across the front bumper width.

    newParticle(
      // Spawn at rear bumper (-half length along facing vector + width spread).
      car._x + sin * (CAR_LENGTH * 0.5) + cos * wSpread, // _x.
      car._y + 2.0,                                      // _y (exhaust height).
      car._z + cos * (CAR_LENGTH * 0.25) - sin * wSpread, // _z.

      // Velocity: thrust backward relative to car angle.
      -sin * pSpeed,        // vx.
      Math.random() * 0.5,  // vy (slight upward float).
      -cos * pSpeed,        // vz.
      1,   // size.
      1.0, // life.
      [Math.random(), Math.random(), Math.random()] // color.
    );
  }

  // Handle offtrack situation.
  const isOffTrack = centerTrack._dist > maxEdgeDistance;

  if (isOffTrack) {
    // Cap maximum speed to 1.
    car._speed = Math.min(car._speed, 1);

    // Extract track position from point array [x, y, z].
    const trackX = centerTrack._point[0];
    const trackZ = centerTrack._point[2];

    const toTrackX = trackX - car._x;
    const toTrackZ = trackZ - car._z;

    // Hard boundary limit (maxEdgeDistance + 3).
    const maxOuterDist = maxEdgeDistance + 3;

    if (centerTrack._dist > maxOuterDist) {
      const pushFactor = (centerTrack._dist - maxOuterDist) / centerTrack._dist;
      
      // Clamp position back to outer boundary.
      car._x += toTrackX * pushFactor;
      car._z += toTrackZ * pushFactor;
      
      // Kill momentum if grinding the boundary.
      car._speed = Math.min(car._speed, 0.2);
    }

    // AI steering correction towards track ahead.
    // Note: could do with some tweaking.
    if (car !== playerCar) {
      // Look 2 points ahead on the spline to avoid aiming backward at inner corner apexes.
      const aheadIdx = (centerTrack._index + 2) % totalSplinePoints;
      const targetPoint = splinePoints[aheadIdx];

      const toTrackX = targetPoint[0] - car._x;
      const toTrackZ = targetPoint[2] - car._z;

      // Project target into car's local space.
      // Positive localX = Target is to the Right | Negative localX = Target is to the Left.
      const yaw = car._yaw;
      const localX = toTrackZ * Math.sin(yaw) - toTrackX * Math.cos(yaw);

      // Steer towards target: turn Right if positive, turn Left if negative.
      if (Math.abs(localX) > 1.0) {
        car._yaw -= Math.sign(localX) * 0.05;
      }
    }
  }

  // Overtaking.
  if (car !== playerCar) {
    let avoidSteer = 0;

    for (const other of allCars) {
      if (other === car) continue;

      const dx = other._x - car._x;
      const dz = other._z - car._z;

      const yaw = car._yaw;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);

      // Project relative position into car's local coordinates.
      const localZ = dx * sin + dz * cos;  // Forward distance.
      const localX = dz * sin - dx * cos;  // Sideways offset.

      // Check if 'other' is ahead (0 to 120 units), directly in path (< 15 units wide), and slower.
      if (localZ > 0 && localZ < 120 && Math.abs(localX) < 15 && car._speed > other._speed) {
        // Strength increases as the car gets closer (1.0 when touching, 0.0 at range 120).
        const urgency = 1 - (localZ / 120);

        // Dodge away: if obstacle is on the right (localX >= 0), steer left (+yaw).
        // If obstacle is on the left (localX < 0), steer right (-yaw).
        avoidSteer += (localX >= 0 ? 1 : -1) * urgency * 0.04;
      }
    }

    // Apply avoidance bias alongside track-following steering.
    car._yaw += avoidSteer;
  }

  return centerTrack;
};

// Update AI driven cars.
const updateAiCars = e => {
  if (playersEnabled) {

    aiCars.forEach(car => {
      if (!car._finished) {

        const nearest = findClosestTrackPoint(car._x, car._z);
        let targetingPad = false;

        // One-time decision zone per slip pad (~40 spline points ahead). The
        // pads spin you out now, so the better drivers aim to be on the far
        // side of the track from wherever the pad has slid to, and the rest
        // hold their lane and take their chances.
        for (const pad of slipPadData._slipPads) {
          const pointsAhead = (pad._idx - nearest._index + totalSplinePoints) % totalSplinePoints;

          if (pointsAhead > 5 && pointsAhead < 45) {
            targetingPad = true;
            // Whether it can be bothered is rolled ONCE per pad encounter, but
            // where it dodges to is re-read every tick: the pad is still
            // sliding, and a line picked forty points back would be aimed at
            // wherever the pad used to be.
            if (car._nextPad !== pad) {
              car._nextPad = pad;
              car._dodgePad = aiRandom() < car._skill ? 1 : 0;
            }
            if (car._dodgePad) {
              // A pad's lane is measured along R, the AI's along the opposite
              // normal, hence the sign flip. Dodge to the roomier side of it.
              const padLane = -pad._padLane;
              const room = halfTrack - CAR_WIDTH;
              car._targetOffset = Math.max(-room, Math.min(room, padLane + (padLane > 0 ? -1 : 1) * trackWidth * 0.35));
            } else {
              car._targetOffset = car._baseOffset;
            }
            break;
          }
        }

        // Return to base lane when out of pad targeting zone.
        if (!targetingPad) {
          car._targetOffset = car._baseOffset;
        }

        // Smoothly lerp lane offset toward target.
        car._laneOffset += (car._targetOffset - car._laneOffset) * 0.05;

        // Track spline lookahead & steering.
        const lookAheadIdx = (nearest._index + 12) % totalSplinePoints;
        const targetPt = splinePoints[lookAheadIdx];
        const nextPt = splinePoints[(lookAheadIdx + 1) % totalSplinePoints];
        const dx = nextPt[0] - targetPt[0], dz = nextPt[2] - targetPt[2];
        const len = Math.hypot(dx, dz) || 1;

        const targetX = targetPt[0] + (-dz / len) * car._laneOffset;
        const targetZ = targetPt[2] + (dx / len) * car._laneOffset;

        if (!car._setback) {
          const desiredYaw = Math.atan2(targetX - car._x, targetZ - car._z);
          let diff = desiredYaw - car._yaw;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          car._yaw += diff * 0.08;

          // Update speed, accounting for boost.
          const rate = car._speed > car._maxSpeed ? BOOST_FALLOFF : 0.05; // 0.015 gives a long, smooth roll-off
          car._speed += (car._maxSpeed - car._speed) * rate;
        }
      }

      updateCar(car);

    });
  }
};



// Main game loop.
const render = draw => {

  // 
  // Render Sky (negates the requirement to clear the screen).
  // 

  if (draw) {
    gl.disable(DEPTH_TEST);
    gl.useProgram(skyProgram);
    gl.uniform3fv(uSkyLoc, skyForRender());
    gl.bindVertexArray(emptyVAO);
    gl.drawArrays(TRIANGLES, 0, 3);
    gl.enable(DEPTH_TEST);
  }

  if (gameMode < MODE_PLAYING) { // MODE_MENUS.
    if (draw) renderMenuClouds();

  } else { // MODE_PLAYING.

    // Slide the pads along their sweeps, then spawn a shimmer over each one.
    if (!isFrozen() && playersEnabled) {
      simTick++;
      updateSlipPads();
    }

    if (!isFrozen()) slipPadData._slipPads.forEach(pad => {
      newParticle(
        pad.x - 10 + Math.random() * 20, // _x
        pad.y -4, // _y
        pad.z - 5 + Math.random() * 10, // _z
        0, // vx
        1 + Math.random(), // vy
        0, // vz
        2, // size
        1.0, // life
        // A pad Golden Touch is pulling in shimmers gold, so it reads as
        // coming for you.
        pad._pull > 0 ? [1.0, 0.85, 0.2] : [Math.random(), Math.random(), Math.random()] // color
      );
    });

    // Anyone who touches a pad is knocked back. Most boosts make the player
    // untouchable for their window, the same as they do for collisions with
    // other unicorns; Golden Touch turns the pad into a burst instead, and
    // Rainbow Rails only guards the edges, so a pad still catches it.
    allCars.forEach(car => {
      if (car._setback > 0 || car._setbackImmune > 0 || car._finished) return;

      const pad = slipPadData._slipPads.find(
        pad => Math.hypot(car._x - pad.x, car._z - pad.z) < pad._padRadius + CAR_RADIUS
      );
      if (!pad) return;

      if (car === playerCar && boostEffect) {
        if (boostEffect.golden) {
          goldenPadTouched(pad);
          return;
        }
        if (liveEffect().padImmune) return;
      }

      setBack(car);
    });

    // Airborne on a Rainbow Leap: the flight moves the unicorn instead of the
    // usual steering and driving, until it lands.
    const airborne = !!leap;
    if (airborne) flyLeap(playerCar);

    if (!airborne && playersEnabled && !playerCar._finished && !playerCar._setback) { // Process player movement if players are enabled.

      if (liveEffect() && liveEffect().autopilot) {
        // Nitro drives for you: steering input is ignored for its window and
        // the unicorn follows the circuit itself. See autopilotSteer. Freeze
        // does not — the whole point there is that you still drive.
        autopilotSteer(playerCar);

      } else {

        // Steering left/right: keyboard, or holding a side of the screen.
        const steerLeft = keys[options.L] || touchSteer > 0;
        const steerRight = keys[options.R] || touchSteer < 0;

        if (steerLeft && !steerRight) {
          playerCar._yaw += playerCar._turnSpeed; playerCar._roll += (0.25 - playerCar._roll) * 0.1;
        } else if (steerRight && !steerLeft) {
          playerCar._yaw -= playerCar._turnSpeed; playerCar._roll += (-0.25 - playerCar._roll) * 0.1;
        } else {
          playerCar._roll *= 0.9;
        }
      }

      // Feud: the unicorn always gallops, so a phone needs only one thumb.
      // Braking stays on the keyboard for anyone who wants it.
      if (keys[options.B]) {
        playerCar._speed = Math.max(-2.5, playerCar._speed - playerCar._braking);
      } else {
        const topSpeed = playerCar._maxSpeed * (liveEffect() ? liveEffect().multiplier : 1);
        const rate = playerCar._speed > topSpeed ? BOOST_FALLOFF : 0.05;
        playerCar._speed += (topSpeed - playerCar._speed) * rate;
      }
    }

    // const centerTrack = updateCar(playerCar);
    if (!airborne) updateCar(playerCar);

    if (!airborne && liveEffect() && liveEffect().autopilot) holdRacingLine(playerCar);

    //
    // Handle collisions between cars.
    //

    // const allCars = [playerCar, ...aiCars];
    const playerGhosted = !!(liveEffect() && liveEffect().ghost);
    for (let i = 0; i < allCars.length; i++) {
      for (let j = i + 1; j < allCars.length; j++) {
        if (playerGhosted && (allCars[i] === playerCar || allCars[j] === playerCar)) continue;
        resolveCollision(allCars[i], allCars[j]);
      }
    }

    // 
    // Camera calculations for the currently targeted car.
    // 

    if (playerCar._finished) camDist = Math.min(camDist * 1.01, 300); // Pan out after race finish.
    const camBaseHeight = 28 + floatHeight;

    const theta = -cameraTarget._pitch;
    const relY = camBaseHeight * Math.cos(theta) - (-camDist) * Math.sin(theta);
    const relZ = camBaseHeight * Math.sin(theta) + (-camDist) * Math.cos(theta);

    const targetEye = [
      cameraTarget._x + Math.sin(cameraTarget._yaw) * relZ,
      cameraTarget._y + relY,
      cameraTarget._z + Math.cos(cameraTarget._yaw) * relZ
    ];

    const targetLook = [
      cameraTarget._x + Math.sin(cameraTarget._yaw) * 40,
      cameraTarget._y + floatHeight + 5,
      cameraTarget._z + Math.cos(cameraTarget._yaw) * 40
    ];

    camEye[0] += (targetEye[0] - camEye[0]) * 0.14;
    camEye[1] += (targetEye[1] - camEye[1]) * 0.14;
    camEye[2] += (targetEye[2] - camEye[2]) * 0.14;

    const camGround = findClosestTrackPoint(camEye[0], camEye[2]);

    if (camEye[1] < camGround._point[1] + 18.0) camEye[1] = camGround._point[1] + 18.0;

    camLook[0] += (targetLook[0] - camLook[0]) * 0.18;
    camLook[1] += (targetLook[1] - camLook[1]) * 0.18;
    camLook[2] += (targetLook[2] - camLook[2]) * 0.18;

    // 
    // Bind Scene Shader and Upload Camera State.
    // 

    if (draw) {
    gl.useProgram(sceneProgram);
    gl.uniform3fv(uSceneSkyLoc, skyForRender());
    gl.uniform1f(uGrayLoc, isFrozen() ? 1 : 0);
    gl.uniform1f(uWhiteLoc, 0);
    gl.uniform3fv(uCamEye, camEye);
    gl.uniform3fv(uCamLook, camLook);

    // 
    // Render static world objects:
    // - Track.
    // - Checkpoints.
    // - Cliffs.
    // - Clouds.
    // 
    gl.uniform2f(uLeanLoc, 0, 0);

    gl.uniform3f(uPos, 0, 0, 0);
    gl.uniform2f(uRot, 0, 0);
    currentTrackVAOs.forEach(obj => {
      gl.bindVertexArray(obj.vao);
      gl.drawElements(TRIANGLES, obj.count, UNSIGNED_SHORT, 0);
    });

    // The slip pads move, so each is drawn at wherever its sweep has taken it.
    slipPadData._slipPads.forEach(pad => {
      gl.uniform3f(uPos, pad.x, pad.y, pad.z);
      gl.bindVertexArray(pad._vao.vao);
      gl.drawElements(TRIANGLES, pad._vao.count, UNSIGNED_SHORT, 0);
    });
    gl.uniform3f(uPos, 0, 0, 0);

    // Rainbow Rails, only while that boost holds them up. Washed a little
    // toward white and pulsing, so they read as light rather than scenery.
    if (railsUp()) {
      gl.uniform1f(uWhiteLoc, 0.3 + 0.15 * Math.sin(performance.now() / 120));
      railVAOs.forEach(obj => {
        gl.bindVertexArray(obj.vao);
        gl.drawElements(TRIANGLES, obj.count, UNSIGNED_SHORT, 0);
      });
      gl.uniform1f(uWhiteLoc, 0);
    }
    }

    // 
    // Update Particles.
    // 

    const pVerts = [];
    let pIndices = [];

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (!isFrozen()) {
        p._x += p._vx;
        p._y += p._vy;
        p._z += p._vz;
        p._life -= 0.05;
      }

      if (p._life <= 0) {
        particles.splice(i, 1);
      } else {
        const size = (3.5 * p._size) * p._life;
        const col = [p._color[0] * p._life, p._color[1] * p._life, p._color[2] * p._life];
        addQuad(pVerts, pIndices, p._x, p._y, p._z, size, col);
      }
    }

    // 
    // Render Particles.
    // 

    if (draw && pIndices.length > 0) {
      gl.enable(BLEND);
      gl.blendFunc(SRC_ALPHA, ONE);
      gl.depthMask(false);

      gl.bindVertexArray(pVAO);
      gl.bindBuffer(ARRAY_BUFFER, pVBO);
      gl.bufferData(ARRAY_BUFFER, new Float32Array(pVerts), DYNAMIC_DRAW);
      gl.bindBuffer(ELEMENT_ARRAY_BUFFER, pEBO);
      gl.bufferData(ELEMENT_ARRAY_BUFFER, new Uint16Array(pIndices), DYNAMIC_DRAW);

      gl.drawElements(TRIANGLES, pIndices.length, UNSIGNED_SHORT, 0);

      gl.depthMask(true);
      gl.disable(BLEND);
    }

    if (!isFrozen()) updateAiCars();

    allCars.forEach(car => {

      if (playersEnabled && !car._finished) car._currentLapTime++; // Increment lap time.

      // Update race position.
      const currentIdx = findClosestTrackPoint(car._x, car._z)._index;

      // A unicorn mid-leap is credited for the whole jump when it lands (see
      // flyLeap), so the line is not judged from wherever its arc passes over.
      if (!(car === playerCar && leap)) {
        if (car._lastIdx > totalSplinePoints - 20 && currentIdx < 20) crossFinishLine(car);

        if (car._lastIdx < 20 && currentIdx > totalSplinePoints - 20) car._lap--; // Cross finish line backward.
        car._lastIdx = currentIdx;
      }
      car._progress = car._lap * totalSplinePoints + currentIdx;

      // Render.
      if (draw) {
        gl.uniform1f(uGrayLoc, (isFrozen() && car !== playerCar) ? 1 : 0);
        gl.uniform1f(uWhiteLoc, car === playerCar ? glowAmount() : 0);
        gl.uniform2f(uLeanLoc, car._steer || 0, car._pitch || 0);
        gl.uniform3f(uPos, car._x, car._y + floatHeight, car._z);
        gl.uniform2f(uRot, -car._pitch, car._yaw + car._roll);
        gl.bindVertexArray(car._carVAO.vao);

        gl.drawElements(TRIANGLES, car._carVAO.count, UNSIGNED_SHORT, 0);
      }
    });

    // 
    // Process engine noise.
    // 

    const maxAudibleDist = 450;
    const stopSpeedThreshold = 1.25; // Full volume above 1.0, fades out as speed drops below 1.0.

    if (options.S) {

      allCars.forEach(car => {
        if (!car._audio) initCarAudio(car);

        const { osc, gain, panner } = car._audio;

        const speed = Math.abs(car._speed);

        // Calculate a 0.0 -> 1.0 factor for cars rolling to a stop.
        // At speed >= 1.0, factor is 1.0. Below 1.0, it smoothly drops to 0.0.
        const stopFactor = Math.max(0, Math.min(1, speed / stopSpeedThreshold));

        osc.frequency.setValueAtTime(40 + speed * 12, zzfxAudioContext.currentTime); // Engine Pitch (Revving).

        let targetVolume = 0; // Determine target volume.

        if (car === playerCar) {

          targetVolume = 0.03 * stopFactor; // Overall loudness of player car engine.

        } else { // AI Cars: Distance & Panning.
          
          const dx = car._x - playerCar._x;
          const dz = car._z - playerCar._z;
          const dist = Math.hypot(dx, dz);

          if (dist <= maxAudibleDist) {
            const distFactor = 1 - dist / maxAudibleDist;
            targetVolume = distFactor * 0.1 * stopFactor;
            if (panner) {
              const yaw = playerCar._yaw;
              const localX = dz * Math.sin(yaw) - dx * Math.cos(yaw);
              const pan = Math.max(-1, Math.min(1, localX / 100.0));
              panner.pan.setValueAtTime(pan, zzfxAudioContext.currentTime);
            }
          }
        }

        if (finshedCarCount > 2 || (isFrozen() && car !== playerCar)) targetVolume = 0;

        gain.gain.setTargetAtTime(targetVolume, zzfxAudioContext.currentTime, 0.05);
      });
    }

  }

  // 
  // Render UI.
  // 
  if (countingDown && --countdownTimer <= 0) countdownFunction();

  tickBoost();

  if (draw) {
    ctx.clearRect(0, 0, u.width, u.height);
    renderHUD();
  }

  // Reset frame click flag.
  mouseClicked = false;

  // 
  // Finally stop any music that needs to be stopped.
  // 

  for (let i = musicToStop.length; i--;) {
    const musicObject = musicToStop[i];
    if ((musicObject._timer --) < 0) {
      musicObject._buffer.stop();
      musicToStop.pop();
    }
  }

};

// Feud: a fixed 60 Hz simulation. The original stepped once per display
// refresh, which would race twice as fast on a 120 Hz phone. A frame that
// falls behind catches up with extra steps and only the last one is drawn.
const STEP_MS = 1e3 / 60;
const MAX_STEPS_PER_FRAME = 4;
let stepClock = 0;
let lastFrameAt = 0;

const frame = e => {
  requestAnimationFrame(frame);

  // performance.now is held still by ../_feud/hold.js until the Feud
  // countdown ends, so nothing steps (or draws) while the host counts down.
  const now = performance.now();
  stepClock += Math.min(now - lastFrameAt, 250);
  lastFrameAt = now;

  // The 1 ms slack stops a 60 Hz display whose frames land a hair early from
  // skipping a step and doubling up on the next frame. It never speeds the
  // race up: every step still pays a full STEP_MS out of the clock.
  const due = e => stepClock >= STEP_MS - 1;

  for (let steps = 1; due() && steps <= MAX_STEPS_PER_FRAME; steps++) {
    stepClock -= STEP_MS;
    render(!due() || steps === MAX_STEPS_PER_FRAME);
  }

  if (due()) stepClock = 0; // Too far behind: drop the backlog.
};

const randomTrackName = s => {
let a=["Sparkle","Dazzle","Glitter","Twinkle","Shimmer","Neon","Rainbow","Prism","Crystal","Moonbeam","Starlight","Cosmic","Nebula","Pixel","Volt","Turbo","Phantom","Mystic","Iridescent","Fractal","Echo","Flare","Glimmer","Radiance","Lunar","Solar","Blaze","Aurora","Nova","Storm","Ember","Twilight","Celestial","Dream","Velvet", "Pixie","Velvet","Midnight","Sugar"];

let b=["Runway","Speedway","Circuit","Pass","Trail","Dash","Ridge","Vortex","Bend","Curve","Straight","Chicane","Apex","Loop","Spiral","Drift","Climb","Drop","Glide","Sprint","Burst","Rush","Surge","Twist","Sway","Path","Lane","Track","Pulse","Flux","Run","Shift","Mile","Crest","Rally","Way","Line","Turn","Ride","Flow"];
  let i=(randomFloat()*999)|0;
  return a[i%a.length] + ' ' + b[(i*17)%b.length];
};


// Feud: one Instant Race instead of the seven-track Rainbow Cup, with the
// values the original instant race menu applies for these choices:
// size GIGANTIC, hilliness HILLY, opponents ADEPT, laps TWO.
// The seed is fixed so every player races the identical circuit ("Nova Mile"),
// picked out of 30,000 for the most cornering of any drivable layout: 16
// left-right switches a lap and a hairpin down to a 210-unit radius, which the
// 130-wide track lets you carry speed through on a good line. Only the sky
// changes between attempts.
const RACE_SEED = 201300980;

const raceTrack = {
  _seed: RACE_SEED,
  _trackName: '',
  _radius: 1600,    // GIGANTIC.
  _numPoints: 28,   // GIGANTIC.
  _trackWidth: 130, // GIGANTIC.
  _hillAmp1: 50,    // HILLY.
  _hillAmp2: 45,    // HILLY.
  _aiSkill: .70,    // ADEPT.
  _aiSpeed: 7.35,   // ADEPT.
  _numberOfLaps: 2, // TWO.
  _gradient: (Math.random() * 7) | 0, // A fresh sky each attempt.
  _aiCarCount: 6,
  _boosterCount: 5, // More gold on a twistier circuit: something to aim at out of the turns.
  _checkPointCount: 5,
};

// Name the circuit the way the instant race generator names this seed.
randomState = RACE_SEED;
generateTrack(raceTrack._radius, raceTrack._numPoints, raceTrack._hillAmp1, raceTrack._hillAmp2);
raceTrack._trackName = randomTrackName();

let trackReady = false;
let startRequested = false;
let raceStarted = false;
let raceStartedAt = 0;
let raceTimeMs = 0;
let finishPlace = 0;
let runPosted = false;

addEventListener('message', e => {
  const data = e && e.data;
  if (data && typeof data === 'object' && data.type === 'feud_game_start') startRace();
});

onload = e => {
  for (let i = 0; i < 7; i++) accentColors[i] = i; // Fixed colors: the player is red.

  instantRacing = true;
  newTrack(raceTrack);

  gameMode = MODE_PLAYING;
  currentMenu = HUD_MENU;
  menuY = 0;

  // Let the chase camera settle behind the grid before anything is shown.
  for (let i = 0; i < 90; i++) render(false);
  render(true);

  trackReady = true;
  lastFrameAt = performance.now();
  requestAnimationFrame(frame);

  if (window.top === window) {
    beginCountDown(); // Opened directly: count down ourselves.
  } else if (startRequested) {
    startRace();
  } else {
    // Same safety net as hold.js: never leave the grid frozen.
    setTimeout(startRace, 15e3);
  }
};

const FX_CLICK        = 0;
const FX_CHECKPOINT   = 1;
const FX_BOOSTER      = 2;
const FX_COLLIDE      = 3;
const FX_CHANGE_MENU  = 4;
const FX_321          = 5;
const FX_GO           = 6;
const FX_FINISHLINE   = 7;
const FX_BESTLAPTIME  = 8;
const FX_FIREWORKS    = 9;
const FX_INSTANT      = 10;

createAudioContext();
// 0. FX_CLICK
// newSound(...[,0,829,,.02,.02,2,3.9,,-97,418,.02,.02,,,,,.93,.01]); // Blip 173
newSound(...[0.5,0,443,.01,.01,.14,,3.9,,,473,.07,,,23,,.06,.67,.04]); // Pickup 1803

// 1. FX_CHECKPOINT
newSound(...[1.8,0,437,.01,.04,.08,1,1.1,,,490,.07,,,,,.06,.71,.02]); // Pickup 1666
// newSound(...[1.8,0,365,.01,.18,.24,,1.3,,,-72,.08,,,,,.16,.57,.21]); // (Powerup 113)

// 2. FX_BOOSTER
newSound(...[1.2,0,503,.02,.09,.17,,2.5,,47,212,.06,.02,.1,,,.08,.73,.01,,-811]); // Pickup 1442

// 3. FX_COLLIDE
newSound(...[.2,0,241,.01,.08,.08,1,.4,4,,417,.09,,.4,31,,,.68,.05]); // Pickup 1678

// 4. FX_CHANGE_MENU
newSound(...[.1,0,77,.02,.03,.01,2,3.3,-65,11,-354,.04,,,,,,.92,.02,,100]); // Blip 2057
// newSound(...[.1,0,599,.04,.22,.006,5,1.0,,,-6,.02,,,6.2,.1,,.8,.01]); // Random 1894
// // newSound(...[.2,0,425,.01,.03,.04,2,1.6,4,,,,,,53,,.06,.92,.01,,-1472]); // Blip 1747
// newSound(...[1.5,0,259,.02,.1,.11,1,3,,,-9,.18,,,24,,.34,.88,,.01,103]); // Random 1849

// 5. FX_321
newSound(...[.5,,130,.03,.06,.11,1,.1,,,,,,,,,.19,.75,.2]); // Music 1839 (C1)

// 6. FX_GO
newSound(...[.5,,523,.03,.06,.11,1,.1,,,,,,,,,.19,.75,.2]); // Music 1839 (C3)

// 7. FX_FINISHLINE
newSound(...[1.5,0,451,.09,.26,.39,,2.1,,,-76,.18,,.1,,,.09,.71,.18]); // Powerup 1997

// 8. FX_BESTLAPTIME
newSound(...[2,0,36,,.43,.46,,1.3,69,,,,,,,.1,.32,.62,.01,.01]); // Random 2128
// newSound(...[.4,0,168,.02,.01,.06,5,.49,18,10,,,,,1.2,,,.64,.08,,444]); // Shoot 1546

// 9. FX_FIREWORKS.
newSound(...[.15,0,10,,.03,.02,4,2,-4,82,13,,.05,,.9,,,.52,.15,.36,185]); // Random 2220

// 10. FX_INSTANT.
newSound(...[.7,0,352,.1,.28,.39,1,1.4,-3,-295,495,.09,.03,,,,,.78,.3,.46,434]); // Powerup 75

//#region UI
let globalAlpha = 15; // 0 to 15.
let currentMenu = ''; // MAIN_MENU, OPTIONS_MENU, HUD_MENU, etc.
let hoveredControl = null;
let bindingTarget = null; // Key currently being rebound.

let menuAnimating;
let menuAnimIncrement;
let menuAnimTimer;
let menuAnimDirection;
let nextMenu;
let menuY = 0;

let countingDown;
let countdownTimer;
let countdownFunction;
let countdownText;
let countdownTextY;
let countdownTextSize;
let countDownTextColor;

const countdown = (time, text, y, size, color, fn) => {
  countdownTimer = time;
  countdownText = text;
  countdownTextY = y;
  countdownTextSize = size;
  countDownTextColor = color;
  countdownFunction = fn;
  countingDown = true;
};

// Open the given menu.
const openMenu = menu => {
  playSound(FX_CHANGE_MENU);
  nextMenu = menu;
  mouseEnabled = false;
  menuAnimIncrement = 1;
  menuAnimating = true;
  menuAnimDirection = 1;
};

const ctx = u.getContext`2d`;

// ROYGBIV Hex Colors mapped to !@#$%^&
// ROYGBIV Fills and matching Dark Shades for Outlines
const TAGS         = '!@#$%^&';
const PALETTE      = ['#f77', '#fa6', '#fe7', '#7e8', '#6cf', '#88e', '#d8e'];
const DARK_PALETTE = ['#b44', '#b74', '#bb4', '#3b5', '#29c', '#45b', '#95b'];

// Mouse Tracking.
let mouseX = mouseY = 0;
let mouseClicked;
let mouseEnabled = 1;

// Parse and render formatted text with inline color codes (!@#$%^&) corresponding to the colors of the rainbow (ROYGBIV).
const drawText = (str, x, y, size, align, isHovered = false) => {

  // y += menuY;

  ctx.save();
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const spacing = size * 0.20; // Spacing scales proportionally with font size.

  // Parse string into individual characters with color, width, and rotation.
  let curFill = '#fff', curDark = '#777', totalW = 0;
  const chars = [];

  for (let i = 0; i < str.length; i++) {
    
    const ch = str[i], tagIdx = TAGS.indexOf(ch);
    
    if (tagIdx !== -1) {

      curFill = PALETTE[tagIdx];
      curDark = DARK_PALETTE[tagIdx];

    } else {

      const w = ctx.measureText(ch).width;
      chars.push([
        ch,
        curFill,
        curDark,
        w,
        Math.sin(chars.length * 2.2) * 0.12 // Slight deterministic tilt (approx +/- 7 degrees).
      ]);

      totalW += w + spacing;
    }
  }
  if (chars.length) totalW -= spacing; // Remove trailing spacing.

  ctx.lineWidth = size * (isHovered ? 0.35 : 0.25);
  let curX = align === 'left' ? x : (align === 'right' ? x - totalW : x - totalW / 2);

  // Finally render the string.
  // for (const [c, f, d, w, rot] of chars) {
  //   const charCenterX = curX + w / 2;
  //   ctx.save();
  //   ctx.translate(charCenterX, y); // Tilt.
  //   ctx.rotate(rot);
  //   ctx.strokeStyle = d + Math.min(15, Math.max(0, globalAlpha)).toString(16);; // Outline.
  //   ctx.strokeText(c, 0, 0);
  //   ctx.fillStyle = f + Math.min(15, Math.max(0, globalAlpha)).toString(16);; // Fill.
  //   ctx.fillText(c, 0, 0);
  //   ctx.restore();
  //   curX += w + spacing;
  // }

  for (const [c, f, d, w, rot] of chars) {
    const charCenterX = curX + w / 2;
    ctx.save();
    ctx.translate(charCenterX, y); // Tilt.
    ctx.rotate(rot);
    ctx.strokeStyle = d;// + Math.min(15, Math.max(0, globalAlpha)).toString(16); // Outline.
    ctx.strokeText(c, 0, 0);

    // 3D Glossy Radial Gradient (Light source from top-left).
    const lx = -w * 0.15, ly = -size * 0.2;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, size * 0.35);
    g.addColorStop(0, '#eee');
    g.addColorStop(1, f);// + Math.min(15, Math.max(0, globalAlpha)).toString(16));

    ctx.fillStyle = g; // Gradient Fill.
    ctx.fillText(c, 0, 0);
    ctx.restore();
    curX += w + spacing;
  }

  ctx.restore();
};

// Render the mini map.
const drawUIMinimap = (x, y, w, h) => {

  ctx.save();
  ctx.translate(x, y);

  const mWidth = w;
  const mHeight = h;
  const sX = mWidth / (maxX - minX || 1);
  const sZ = mHeight / (maxZ - minZ || 1);

  const toMap = (wx, wz) => [
    (wx - minX) * sX,
    (wz - minZ) * sZ
  ];

  // Track Path.
  ctx.beginPath();
  ctx.strokeStyle = `#ffe6`;
  ctx.lineWidth = 30;
  for (let i = 0; i < splinePoints.length; i+=12) {
    const [px, py, pz] = splinePoints[i];
    const [mx, my] = toMap(px, pz);
    i === 0 ? ctx.moveTo(mx, my) : ctx.lineTo(mx, my);
  }
  ctx.closePath();
  ctx.stroke();

  // Start / Finish Line
  const p0 = splinePoints[0], p1 = splinePoints[2];
  const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dz) || 1;
  const nx = (-dz / len) * trackWidth * 0.5, nz = (dx / len) * trackWidth * 0.5;
  const [fx1, fy1] = toMap(p0[0] - nx, p0[2] - nz);
  const [fx2, fy2] = toMap(p0[0] + nx, p0[2] + nz);

  ctx.beginPath();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 8;
  ctx.moveTo(fx1, fy1);
  ctx.lineTo(fx2, fy2);
  ctx.stroke();

  if (currentMenu !== INSTANT_MENU) {
    // Cars.
    allCars.forEach(car => {
      const [mx, my] = toMap(car._x, car._z);
      ctx.fillStyle = `${PALETTE[car._accentColor]}c`;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
};

const formatLapTime = frames => {
  const totalSec = (frames / 60) | 0;
  const mins = (totalSec / 60) | 0;
  const secs = totalSec % 60;
  const tenths = ((frames % 60) / 6) | 0; // Splice 60 frames into 10ths.
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
};

const formatRaceTime = ms => {
  const total = Math.max(0, ms | 0);
  const mins = (total / 6e4) | 0;
  const secs = ((total % 6e4) / 1e3) | 0;
  const hundredths = ((total % 1e3) / 10) | 0;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${hundredths < 10 ? '0' : ''}${hundredths}`;
};

const ordinal = n => {
  const teen = n % 100 > 10 && n % 100 < 14;
  return n + ((!teen && ['TH', 'ST', 'ND', 'RD'][n % 10]) || 'TH');
};

const resumeAudio = e => {
  if (zzfxAudioContext && zzfxAudioContext.state !== 'running') zzfxAudioContext.resume();
};

// Release the unicorns. Called when the Feud countdown ends, or after our own
// count when the page is opened directly. Safe to call more than once.
const startRace = e => {
  if (!trackReady) {
    startRequested = true;
    return;
  }
  if (raceStarted) return;

  raceStarted = true;
  raceStartedAt = performance.now();
  playersEnabled = true;

  resumeAudio();
  playSound(FX_GO);
  countdown(45, 'GO', 400, 250, COLOR_GREEN, e => countingDown = false);

  const hint = document.getElementById('hint');
  if (hint) setTimeout(e => hint.classList.add('hide'), 4e3);
};

const beginCountDown = e => {
  playSound(FX_321);
  countdown(60, '3', 400, 250, COLOR_RED, e => {
    playSound(FX_321);
    countdown(60, '2', 400, 250, COLOR_ORANGE, e => {
      playSound(FX_321);
      countdown(60, '1', 400, 250, COLOR_YELLOW, startRace);
    });
  });
};

// The player crossed the line after the last lap. Fires once.
const finishRun = place => {
  if (runPosted) return;
  runPosted = true;

  raceTimeMs = Math.round(raceElapsedMs());
  finishPlace = place;

  if (window.parent && window.parent !== window) {
    try {
      window.parent.postMessage(
        { type: 'feud_game_complete', game: GAME_SLUG, time_ms: raceTimeMs, timeMs: raceTimeMs },
        '*'
      );
    } catch (e) {}
  }
};

// ---------------------------------------------------------------------------
// Boosts.
//
// This file never decides whether the player may have a boost. The buttons
// live in the parent page and only send "feud_boost_activate" after the server
// has already debited one from the player's wallet, so everything here is the
// effect itself. Duration is server-owned and arrives with the message.
//
// The boosts differ in kind, not degree:
//
//   nitro  - 2x top speed, and the unicorn drives itself for the window (see
//            autopilotSteer). At 2x, hand steering mostly ends in the grass,
//            where the game slows you to a crawl.
//   freeze - the world stops. Rivals hold still, the scenery drains to black
//            and white, and the race clock stops counting. The player keeps
//            their own speed and their own steering, so the window buys free
//            distance instead of speed.
//   golden - the gold pads turn from hazards into boosters. The next pad ahead
//            slides into the player's lane, and touching it fires a 2.5s
//            burst at 3x on autopilot. Ends after 2 pads, or when the
//            server's window runs out, whichever comes first.
//   leap   - a jump in the direction the unicorn faces that lands back on the
//            rainbow further up the circuit. A straight line across a bend
//            skips the bend, so where it is fired decides what it is worth.
//   rails  - rails along both edges catch the unicorn and glance it back on
//            instead of letting it run into the grass, and each touch puts it
//            on 2x for 1.5s. Does not stop pads or rivals.
//
// Flags: `ghost` skips collisions with rivals, `padImmune` makes the pads
// harmless, `autopilot`/`glow`/`multiplier` as described for nitro.
// ---------------------------------------------------------------------------
const BOOST_EFFECTS = {
  nitro : {label: 'NEED 4 SPEED', multiplier: 2, autopilot: true, glow: true, ghost: true, padImmune: true},
  freeze: {label: 'TIME FREEZE', multiplier: 1, freeze: true, ghost: true, padImmune: true},
  golden: {label: 'GOLDEN TOUCH', multiplier: 1, golden: true},
  leap  : {label: 'RAINBOW LEAP', multiplier: 1, leap: true, ghost: true, padImmune: true},
  rails : {label: 'RAINBOW RAILS', multiplier: 1, rails: true},
};
const BOOST_DEFAULT_MS = 5000;

// What a Golden Touch pad fires: nitro's autopilot at 3x, for 2.5 seconds.
// Then the autopilot keeps driving while the extra speed bleeds off, and
// hands steering back once the unicorn is near its normal pace: handed back
// at the top of a 3x burst, a player can't make the next corner.
const GOLDEN_BURST = {label: 'GOLDEN TOUCH', multiplier: 3, autopilot: true, glow: true, ghost: true, padImmune: true};
const GOLDEN_SETTLE = {label: 'GOLDEN TOUCH', multiplier: 1, autopilot: true, ghost: true, padImmune: true};
const GOLDEN_PADS = 2;
const GOLDEN_BURST_TICKS = 150; // 2.5s of the fixed 60 Hz simulation.
const GOLDEN_SETTLE_MAX_TICKS = 120;

let boostActiveKey = null;
let boostEffect = null;
let boostEndsAt = 0;

let goldenPadsLeft = 0;
let goldenBurstTicks = 0;
let goldenSettleTicks = 0;
let goldenUsedPads = new Set();

// The effect actually driving the unicorn this tick. Usually the boost's own,
// but Golden Touch hands over to its burst while one is running.
const liveEffect = e => {
  if (boostEffect && boostEffect.rails && railsSurgeTicks > 0) return RAILS_SURGE;
  if (!boostEffect || !boostEffect.golden) return boostEffect;
  if (goldenBurstTicks > 0) return GOLDEN_BURST;
  if (goldenSettleTicks > 0) return GOLDEN_SETTLE;
  return boostEffect;
};

const isFrozen = e => !!(boostEffect && boostEffect.freeze);

const railsUp = e => !!(boostEffect && boostEffect.rails);

// A rail touch puts the unicorn straight onto 2x and HOLDS it there for the
// surge, rather than kicking and letting it bleed off at once: a kick that
// fades within half a second reads as the rail braking you. Each new touch
// restarts the surge. Hand steering at 2x is fine here (unlike nitro) because
// the rails won't let the unicorn reach the grass.
const RAILS_SURGE = {label: 'RAINBOW RAILS', multiplier: 2, rails: true};
const RAILS_SURGE_TICKS = 90; // 1.5s of the fixed 60 Hz simulation.
let railsTouching = false;
let railsSurgeTicks = 0;

// Nitro turns the unicorn into light: its mesh is drawn white for the window,
// pulsing a little so it reads as a glow rather than a flat cut-out. Only the
// player's own car is ever passed a non-zero value (see the car draw).
const glowAmount = e => {
  if (!liveEffect() || !liveEffect().glow) return 0;
  // 0.82 to 1.0: never below 0.82, or the unicorn's own colours start showing
  // through and it stops reading as light.
  return 0.91 + 0.09 * Math.sin(performance.now() / 70);
};

// Wall-clock milliseconds the race clock has spent frozen. Subtracted from
// every reading, so a frozen second costs the player nothing — that, not
// speed, is what the freeze boost sells.
let frozenMs = 0;
let frozenSince = 0;

const raceElapsedMs = e => {
  if (!raceStarted) return 0;
  const frozenNow = frozenSince ? performance.now() - frozenSince : 0;
  return performance.now() - raceStartedAt - frozenMs - frozenNow;
};

// Freeze drains the scene to black and white. Meshes are desaturated by the
// _uGray uniform in the fragment shader, but the sky and the fog it tints are
// colours sent from here, so those are desaturated in JS.
const graySky = [];

const skyForRender = e => {
  if (!isFrozen()) return currentSky;
  for (let i = 0; i < currentSky.length; i += 3) {
    const g = currentSky[i] * 0.299 + currentSky[i + 1] * 0.587 + currentSky[i + 2] * 0.114;
    graySky[i] = graySky[i + 1] = graySky[i + 2] = g;
  }
  return graySky;
};

// Autopilot. While a boost runs, the unicorn drives itself: it aims at a point
// up the circuit and holds the middle of the rainbow. Player steering is
// ignored for the window — at 2x, and especially 3x, hand steering mostly ends
// in the grass, where the game slows you to a crawl and the boost is worth
// less than nothing.
const AUTOPILOT_LOOKAHEAD_STEPS = 9;

const autopilotSteer = car => {
  const here = findClosestTrackPoint(car._x, car._z);
  const at = splinePoints[here._index];
  const next = splinePoints[(here._index + 1) % totalSplinePoints];

  // Aim a fixed time ahead rather than a fixed distance, so a 3x boost looks
  // further down the track than a 2x one and both hold the same line.
  const spacing = Math.hypot(next[0] - at[0], next[2] - at[2]) || 14;
  const ahead = Math.max(6, Math.min(40, Math.round(car._speed * AUTOPILOT_LOOKAHEAD_STEPS / spacing)));
  const target = splinePoints[(here._index + ahead) % totalSplinePoints];

  let diff = Math.atan2(target[0] - car._x, target[2] - car._z) - car._yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));

  // Not rate-limited by _turnSpeed: this is the autopilot, not the player.
  car._yaw += diff * 0.35;
  car._roll += (Math.max(-0.25, Math.min(0.25, diff * 2)) - car._roll) * 0.1;
};

// The guarantee behind "it never touches a wall". The steering above is
// already close, but a bump or a hairpin entered badly can still drift wide,
// so a boosted unicorn is eased back whenever it strays past the inner part of
// the track. Well inside the edge, so it is never seen to touch one.
const holdRacingLine = car => {
  const on = findClosestTrackPoint(car._x, car._z);
  const limit = halfTrack * 0.45;
  if (on._dist <= limit) return;

  const pull = (on._dist - limit) / on._dist;
  car._x += (on._point[0] - car._x) * pull;
  car._z += (on._point[2] - car._z) * pull;
};

// Golden Touch. The pad it is hunting is the nearest one ahead that this boost
// hasn't already used; updateSlipPads slides that one into the player's lane.
// Nothing is hunted during a burst, so a pad met at 3x is passed over rather
// than spent.
const goldenTargetPad = e => {
  if (!boostEffect || !boostEffect.golden || goldenBurstTicks > 0 || goldenSettleTicks > 0 || goldenPadsLeft <= 0) return null;
  const here = findClosestTrackPoint(playerCar._x, playerCar._z)._index;
  let best = null, bestAhead = Infinity;
  for (const pad of slipPadData._slipPads) {
    if (goldenUsedPads.has(pad)) continue;
    const ahead = (pad._idx - here + totalSplinePoints) % totalSplinePoints;
    if (ahead < bestAhead) {
      best = pad;
      bestAhead = ahead;
    }
  }
  return best;
};

const goldenPadTouched = pad => {
  // Mid-burst, settling, or a pad this boost already spent: harmless.
  if (goldenBurstTicks > 0 || goldenSettleTicks > 0 || goldenUsedPads.has(pad) || goldenPadsLeft <= 0) return;

  goldenUsedPads.add(pad);
  goldenPadsLeft--;
  goldenBurstTicks = GOLDEN_BURST_TICKS;
  playSound(FX_BOOSTER);

  for (let i = 0; i < 16; i++) {
    newParticle(
      pad.x + (Math.random() - 0.5) * 20,
      pad.y + 2 + Math.random() * 4,
      pad.z + (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 4,
      1 + Math.random() * 3,
      (Math.random() - 0.5) * 4,
      1.0,
      0.8 + Math.random() * 0.6,
      [1.0, 0.85, 0.2]
    );
  }
};

// Counted in simulation steps, so a burst is the same length of race for
// everybody whatever their frame rate. The boost ends once the last pad's
// burst has settled.
const tickGolden = e => {
  if (!boostEffect || !boostEffect.golden) return;

  if (goldenBurstTicks > 0) {
    if (--goldenBurstTicks === 0) goldenSettleTicks = GOLDEN_SETTLE_MAX_TICKS;
    return;
  }

  if (goldenSettleTicks > 0) {
    const settled = playerCar._speed <= playerCar._maxSpeed * 1.15;
    if (--goldenSettleTicks === 0 || settled) {
      goldenSettleTicks = 0;
      if (goldenPadsLeft <= 0) boostEndsAt = 0;
    }
  }
};

// Rainbow Leap. A straight jump of LEAP_DISTANCE along the unicorn's nose,
// landing on the rainbow wherever the track comes closest to the end of that
// line. The landing is looked for only a short way up the circuit, and never
// less than a little way on, so facing sideways still moves the unicorn
// forwards and the jump can never land on some far part of the circuit that
// happens to pass nearby.
const LEAP_DISTANCE = 900;
const LEAP_TICKS = 36; // 0.6s in the air.
const LEAP_HEIGHT = 70;
const LEAP_LANDING_GRACE_TICKS = 30; // A pad under the landing spot can't catch it.

let leap = null;

const planLeap = car => {
  const here = findClosestTrackPoint(car._x, car._z);
  const endX = car._x + Math.sin(car._yaw) * LEAP_DISTANCE;
  const endZ = car._z + Math.cos(car._yaw) * LEAP_DISTANCE;

  let best = null, travelled = 0;
  for (let k = 1; k < totalSplinePoints; k++) {
    const a = splinePoints[(here._index + k - 1) % totalSplinePoints];
    const b = splinePoints[(here._index + k) % totalSplinePoints];
    travelled += Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (travelled > LEAP_DISTANCE * 3) break;
    if (travelled < LEAP_DISTANCE * 0.6) continue;
    // No landing further away than the jump itself, or a bad aim could fly
    // further, and faster, than a good one.
    if (Math.hypot(b[0] - car._x, b[2] - car._z) > LEAP_DISTANCE * 1.05) continue;
    const d = Math.hypot(b[0] - endX, b[2] - endZ);
    if (!best || d < best.d) best = { k, d };
  }

  const landIdx = (here._index + best.k) % totalSplinePoints;
  const at = splinePoints[landIdx];
  const next = splinePoints[(landIdx + 1) % totalSplinePoints];
  const dx = next[0] - at[0], dz = next[2] - at[2];
  const lenXZ = Math.hypot(dx, dz) || 1;
  const rx = dz / lenXZ, rz = -dx / lenXZ;

  // Keep the side of the track the line was aimed at, but well inside the
  // edges, so the landing is never on the grass.
  const lane = Math.max(-halfTrack * 0.4, Math.min(halfTrack * 0.4, (endX - at[0]) * rx + (endZ - at[2]) * rz));

  // Where in the flight the arc passes over the start/finish line, if it
  // does: the line is credited then, not on landing, so a leap over the
  // finish never posts a later time than running over it would have.
  const toLine = totalSplinePoints - here._index;

  return {
    _tick: 0,
    _fromX: car._x, _fromY: car._y, _fromZ: car._z,
    _toX: at[0] + rx * lane, _toY: at[1], _toZ: at[2] + rz * lane,
    _toYaw: Math.atan2(dx, dz),
    _landIdx: landIdx,
    _lineAt: toLine <= best.k ? toLine / best.k : null,
  };
};

const flyLeap = car => {
  const t = ++leap._tick / LEAP_TICKS;

  car._x = leap._fromX + (leap._toX - leap._fromX) * t;
  car._z = leap._fromZ + (leap._toZ - leap._fromZ) * t;
  car._y = leap._fromY + (leap._toY - leap._fromY) * t + LEAP_HEIGHT * 4 * t * (1 - t);
  car._yaw = Math.atan2(leap._toX - leap._fromX, leap._toZ - leap._fromZ);
  car._roll *= 0.8;
  car._pitch += (-0.25 * (1 - 2 * t) - car._pitch) * 0.2;

  // A rainbow trail behind it.
  newParticle(
    car._x + (Math.random() - 0.5) * CAR_WIDTH,
    car._y + 3,
    car._z + (Math.random() - 0.5) * CAR_LENGTH,
    0, -0.5, 0,
    1.5,
    1.0,
    ROYGBIV[(leap._tick >> 1) % 7]
  );

  if (leap._lineAt != null && t >= leap._lineAt) {
    leap._lineAt = null;
    crossFinishLine(car);
  }

  if (leap._tick < LEAP_TICKS) return;

  // Landed: face up the circuit.
  car._yaw = leap._toYaw;
  car._speed = Math.max(car._speed, car._maxSpeed);
  car._setbackImmune = Math.max(car._setbackImmune, LEAP_LANDING_GRACE_TICKS);
  car._lastIdx = leap._landIdx;

  leap = null;
  boostEndsAt = 0;
  playSpatialFX(FX_CHECKPOINT, car);
};

// Rainbow Rails. A unicorn that reaches the edge is held there, and its nose
// is turned back along the circuit, so it glances off rather than running
// onto the grass, and the touch itself starts a 2x surge (RAILS_SURGE).
// Nothing here ever lowers the unicorn's speed.
const holdRails = car => {
  if (railsSurgeTicks > 0) railsSurgeTicks--;

  const on = findClosestTrackPoint(car._x, car._z);
  const limit = halfTrack - CAR_RADIUS;
  if (on._dist <= limit) {
    railsTouching = false;
    return;
  }

  // The moment of contact starts (or restarts) the surge; riding along the
  // rail keeps whatever is left of it.
  if (!railsTouching) {
    car._speed = Math.max(car._speed, car._maxSpeed * RAILS_SURGE.multiplier);
    railsSurgeTicks = RAILS_SURGE_TICKS;
    playSpatialFX(FX_BOOSTER, car);
  }
  railsTouching = true;

  const pull = (on._dist - limit) / on._dist;
  car._x += (on._point[0] - car._x) * pull;
  car._z += (on._point[2] - car._z) * pull;

  const at = splinePoints[on._index];
  const next = splinePoints[(on._index + 1) % totalSplinePoints];
  let diff = Math.atan2(next[0] - at[0], next[2] - at[2]) - car._yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  // Only a unicorn still heading up the circuit is glanced; one turned right
  // round is left to sort itself out.
  if (Math.abs(diff) < Math.PI / 2) car._yaw += diff * 0.5;

  newParticle(
    car._x, car._y + 4, car._z,
    (Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3,
    1.2,
    0.8,
    ROYGBIV[(Math.random() * 7) | 0]
  );
};

const tellParent = (type, payload) => {
  if (!window.parent || window.parent === window) return;
  try {
    window.parent.postMessage(Object.assign({ type, game: GAME_SLUG }, payload || {}), '*');
  } catch (e) {}
};

const startBoost = (key, ms) => {
  const effect = BOOST_EFFECTS[key];
  if (!effect || !raceStarted || runPosted) return;

  const duration = Number(ms) > 0 ? Number(ms) : BOOST_DEFAULT_MS;
  boostActiveKey = key;
  boostEffect = effect;
  boostEndsAt = performance.now() + duration;

  // The clock stops here and resumes in tickBoost.
  if (effect.freeze) frozenSince = performance.now();

  if (effect.golden) {
    goldenPadsLeft = GOLDEN_PADS;
    goldenBurstTicks = 0;
    goldenSettleTicks = 0;
    goldenUsedPads = new Set();
  }

  if (effect.leap) {
    playerCar._setback = 0;
    leap = planLeap(playerCar);
  }

  if (effect.rails) {
    railsTouching = false;
    railsSurgeTicks = 0;
  }

  playSound(FX_BOOSTER);
  tellParent('feud_boost_started', { boost_key: key, duration_ms: duration });
};

// Called once per simulation step; ends a boost when its window closes.
const tickBoost = e => {
  tickGolden();
  if (!boostActiveKey || performance.now() < boostEndsAt) return;

  // Never cut a leap off mid-air: it ends itself on landing.
  if (leap) return;

  const endedKey = boostActiveKey;

  if (frozenSince) {
    frozenMs += performance.now() - frozenSince;
    frozenSince = 0;
  }

  boostActiveKey = null;
  boostEffect = null;
  goldenPadsLeft = 0;
  goldenBurstTicks = 0;
  goldenSettleTicks = 0;
  railsSurgeTicks = 0;

  // A boost makes the pads harmless while it runs. If it happens to run out
  // while the player is sitting on one, they get a moment's grace to clear it:
  // being knocked back because a timer expired under them is not something the
  // player did wrong.
  if (!playerCar._setback && slipPadData._slipPads.some(
    pad => Math.hypot(playerCar._x - pad.x, playerCar._z - pad.z) < pad._padRadius + CAR_RADIUS
  )) {
    playerCar._setbackImmune = Math.max(playerCar._setbackImmune, SETBACK_IMMUNE_TICKS);
  }

  tellParent('feud_boost_ended', { boost_key: endedKey });
};

addEventListener('message', e => {
  const data = e && e.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'feud_boost_activate') startBoost(data.boost_key || data.boostKey, data.duration_ms || data.durationMs);
});

// The frame holds keyboard focus for the whole run, so shortcuts are relayed
// to the parent rather than acted on here: only the parent can spend a boost.
// Space, N (Need 4 Speed), F (Time Freeze), G (Golden Touch), L (Rainbow
// Leap), R (Rainbow Rails). The parent ignores a key for a boost the player
// hasn't picked.
const BOOST_RELAY_KEYS = [' ', 'n', 'f', 'g', 'l', 'r'];

addEventListener('keydown', e => {
  const pressed = keyName(e);
  if (!BOOST_RELAY_KEYS.includes(pressed)) return;
  tellParent('feud_boost_requested', { key: pressed });
});

// Draw HUD.
const renderHUD = e => {

  // Rank on a copy: sorting allCars itself would make the simulation's
  // collision order depend on how often frames are drawn.
  const order = [...allCars].sort((a, b) =>
    ((a._finished ? a._place : 99) - (b._finished ? b._place : 99)) ||
    ((b._progress || 0) - (a._progress || 0))
  );
  order.forEach((car, i) => car._racePosition = i + 1);

  const lap = Math.min(Math.max(playerCar._lap, 1), numberOfLaps);
  const elapsed = runPosted ? raceTimeMs : raceElapsedMs();

  // The HUD is laid out for 1920x1080, scaled to fit the screen's short side
  // and pinned to the edges of whatever shape the page is.
  const scale = Math.min(u.width / 1920, u.height / 1080);
  const W = u.width / scale, H = u.height / scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Top-left: lap. Top-right: position. The host's buttons sit top-center.
  drawText('!LAP', 190, 50, 50);
  drawText(`@${lap}/${numberOfLaps}`, 190, 170, 130);

  drawText('!POSITION', W - 220, 50, 50);
  drawText(`#${playerCar._racePosition}/${allCars.length}`, W - 220, 170, 130);

  // Bottom-left: race time, the only thing Feud scores. It turns blue and
  // stops moving while a freeze boost holds it.
  drawText('!TIME', 150, H - 200, 50);
  drawText(`${isFrozen() ? '%' : '$'}${formatRaceTime(elapsed)}`, 60, H - 120, 70, 'left');

  // Active boost, above the clock: which one, and how long is left. Golden
  // Touch counts pads rather than seconds, and a leap is over too fast to
  // count at all.
  if (boostActiveKey) {
    const secondsLeft = Math.max(0, (boostEndsAt - performance.now()) / 1e3);
    const label = (boostEffect && boostEffect.label) || 'BOOST';
    let detail = `${secondsLeft.toFixed(1)}s`;
    if (boostEffect && boostEffect.golden) {
      detail = goldenBurstTicks > 0
        ? `3X ${(goldenBurstTicks / 60).toFixed(1)}s`
        : goldenPadsLeft > 0
          ? `${goldenPadsLeft} PAD${goldenPadsLeft === 1 ? '' : 'S'}`
          : '';
    } else if (boostEffect && boostEffect.leap) {
      detail = '';
    }
    drawText(`^${label}${detail ? ' ' + detail : ''}`, 60, H - 270, 45, 'left');
  }

  if (countingDown) {
    drawText(`${'!@#$%^&'[countDownTextColor]}${countdownText}`, W / 2, H / 2 - 140, countdownTextSize);
  }

  if (runPosted) {
    ctx.fillStyle = '#0008';
    ctx.fillRect(0, H / 2 - 170, W, 350);
    drawText('&F^I%N$I#S@H!E&D', W / 2, H / 2 - 90, 110);
    drawText(`$${formatRaceTime(raceTimeMs)}`, W / 2, H / 2 + 40, 120);
    drawText(`%${ordinal(finishPlace)} PLACE`, W / 2, H / 2 + 135, 50);
  }

  drawText(`%${raceTrack._trackName}`, W - 295, H - 50, 40);

  // Bottom-right: minimap.
  drawUIMinimap(W - 450, H - 540, 400, 400);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
};
//#endregion
