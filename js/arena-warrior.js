// assets/js/arena-warrior.js
// DINØX Game Hub: cinematic "warrior rises" intro for the registration page.
// Reuses createArenaBackground() (arena-bg.js) for renderer, floor, fog, particles and loop.
// Sequence: kneeling (head bowed, sword planted) -> slow rise -> sword lifted -> power stance.
import * as THREE from 'three';

const PI = Math.PI;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/* ------------------------------------------------------------------ */
/* Pose + timeline data (all angles in radians, rig-local space)      */
/* ------------------------------------------------------------------ */
// h = hip, k = knee, a = ankle (L = front leg, R = rear leg), lean/head/tw = torso bend, head tilt, twist
const KNEEL = { lean: 0.45, head: 0.55, tw: 0.12, hL: -1.58, kL: 1.58, aL: 0,    hR: -0.12, kR: 1.7,  aR: 1.55 };
const STAND = { lean: 0.12, head: 0.2,  tw: 0,    hL: -0.45, kL: 0.55, aL: -0.1, hR: 0.25,  kR: 0.15, aR: -0.4 };
const HERO  = { lean: -0.08, head: -0.25, tw: -0.12, hL: -0.5, kL: 0.6, aL: -0.1, hR: 0.3,  kR: 0.2,  aR: -0.5 };

const BODY_KEYS = [
  [0.0, KNEEL],
  [2.2, KNEEL],   // hold: head bowed
  [5.6, STAND],   // slow rise
  [6.4, STAND],
  [9.6, HERO],    // chest opens, head lifts
];

// Sword keys: time, position (rig space), euler rotation. Blade points +Y in local space.
const SWORD_KEYS = [
  [0.0, [-0.02, 1.02, 0.42], [0, 0, PI]],          // planted, blade down
  [2.2, [-0.02, 1.02, 0.42], [0, 0, PI]],
  [5.6, [-0.02, 1.22, 0.40], [0, 0, PI]],          // rises with the body, tip still on the floor
  [6.4, [-0.02, 1.22, 0.40], [0, 0, PI]],
  [7.9, [-0.10, 1.38, 0.42], [0, 0, PI / 2]],      // swinging up
  [9.8, [0.0, 1.5, 0.42],   [0.15, 0, -0.18]],     // raised, blade to the sky
].map(([t, p, r]) => ({
  t,
  p: new THREE.Vector3(...p),
  q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
}));

const LIFT_START = 6.4;
const LIFT_END = 9.8;
const END_TIME = 10.5;
const ANCHOR = new THREE.Vector3(0.1, 0, 0.36);   // the front foot stays planted here

function sampleBody(t) {
  const first = BODY_KEYS[0], last = BODY_KEYS[BODY_KEYS.length - 1];
  if (t <= first[0]) return { ...first[1] };
  if (t >= last[0]) return { ...last[1] };
  let i = 0;
  while (t > BODY_KEYS[i + 1][0]) i++;
  const [t0, a] = BODY_KEYS[i];
  const [t1, b] = BODY_KEYS[i + 1];
  const k = smooth((t - t0) / (t1 - t0));
  const out = {};
  for (const n in a) out[n] = a[n] + (b[n] - a[n]) * k;
  return out;
}

