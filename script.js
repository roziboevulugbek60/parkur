
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/* =========================================
   3D PARKOUR - FIXED GAME ENGINE
========================================= */

const $ = id => document.getElementById(id);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071426);
scene.fog = new THREE.Fog(0x071426, 45, 180);

const camera = new THREE.PerspectiveCamera(
  70, innerWidth / innerHeight, 0.1, 300
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

$('game').appendChild(renderer.domElement);

/* LIGHTING */

scene.add(new THREE.HemisphereLight(0xaadfff, 0x172238, 2.2));

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(-20, 35, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
scene.add(sun);

/* MATERIALS */

function material(color, metalness = 0.2, roughness = 0.5) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness
  });
}

const M = {
  platform: material(0x172d48, 0.65, 0.3),
  neon: material(0x06b6d4, 0.5, 0.25),
  player: material(0x0891b2, 0.4, 0.3),
  dark: material(0x142238),
  gold: material(0xffd700, 0.8, 0.2),
  green: material(0x22ff88, 0.4, 0.3),
  skin: material(0xffc99c),
  red: new THREE.MeshBasicMaterial({ color: 0xff3900 })
};

/* WORLD DATA */

const platforms = [];
const movingPlatforms = [];
const coins = [];
const lavaAreas = [];
const checkpoints = [];
const anchors = [];

function createBox(w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  return mesh;
}

/* PLATFORM */

function addPlatform(x, top, z, w, d, options = {}) {
  const mesh = createBox(
    w, 0.5, d,
    M.platform,
    x, top - 0.25, z
  );

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: 0x06b6d4 })
  );

  edges.position.copy(mesh.position);
  scene.add(edges);

  const p = {
    mesh,
    edges,
    x,
    y: top,
    z,
    w,
    d,
    moving: !!options.moving,
    axis: options.axis || 'x',
    distance: options.distance || 0,
    speed: options.speed || 1,
    phase: Math.random() * 6,
    startX: x,
    startZ: z
  };

  platforms.push(p);

  if (p.moving) movingPlatforms.push(p);

  return p;
}

/* LAVA */

function addLava(x, z, w, d) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    M.red
  );

  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, -1.3, z);
  scene.add(mesh);

  const light = new THREE.PointLight(0xff4400, 2, 15);
  light.position.set(x, -0.2, z);
  scene.add(light);

  lavaAreas.push({ x, z, w, d });
}

/* COINS */

function addCoin(x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.12, 12, 24),
    M.gold
  );

  mesh.position.set(x, y, z);
  scene.add(mesh);

  const light = new THREE.PointLight(0xffcc00, 0.6, 4);
  mesh.add(light);

  coins.push({
    mesh,
    collected: false,
    baseY: y
  });
}

/* CHECKPOINT */

function addCheckpoint(x, y, z) {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 3, 12),
    M.green
  );

  pole.position.y = 1.5;
  group.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.65, 0.08),
    M.green
  );

  flag.position.set(0.55, 2.5, 0);
  group.add(flag);

  group.position.set(x, y, z);
  scene.add(group);

  checkpoints.push({
    group,
    x, y, z,
    activated: false
  });
}

/* ROPE ANCHOR */

function addAnchor(x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xff9900,
      emissiveIntensity: 1
    })
  );

  mesh.position.set(x, y, z);
  scene.add(mesh);
  anchors.push(mesh);
}

/* BUILD LEVEL */

function buildWorld() {

  // START
  addPlatform(0, 0, 8, 12, 12);

  // LEVEL 1
  addPlatform(0, 0, -2, 7, 5);
  addPlatform(-3, 0.7, -9, 4, 4);
  addPlatform(2, 1.5, -16, 4, 4);
  addPlatform(0, 2, -23, 5, 4);

  addLava(0, -12, 20, 12);

  // MOVING PLATFORMS
  addPlatform(-4, 2, -30, 3.5, 3.5, {
    moving: true,
    axis: 'x',
    distance: 3,
    speed: 1
  });

  addPlatform(2, 2.5, -37, 4, 4, {
    moving: true,
    axis: 'z',
    distance: 2.5,
    speed: 1.2
  });

  addPlatform(0, 3, -44, 6, 5);
  addPlatform(0, 3, -51, 8, 7);

  addLava(0, -37, 20, 10);

  // CHECKPOINT
  addCheckpoint(0, 3, -51);

  // LEVEL 2
  addPlatform(-4, 4, -60, 4, 4);
  addPlatform(3, 5, -67, 4, 4);
  addPlatform(0, 5.5, -74, 4, 4);

  addLava(0, -67, 20, 12);

  // WALL RUN SECTION
  addPlatform(0, 5.5, -81, 8, 5);

  createBox(0.5, 5, 12, M.neon, -4.3, 8, -88);
  createBox(0.5, 5, 12, M.neon, 4.3, 8, -88);

  addPlatform(0, 5.5, -90, 6, 4);
  addPlatform(0, 6, -97, 4, 4);
  addPlatform(0, 6, -104, 7, 5);

  // ROPE SECTION
  addAnchor(-3, 12, -110);
  addPlatform(0, 6, -112, 5, 4);

  addAnchor(3, 13, -119);
  addPlatform(0, 7, -121, 5, 4);

  addPlatform(0, 7, -128, 8, 6);

  // LEVEL 3
  addLava(0, -140, 25, 20);

  addPlatform(-3, 7, -137, 3.5, 3.5, {
    moving: true,
    axis: 'x',
    distance: 3,
    speed: 1.5
  });

  addPlatform(3, 8, -145, 3.5, 3.5);

  addPlatform(0, 8.5, -153, 4, 4, {
    moving: true,
    axis: 'z',
    distance: 2,
    speed: 1.3
  });

  addPlatform(0, 9, -161, 12, 10);

  // FINISH
  createBox(5, 0.15, 0.3, M.green, 0, 9.2, -164);

  const finishLight = new THREE.PointLight(0x22ff88, 3, 18);
  finishLight.position.set(0, 12, -164);
  scene.add(finishLight);

  // COINS
  const positions = [
    [0, 1.5, 0],
    [-3, 2, -9],
    [2, 3, -16],
    [0, 3.5, -23],
    [-4, 3.5, -30],
    [2, 4, -37],
    [0, 4.5, -44],
    [0, 4.5, -51],
    [-4, 5.5, -60],
    [3, 6.5, -67],
    [0, 7, -74],
    [0, 7.5, -90],
    [0, 8, -97],
    [-3, 10, -110],
    [3, 11, -119],
    [0, 10, -128],
    [-3, 9, -137],
    [3, 10, -145],
    [0, 11, -153],
    [0, 11, -161]
  ];

  positions.forEach(p => addCoin(...p));

  // DECORATIONS
  for (let i = 0; i < 35; i++) {
    const side = i % 2 ? -1 : 1;
    const z = 10 - i * 5;

    createBox(
      0.6, 3 + Math.random() * 3, 0.6,
      M.neon,
      side * 10, 0, z
    );
  }
}

buildWorld();

/* =========================================
   PLAYER
========================================= */

const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.42, 0.85, 5, 10),
  M.player
);

body.position.y = 0.95;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.32, 20, 20),
  M.skin
);

head.position.y = 1.85;
player.add(head);

const visor = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.16, 0.12),
  M.dark
);

visor.position.set(0, 1.87, -0.28);
player.add(visor);

function makeLimb(mat, x, y, length) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.13, length, 4, 8),
    mat
  );

  mesh.position.set(x, y, 0);
  player.add(mesh);
  return mesh;
}

const leftArm = makeLimb(M.neon, -0.53, 1, 0.5);
const rightArm = makeLimb(M.neon, 0.53, 1, 0.5);
const leftLeg = makeLimb(M.dark, -0.22, 0.28, 0.5);
const rightLeg = makeLimb(M.dark, 0.22, 0.28, 0.5);

// MUHIM: player.position.y = OYOQ NUQTASI
// Platforma yuzasi y = 0.
// Qahramon oyoqlari platformaning ustida turadi.

player.position.set(0, 0, 8);
scene.add(player);