function sampleSword(t, outP, outQ) {
  const first = SWORD_KEYS[0], last = SWORD_KEYS[SWORD_KEYS.length - 1];
  if (t <= first.t) { outP.copy(first.p); outQ.copy(first.q); return; }
  if (t >= last.t) { outP.copy(last.p); outQ.copy(last.q); return; }
  let i = 0;
  while (t > SWORD_KEYS[i + 1].t) i++;
  const a = SWORD_KEYS[i], b = SWORD_KEYS[i + 1];
  const k = smooth((t - a.t) / (b.t - a.t));
  outP.lerpVectors(a.p, b.p, k);
  outQ.slerpQuaternions(a.q, b.q, k);
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Public API                                                         */
/* ------------------------------------------------------------------ */
export function addWarrior(arena) {
  const { scene, camera, renderer, isMobile, reduceMotion } = arena;
  const seg = isMobile ? 8 : 14;

  // ---------- renderer: soft shadows ----------
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.traverse((o) => {
    if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry') {
      o.receiveShadow = true;
      o.material.needsUpdate = true;
    }
  });

  // ---------- materials ----------
  const armor = new THREE.MeshStandardMaterial({ color: 0x151b3a, roughness: 0.4, metalness: 0.65 });
  const plate = new THREE.MeshStandardMaterial({ color: 0x232c5a, roughness: 0.32, metalness: 0.75 });
  const cyanTrim = new THREE.MeshStandardMaterial({ color: 0x0a2530, emissive: 0x22d3ee, emissiveIntensity: 0.85, roughness: 0.4 });
  const violetTrim = new THREE.MeshStandardMaterial({ color: 0x1a1240, emissive: 0x7c5cff, emissiveIntensity: 0.7, roughness: 0.4 });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x2a1a6a, emissive: 0x160b3a, emissiveIntensity: 0.6,
    roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xcfd8ff, roughness: 0.22, metalness: 0.9, emissive: 0x22d3ee, emissiveIntensity: 0.1,
  });
  const fullerMat = new THREE.MeshStandardMaterial({
    color: 0x0a2530, emissive: 0x22d3ee, emissiveIntensity: 0.4, roughness: 0.4,
  });

  const limb = (r, L, mat) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(L - 2 * r, 0.01), 4, seg), mat);
    m.position.y = -L / 2;
    return m;
  };
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  };
  const ball = (r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };

  // ---------- rig ----------
  const stage = new THREE.Group();
  stage.rotation.y = -0.38;                    // slight 3/4 view
  scene.add(stage);
  const rig = new THREE.Group();
  stage.add(rig);

  const root = new THREE.Group();              // pelvis
  rig.add(root);
  root.add(box(0.3, 0.14, 0.2, armor));
  root.add(box(0.31, 0.025, 0.205, cyanTrim, 0, 0.05, 0));

  const torso = new THREE.Group();
  torso.position.y = 0.07;
  root.add(torso);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, seg), armor);
  abdomen.position.y = 0.05;
  torso.add(abdomen);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 4, seg), plate);
  chest.position.y = 0.28;
  chest.scale.set(1.1, 1, 0.78);
  torso.add(chest);
  torso.add(box(0.04, 0.34, 0.02, cyanTrim, 0, 0.29, 0.125));
  torso.add(ball(0.1, plate, 0.26, 0.5, 0, 1.2, 0.8, 1));
  torso.add(ball(0.1, plate, -0.26, 0.5, 0, 1.2, 0.8, 1));

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.56;
  torso.add(headPivot);
  headPivot.add(ball(0.115, armor, 0, 0.12, 0));
  headPivot.add(box(0.17, 0.028, 0.05, cyanTrim, 0, 0.13, 0.095));
  headPivot.add(box(0.025, 0.1, 0.22, violetTrim, 0, 0.235, -0.02));

  // cape (animated vertex wave)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.5, -0.13);
  torso.add(capePivot);
  const capeGeo = new THREE.PlaneGeometry(0.46, 0.9, 6, 10);
  capeGeo.translate(0, -0.45, 0);
  const capeBase = capeGeo.attributes.position.array.slice();
  capePivot.add(new THREE.Mesh(capeGeo, capeMat));

  // arms
  const ARM_UP = 0.3, ARM_LOW = 0.28;
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.23, 0.47, 0);
    shoulder.add(limb(0.055, ARM_UP, plate));
    const elbow = new THREE.Group();
    elbow.position.y = -ARM_UP;
    elbow.add(limb(0.048, ARM_LOW, plate));
    const hand = ball(0.062, armor, 0, -ARM_LOW, 0);
    elbow.add(hand);
    elbow.add(ball(0.05, violetTrim, 0, 0, 0));
    shoulder.add(elbow);
    torso.add(shoulder);
    return { side, shoulder, elbow, shoulderPos: shoulder.position };
  };
  const armL = makeArm(1);
  const armR = makeArm(-1);

  // legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.02, 0);
    hip.add(limb(0.085, 0.45, armor));
    const knee = new THREE.Group();
    knee.position.y = -0.45;
    knee.add(ball(0.07, violetTrim, 0, 0, 0.03));
    knee.add(limb(0.065, 0.45, armor));
    const ankle = new THREE.Group();
    ankle.position.y = -0.45;
    ankle.add(box(0.11, 0.07, 0.25, plate, 0, -0.045, 0.07));
    ankle.add(box(0.112, 0.02, 0.06, cyanTrim, 0, -0.045, 0.17));
    knee.add(ankle);
    hip.add(knee);
    root.add(hip);
    return { hip, knee, ankle };
  };
  const legL = makeLeg(1);   // front leg
  const legR = makeLeg(-1);  // rear leg

  // sword
  const sword = new THREE.Group();
  rig.add(sword);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), armor);
  grip.position.y = 0.13;
  sword.add(grip);
  sword.add(ball(0.03, violetTrim, 0, -0.01, 0));
  sword.add(box(0.26, 0.03, 0.04, violetTrim, 0, 0.27, 0));
  sword.add(box(0.058, 0.86, 0.014, bladeMat, 0, 0.71, 0));
  sword.add(box(0.014, 0.7, 0.018, fullerMat, 0, 0.66, 0));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4), bladeMat);
  tip.position.y = 1.175;
  tip.rotation.y = PI / 4;
  tip.scale.z = 0.3;
  sword.add(tip);
  const swordLight = new THREE.PointLight(0x22d3ee, 0, 5, 2);
  swordLight.position.set(0, 0.7, 0.12);
  sword.add(swordLight);

  rig.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // ---------- cinematic lighting ----------
  const key = new THREE.SpotLight(0xb7a8ff, 120, 16, 0.5, 0.65, 2);
  key.position.set(1.6, 5.2, 3.2);
  key.target.position.set(0, 1, 0.2);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const rimCyan = new THREE.PointLight(0x22d3ee, 30, 12, 2);
  rimCyan.position.set(2.6, 2.4, -2.2);
  const rimViolet = new THREE.PointLight(0x7c5cff, 26, 12, 2);
  rimViolet.position.set(-2.6, 1.8, -2.2);
  const shockLight = new THREE.PointLight(0x9bf0ff, 0, 9, 2);
  shockLight.position.set(0, 1.4, 0.6);
  scene.add(key, key.target, rimCyan, rimViolet, shockLight);

  // ---------- atmosphere ----------
  const glowTex = glowTexture();

  // light shaft
  const shaft = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 6, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x8f7bff, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, fog: false,
    })
  );
  shaft.position.set(0, 3, 0.2);
  scene.add(shaft);

  // floor glow
  const floorGlow = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 48),
    new THREE.MeshBasicMaterial({
      map: glowTex, color: 0x7c5cff, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  floorGlow.rotation.x = -PI / 2;
  floorGlow.position.set(0, 0.015, 0.2);
  scene.add(floorGlow);

  // shockwave ring when the sword reaches the top
  const shock = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.0, 72),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide,
    })
  );
  shock.rotation.x = -PI / 2;
  shock.position.set(0, 0.03, 0.2);
  scene.add(shock);
  let shockT0 = -1;

  // embers
  const ECOUNT = isMobile ? 45 : 110;
  const ePos = new Float32Array(ECOUNT * 3);
  const eCol = new Float32Array(ECOUNT * 3);
  const eSpd = new Float32Array(ECOUNT);
  const ePh = new Float32Array(ECOUNT);
  const c1 = new THREE.Color(0x22d3ee), c2 = new THREE.Color(0x9a86ff), c3 = new THREE.Color(0xffffff);
  for (let i = 0; i < ECOUNT; i++) {
    const ang = Math.random() * PI * 2, rad = 0.4 + Math.random() * 2.6;
    ePos[i * 3] = Math.cos(ang) * rad;
    ePos[i * 3 + 1] = Math.random() * 4;
    ePos[i * 3 + 2] = Math.sin(ang) * rad * 0.8;
    eSpd[i] = 0.15 + Math.random() * 0.35;
    ePh[i] = Math.random() * 6.28;
    const col = [c1, c2, c3][Math.floor(Math.random() * 3)];
    eCol.set([col.r, col.g, col.b], i * 3);
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  eGeo.setAttribute('color', new THREE.BufferAttribute(eCol, 3));
  const embers = new THREE.Points(
    eGeo,
    new THREE.PointsMaterial({
      size: 0.075, map: glowTex, vertexColors: true, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  scene.add(embers);

  // ---------- IK + helpers ----------
  const DOWN = new THREE.Vector3(0, -1, 0);
  const ZERO = new THREE.Vector3();
  const HAND_R = new THREE.Vector3(0, 0.07, 0);   // lower grip
  const HAND_L = new THREE.Vector3(0, 0.2, 0);    // upper grip
  const swordP = new THREE.Vector3();
  const swordQ = new THREE.Quaternion();
  const v = new THREE.Vector3(), tgt = new THREE.Vector3();
  const d = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3();
  const elbowV = new THREE.Vector3(), upV = new THREE.Vector3(), lowV = new THREE.Vector3();
  const inv = new THREE.Quaternion();

  const rigPoint = (obj, local) => {
    v.copy(local);
    obj.localToWorld(v);
    return rig.worldToLocal(v);
  };

  function lowestPoint() {
    let minY = Infinity;
    for (const leg of [legL, legR]) {
      minY = Math.min(minY, rigPoint(leg.knee, ZERO).y - 0.075);
      minY = Math.min(minY, rigPoint(leg.ankle, tgt.set(0, -0.08, -0.05)).y);
      minY = Math.min(minY, rigPoint(leg.ankle, tgt.set(0, -0.08, 0.2)).y);
    }
    return minY;
  }

  function solveArm(arm, localHand) {
    // hand target: sword local point -> rig -> world -> torso space
    tgt.copy(localHand).applyQuaternion(swordQ).add(swordP);
    rig.localToWorld(tgt);
    torso.worldToLocal(tgt);

    d.copy(tgt).sub(arm.shoulderPos);
    const dist = THREE.MathUtils.clamp(d.length(), 0.08, ARM_UP + ARM_LOW - 0.01);
    dir.copy(d).normalize();
    const x = (dist * dist + ARM_UP * ARM_UP - ARM_LOW * ARM_LOW) / (2 * dist);
    const h = Math.sqrt(Math.max(ARM_UP * ARM_UP - x * x, 0));
    pole.set(arm.side * 0.8, -1, -0.2);
    pole.addScaledVector(dir, -pole.dot(dir));
    if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1);
    pole.normalize();
    elbowV.copy(dir).multiplyScalar(x).addScaledVector(pole, h);
    upV.copy(elbowV).normalize();
    lowV.copy(dir).multiplyScalar(dist).sub(elbowV).normalize();

    arm.shoulder.quaternion.setFromUnitVectors(DOWN, upV);
    inv.copy(arm.shoulder.quaternion).invert();
    lowV.applyQuaternion(inv);
    arm.elbow.quaternion.setFromUnitVectors(DOWN, lowV);
  }

  // ---------- main update ----------
  let T = reduceMotion ? END_TIME : 0;
  let clock = 0;

  function update(dt) {
    if (!reduceMotion) T = Math.min(T + dt, END_TIME + 1000);
    clock += reduceMotion ? 0 : dt;
    const tm = Math.min(T, END_TIME);
    const prog = smooth(clamp01(tm / 10));
    const lift = smooth(clamp01((tm - LIFT_START) / (LIFT_END - LIFT_START)));
    const breath = Math.sin(clock * 1.5) * 0.012;

    // body
    const p = sampleBody(tm);
    torso.rotation.set(p.lean + breath, p.tw, 0);
    headPivot.rotation.x = p.head + breath * 0.5;
    legL.hip.rotation.x = p.hL; legL.knee.rotation.x = p.kL; legL.ankle.rotation.x = p.aL;
    legR.hip.rotation.x = p.hR; legR.knee.rotation.x = p.kR; legR.ankle.rotation.x = p.aR;

    // plant the front foot and keep the lowest contact point on the floor
    root.position.set(0, 0, 0);
    stage.updateMatrixWorld(true);
    const ank = rigPoint(legL.ankle, ZERO);
    const ax = ank.x, az = ank.z;
    const minY = lowestPoint();
    root.position.set(ANCHOR.x - ax, -minY, ANCHOR.z - az);
    stage.updateMatrixWorld(true);

    // sword + hands
    sampleSword(tm, swordP, swordQ);
    sword.position.copy(swordP);
    sword.quaternion.copy(swordQ);
    solveArm(armL, HAND_L);
    solveArm(armR, HAND_R);

    // cape
    capePivot.rotation.x = -torso.rotation.x * 0.85 + Math.sin(clock * 1.2) * 0.03;
    const amp = 0.5 + 1.2 * prog;
    const cp = capeGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const bx = capeBase[i * 3], by = capeBase[i * 3 + 1];
      const f = -by / 0.9;
      cp.setXYZ(i, bx * (1 + f * 0.3), by, -f * 0.06 + Math.sin(clock * 2.1 + f * 3.4 + bx * 5) * 0.04 * f * amp);
    }
    cp.needsUpdate = true;
    capeGeo.computeVertexNormals();

    // sword glow
    const pulse = Math.sin(clock * 3) * 0.1;
    bladeMat.emissiveIntensity = 0.1 + 0.9 * lift + pulse * lift;
    fullerMat.emissiveIntensity = 0.4 + 1.4 * lift;
    swordLight.intensity = 11 * lift;

    // shockwave when the sword is fully raised
    if (!reduceMotion && shockT0 < 0 && T >= LIFT_END - 0.1) shockT0 = T;
    if (shockT0 >= 0) {
      const age = T - shockT0;
      shock.scale.setScalar(1 + age * 5.5);
      shock.material.opacity = 0.7 * Math.exp(-age * 2.4);
      shockLight.intensity = 40 * Math.exp(-age * 5);
    }

    // atmosphere
    key.intensity = 90 + 70 * prog;
    shaft.material.opacity = 0.035 + 0.055 * prog;
    floorGlow.material.opacity = 0.3 + 0.3 * lift;
    floorGlow.material.color.setHex(0x7c5cff).lerp(c1, lift * 0.6);
    if (!reduceMotion) {
      const boost = 1 + lift * 1.6;
      const arr = eGeo.attributes.position.array;
      for (let i = 0; i < ECOUNT; i++) {
        arr[i * 3 + 1] += eSpd[i] * boost * dt;
        arr[i * 3] += Math.sin(clock * 0.6 + ePh[i]) * 0.1 * dt;
        if (arr[i * 3 + 1] > 4) arr[i * 3 + 1] = 0;
      }
      eGeo.attributes.position.needsUpdate = true;
    }

    // camera: low and close on the kneeling figure, then a slow pull-back and rise
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const aspect = Math.max(camera.aspect, 0.2);
    const fitZ = Math.max(1.8 / tanH, 1.45 / (tanH * aspect));
    const dolly = reduceMotion ? 1 : 0.72 + 0.28 * prog;
    const lookY = 0.75 + 0.62 * prog;
    camera.position.set(
      (reduceMotion ? 0 : Math.sin(clock * 0.12) * 0.3) - 0.5 * (1 - prog),
      0.55 + 0.8 * prog,
      0.3 + fitZ * dolly
    );
    camera.lookAt(0, lookY, 0.2);
  }

  arena.addUpdater((dt) => update(dt));
  update(0);   // pose the first frame immediately (no T-pose flash)

  return { stage, rig, sword };
}