/* =========================================
   GAME STATE
========================================= */

const state = {
  running: false,
  paused: false,
  won: false,

  score: 0,
  coins: 0,
  time: 0,

  record: Number(localStorage.getItem('parkourRecord') || 0),

  velocity: new THREE.Vector3(),

  grounded: true,
  rope: false,
  ropeAnchor: null,
  ropeLength: 0,

  wallRunning: false,

  checkpoint: new THREE.Vector3(0, 0, 8),
  checkpointIndex: -1
};

const keys = {};

let elapsed = 0;
let jumpPressed = false;
let ropePressed = false;
let cameraAngle = 0;

const clock = new THREE.Clock();
const UP = new THREE.Vector3(0, 1, 0);

/* =========================================
   INPUT
========================================= */

addEventListener('keydown', e => {
  const key = e.key.toLowerCase();

  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    e.preventDefault();
  }

  if (!keys[key]) {
    if (key === ' ' || key === 'w') jumpPressed = true;
    if (key === 'e') ropePressed = true;
  }

  keys[key] = true;

  if (key === 'escape') togglePause();
});

addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

/* MOBILE CONTROLS */

document.querySelectorAll('[data-key]').forEach(button => {
  const key = button.dataset.key;

  function down(e) {
    e.preventDefault();

    if (!keys[key]) {
      if (key === 'space') jumpPressed = true;
      if (key === 'e') ropePressed = true;
    }

    keys[key] = true;
  }

  function up(e) {
    e.preventDefault();
    keys[key] = false;
  }

  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('pointerleave', up);
});

/* =========================================
   SOUND
========================================= */

let audio = null;

function playSound(freq = 440, duration = 0.15, type = 'sine') {
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audio.state === 'suspended') audio.resume();

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = type;
    oscillator.frequency.value = freq;

    gain.gain.setValueAtTime(0.07, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001, audio.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (e) {}
}

/* =========================================
   MOVING PLATFORMS
========================================= */

function updateMovingPlatforms(dt) {
  movingPlatforms.forEach(p => {
    const oldX = p.mesh.position.x;
    const oldZ = p.mesh.position.z;

    const offset = Math.sin(elapsed * p.speed + p.phase) * p.distance;

    const newX = p.axis === 'x' ? p.startX + offset : p.startX;
    const newZ = p.axis === 'z' ? p.startZ + offset : p.startZ;

    // Player platform ustida turgan bo'lsa, birga harakatlanadi.
    if (
      state.grounded &&
      Math.abs(player.position.y - p.y) < 0.12 &&
      Math.abs(player.position.x - oldX) < p.w / 2 &&
      Math.abs(player.position.z - oldZ) < p.d / 2
    ) {
      player.position.x += newX - oldX;
      player.position.z += newZ - oldZ;
    }

    p.mesh.position.x = newX;
    p.mesh.position.z = newZ;

    p.edges.position.copy(p.mesh.position);

    p.x = newX;
    p.z = newZ;
  });
}

/* =========================================
   MOVEMENT
========================================= */

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const move = new THREE.Vector3();

function updatePlayer(dt) {

  const oldY = player.position.y;

  forward.set(0, 0, -1);
  forward.applyAxisAngle(UP, cameraAngle);

  right.set(1, 0, 0);
  right.applyAxisAngle(UP, cameraAngle);

  move.set(0, 0, 0);

  if (keys.w || keys.arrowup) move.add(forward);
  if (keys.s || keys.arrowdown) move.sub(forward);
  if (keys.d || keys.arrowright) move.add(right);
  if (keys.a || keys.arrowleft) move.sub(right);

  const moving = move.lengthSq() > 0;

  if (moving) move.normalize();

  const speed = keys.shift ? 13 : 8;

  state.velocity.x = THREE.MathUtils.damp(
    state.velocity.x,
    move.x * speed,
    state.grounded ? 14 : 3,
    dt
  );

  state.velocity.z = THREE.MathUtils.damp(
    state.velocity.z,
    move.z * speed,
    state.grounded ? 14 : 3,
    dt
  );

  // JUMP
  if (jumpPressed && state.grounded) {
    state.velocity.y = 10.5;
    state.grounded = false;
    playSound(380, 0.15);
  }

  jumpPressed = false;

  // GRAVITY
  if (!state.rope) {
    state.velocity.y -= 25 * dt;
  }

  // ROPE ATTACH / RELEASE
  if (ropePressed) {
    ropePressed = false;

    if (state.rope) {
      state.rope = false;
      state.ropeAnchor = null;
      playSound(260);
    } else {
      let nearest = null;
      let nearestDistance = 7;

      anchors.forEach(anchor => {
        const distance = player.position.distanceTo(anchor.position);

        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = anchor;
        }
      });

      if (nearest) {
        state.rope = true;
        state.ropeAnchor = nearest;
        state.ropeLength = Math.max(
          2.5,
          nearest.position.distanceTo(player.position)
        );

        playSound(650);
      }
    }
  }

  // ROPE PHYSICS
  if (state.rope && state.ropeAnchor) {
    const anchor = state.ropeAnchor.position;

    if (moving) {
      state.velocity.x += move.x * 10 * dt;
      state.velocity.z += move.z * 10 * dt;
    }

    state.velocity.y -= 9.8 * dt;

    const proposed = player.position.clone().addScaledVector(
      state.velocity, dt
    );

    const difference = proposed.sub(anchor);
    const distance = difference.length();

    if (distance > state.ropeLength) {
      difference.normalize();

      player.position.copy(
        anchor.clone().addScaledVector(
          difference, state.ropeLength
        )
      );

      const radial = player.position.clone().sub(anchor).normalize();

      const velocity = state.velocity.clone();
      velocity.addScaledVector(radial, -velocity.dot(radial));

      state.velocity.copy(velocity);
    }
  }

  // WALL RUN
  state.wallRunning = false;

  if (!state.grounded && keys.shift && moving) {
    for (const p of platforms) {
      const dx = player.position.x - p.x;
      const dz = player.position.z - p.z;

      const nearWall =
        Math.abs(dz) < p.d / 2 + 0.6 &&
        Math.abs(dx) > p.w / 2 &&
        Math.abs(dx) < p.w / 2 + 1;

      if (nearWall && state.velocity.y < 2 && state.velocity.y > -6) {
        state.wallRunning = true;
        state.velocity.y = Math.max(state.velocity.y, -1.5);
        break;
      }
    }
  }

  if (state.wallRunning) {
    state.velocity.y = Math.max(state.velocity.y, -1.5);
  }

  // APPLY MOVEMENT
  player.position.x += state.velocity.x * dt;
  player.position.z += state.velocity.z * dt;
  player.position.y += state.velocity.y * dt;

  // PLATFORM COLLISION
  state.grounded = false;

  for (const p of platforms) {
    const insideX =
      Math.abs(player.position.x - p.x) <= p.w / 2 - 0.15;

    const insideZ =
      Math.abs(player.position.z - p.z) <= p.d / 2 - 0.15;

    const crossedTop =
      oldY >= p.y - 0.04 &&
      player.position.y <= p.y + 0.03;

    if (
      insideX &&
      insideZ &&
      crossedTop &&
      state.velocity.y <= 0
    ) {
      player.position.y = p.y;
      state.velocity.y = 0;
      state.grounded = true;
      state.rope = false;
      state.ropeAnchor = null;
      break;
    }
  }

  // LAVA COLLISION
  for (const l of lavaAreas) {
    const inside =
      Math.abs(player.position.x - l.x) < l.w / 2 &&
      Math.abs(player.position.z - l.z) < l.d / 2;

    if (inside && player.position.y < -0.4) {
      respawn();
      return;
    }
  }

  // FALLING
  if (player.position.y < -5) {
    respawn();
    return;
  }

  // COINS
  coins.forEach(c => {
    if (c.collected) return;

    if (player.position.distanceTo(c.mesh.position) < 1.25) {
      c.collected = true;
      c.mesh.visible = false;

      state.coins++;
      state.score += 100;

      playSound(850, 0.12);
      updateHUD();
    }
  });

  // CHECKPOINTS
  checkpoints.forEach((c, index) => {
    if (c.activated) return;

    const target = new THREE.Vector3(c.x, c.y, c.z);

    if (player.position.distanceTo(target) < 3) {
      c.activated = true;

      state.checkpoint.set(c.x, c.y, c.z);
      state.checkpointIndex = index;
      state.score += 250;

      c.group.children[1].material = M.green;

      showMessage('CHECKPOINT SAQLANDI!');
      playSound(700, 0.3);
      updateHUD();
    }
  });

  // PLAYER ANIMATION
  const swing = moving && state.grounded
    ? Math.sin(elapsed * 13) * 0.7
    : 0;

  leftArm.rotation.x = swing;
  rightArm.rotation.x = -swing;

  leftLeg.rotation.x = -swing;
  rightLeg.rotation.x = swing;

  if (moving) {
    const rotation = Math.atan2(move.x, -move.z);

    player.rotation.y = THREE.MathUtils.lerp(
      player.rotation.y,
      rotation,
      0.15
    );
  }

  player.rotation.z = THREE.MathUtils.damp(
    player.rotation.z,
    state.wallRunning ? 0.25 : 0,
    5,
    dt
  );

  body.rotation.x = state.rope ? 0.25 : 0;

  // FINISH
  if (
    player.position.z < -162 &&
    player.position.y > 8 &&
    Math.abs(player.position.x) < 6
  ) {
    winGame();
  }
}

/* =========================================
   ROPE VISUAL
========================================= */

const ropeLine = new THREE.Line(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: 0xffd700 })
);

scene.add(ropeLine);

function updateRope() {
  if (!state.rope || !state.ropeAnchor) {
    ropeLine.visible = false;
    return;
  }

  ropeLine.visible = true;

  ropeLine.geometry.setFromPoints([
    state.ropeAnchor.position,
    player.position.clone().add(new THREE.Vector3(0, 1.4, 0))
  ]);
}

/* =========================================
   CAMERA
========================================= */

const cameraTarget = new THREE.Vector3();
const desiredCamera = new THREE.Vector3();

function updateCamera(dt) {
  cameraTarget.set(
    player.position.x,
    player.position.y + 1,
    player.position.z
  );

  const offset = new THREE.Vector3(0, 4, 9);
  offset.applyAxisAngle(UP, cameraAngle);

  desiredCamera.copy(cameraTarget).add(offset);

  camera.position.lerp(
    desiredCamera,
    1 - Math.exp(-5 * dt)
  );

  camera.lookAt(cameraTarget);
}

/* =========================================
   HUD
========================================= */

function formatTime(time) {
  const m = Math.floor(time / 60);
  const s = Math.floor(time % 60);

  return (
    String(m).padStart(2, '0') + ':' +
    String(s).padStart(2, '0')
  );
}

function updateHUD() {
  $('score').textContent = state.score;
  $('coins').textContent = state.coins;
  $('timer').textContent = formatTime(state.time);

  const progress = THREE.MathUtils.clamp(
    (8 - player.position.z) / 172 * 100,
    0, 100
  );

  $('progressBar').style.width = progress + '%';
  $('progressText').textContent = Math.floor(progress) + '%';

  $('level').textContent =
    player.position.z > -55 ? '01' :
    player.position.z > -105 ? '02' : '03';
}

let messageTimer;

function showMessage(text) {
  $('message').textContent = text;

  clearTimeout(messageTimer);

  messageTimer = setTimeout(() => {
    $('message').textContent = '';
  }, 1800);
}

/* =========================================
   RESPAWN
========================================= */

function respawn() {
  player.position.copy(state.checkpoint);

  state.velocity.set(0, 0, 0);
  state.grounded = false;
  state.rope = false;
  state.ropeAnchor = null;
  state.wallRunning = false;

  player.rotation.set(0, 0, 0);

  playSound(150, 0.25, 'sawtooth');
  showMessage('CHECKPOINTDAN QAYTA BOSHLANDINGIZ!');
}

/* =========================================
   GAME RESET
========================================= */

function resetGame() {
  state.score = 0;
  state.coins = 0;
  state.time = 0;

  state.velocity.set(0, 0, 0);
  state.grounded = true;

  state.rope = false;
  state.ropeAnchor = null;

  state.wallRunning = false;
  state.won = false;
  state.paused = false;

  state.checkpoint.set(0, 0, 8);
  state.checkpointIndex = -1;

  player.position.set(0, 0, 8);
  player.rotation.set(0, 0, 0);

  coins.forEach(c => {
    c.collected = false;
    c.mesh.visible = true;
    c.mesh.position.y = c.baseY;
  });

  checkpoints.forEach(c => {
    c.activated = false;
    c.group.children[1].material = M.green;
  });

  movingPlatforms.forEach(p => {
    p.mesh.position.set(p.startX, p.y - 0.25, p.startZ);
    p.edges.position.copy(p.mesh.position);

    p.x = p.startX;
    p.z = p.startZ;
  });

  elapsed = 0;
  cameraAngle = 0;

  updateHUD();
}

/* =========================================
   GAME CONTROLS
========================================= */

function startGame() {
  resetGame();

  state.running = true;

  $('menu').classList.add('hidden');
  $('pauseScreen').classList.add('hidden');
  $('gameOver').classList.add('hidden');
  $('winScreen').classList.add('hidden');

  $('hud').classList.remove('hidden');

  if (matchMedia('(pointer: coarse)').matches) {
    $('mobileControls').classList.remove('hidden');
  }

  clock.getDelta();
  playSound(500, 0.2);
}

function togglePause() {
  if (!state.running || state.won) return;

  state.paused = !state.paused;

  $('pauseScreen').classList.toggle(
    'hidden',
    !state.paused
  );
}

function winGame() {
  if (state.won) return;

  state.won = true;
  state.running = false;

  state.score += Math.max(
    0,
    Math.floor(1000 - state.time * 3)
  );

  if (state.score > state.record) {
    state.record = state.score;

    localStorage.setItem(
      'parkourRecord',
      state.record
    );
  }

  $('finalScore').textContent = state.score;
  $('finalCoins').textContent = state.coins;
  $('finalTime').textContent = formatTime(state.time);
  $('finalRecord').textContent = state.record;

  $('hud').classList.add('hidden');
  $('mobileControls').classList.add('hidden');
  $('winScreen').classList.remove('hidden');

  playSound(900, 0.5);
}

/* =========================================
   BUTTONS
========================================= */

$('startBtn').onclick = startGame;
$('resumeBtn').onclick = togglePause;
$('pauseBtn').onclick = togglePause;

$('restartBtn').onclick = startGame;
$('retryBtn').onclick = startGame;
$('playAgainBtn').onclick = startGame;

$('homeBtn').onclick = () => {
  state.running = false;
  state.paused = false;

  $('pauseScreen').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('mobileControls').classList.add('hidden');
  $('menu').classList.remove('hidden');
};

$('gameHomeBtn').onclick = () => {
  state.running = false;

  $('gameOver').classList.add('hidden');
  $('menu').classList.remove('hidden');
};

$('winHomeBtn').onclick = () => {
  state.running = false;

  $('winScreen').classList.add('hidden');
  $('menu').classList.remove('hidden');
};

/* =========================================
   GAME LOOP
========================================= */

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);

  if (state.running && !state.paused) {
    elapsed += dt;
    state.time += dt;

    // Moving platforms
    updateMovingPlatforms(dt);

    // Player
    updatePlayer(dt);

    // Rope
    updateRope();

    // Camera
    updateCamera(dt);

    // Coins animation
    coins.forEach(c => {
      if (!c.collected) {
        c.mesh.rotation.y += dt * 2.5;
        c.mesh.position.y =
          c.baseY + Math.sin(elapsed * 2 + c.baseY) * 0.12;
      }
    });

    updateHUD();
  } else {
    updateCamera(dt);
  }

  renderer.render(scene, camera);
}

animate();

/* =========================================
   RESIZE
========================================= */

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
});

/* LOADING */

$('loading').style.display = 'none';
