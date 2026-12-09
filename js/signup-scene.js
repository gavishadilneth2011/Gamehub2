import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ============================================================
   DINØX signup scene
   - If assets/models/warrior.glb exists, it is used (skeletal clips).
   - Otherwise a procedural placeholder warrior (jointed rig + IK arms)
     performs: kneel -> stand -> raise sword -> back to kneel (seamless loop).
   ============================================================ */
const CONFIG = {
  modelUrl: 'assets/models/warrior.glb',
  clipNames: { kneel: 'Kneel', stand: 'Stand', raise: 'Raise' }, // clip names inside your GLB
  swordNode: 'Sword',          // optional: node name in the GLB that the glow attaches to
  facing: 0.5,                 // radians; turns the warrior toward the form (right)
  loopSeconds: 16,
};

const stage  = document.getElementById('stage');
const canvas = document.getElementById('stageCanvas');
const mq = window.matchMedia('(min-width: 801px)');
let started = false;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}
function maybeStart() {
  if (!stage || !canvas || started || !mq.matches) return;
  if (!webglOK()) { stage.classList.add('no-webgl'); return; }
  started = true;
  start().catch(err => { console.warn('Scene failed, using CSS backdrop.', err); stage.classList.add('no-webgl'); });
}
mq.addEventListener('change', maybeStart);
maybeStart();

/* ------------------------------ helpers ------------------------------ */
function radialTex(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const smoother = x => x * x * x * (x * (x * 6 - 15) + 10);

/* ------------------------------ pose data ------------------------------ */
// Root space: +y up, +z = direction the warrior faces. Right side is -x.
const PLANT = { sx: -0.2, sy: 1.0, sz: 0.5, srx: Math.PI, srz: 0 };
const KNEEL = { hipsY: .5,  hipsZ: -.1, spine: .30, neck: .38, lTh: -1.45, lSh: 1.45, rTh: .30, rSh: 1.6,
                ...PLANT, lhx: .14, lhy: .60, lhz: .40, glow: 0 };
const STAND = { hipsY: .9,  hipsZ: .30, spine: .05, neck: 0,   lTh: -.10,  lSh: .10,  rTh: .25, rSh: .2,
                ...PLANT, lhx: .34, lhy: 1.0, lhz: .36, glow: .15 };
const RAISE = { hipsY: .92, hipsZ: .30, spine: -.10, neck: -.30, lTh: -.15, lSh: .20,  rTh: .30, rSh: .1,
                sx: -.3, sy: 1.95, sz: .45, srx: 0, srz: -.12, lhx: .6, lhy: 1.45, lhz: .2, glow: 1 };
const KEYS = [[0, KNEEL], [2.5, KNEEL], [6, STAND], [7.5, STAND], [10.5, RAISE], [12.5, RAISE], [14, STAND], [16, KNEEL]];

function samplePose(t) {
  t = ((t % 16) + 16) % 16;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1];
    if (t <= t1) {
      const k = t1 === t0 ? 1 : smoother((t - t0) / (t1 - t0));
      const out = {};
      for (const key in a) out[key] = a[key] + (b[key] - a[key]) * k;
      return out;
    }
  }
  return { ...KNEEL };
}

/* ------------------------------ main ------------------------------ */
async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const camBase = new THREE.Vector3(0.2, 1.55, 8.6);
  const lookAt = new THREE.Vector3(0, 1.45, 0);

  /* ---- lights ---- */
  scene.add(new THREE.HemisphereLight(0x3a4a7a, 0x080b14, 0.6));
  const key = new THREE.DirectionalLight(0xdce3f0, 1.1);
  key.position.set(-3, 5, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { near: 1, far: 16, left: -3.5, right: 3.5, top: 4.5, bottom: -2.5 });
  scene.add(key);
  const rimV = new THREE.DirectionalLight(0xa34bfa, 2.4); rimV.position.set(-4, 3, -4); scene.add(rimV);
  const rimC = new THREE.DirectionalLight(0x13c9e8, 2.0); rimC.position.set(4, 2.5, -3); scene.add(rimC);

  /* ---- ground (faded disc + shadow catcher) ---- */
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(6, 64),
    new THREE.MeshStandardMaterial({
      color: 0x0d1224, roughness: 0.8, metalness: 0.3, transparent: true,
      alphaMap: radialTex([[0, '#fff'], [0.55, '#bbb'], [1, '#000']], 256),
    })
  );
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.55 }));
  shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.002; shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher);

  /* ---- character root ---- */
  const root = new THREE.Group();
  root.rotation.y = CONFIG.facing;
  scene.add(root);

  /* ---- sword glow FX (attached to whichever sword is in use) ---- */
  const fx = makeGlowFX();

  let rig = null, glb = null;
  const gltf = await tryGLB();
  if (gltf) {
    glb = setupGLB(gltf, root, fx);
  } else {
    rig = buildRig(root, fx);
  }

  /* ---- atmosphere ---- */
  const dust = makeDust(); scene.add(dust.points);
  const fogSprites = makeFog(); fogSprites.forEach(s => scene.add(s.sprite));

  /* ---- sizing ---- */
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camBase.z = 8.6 * Math.max(1, 0.85 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  resize();

  /* ---- subtle pointer parallax ---- */
  const mouse = { x: 0, y: 0 };
  window.addEventListener('pointermove', e => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ---- loop control: pause when hidden / off-screen / reduced motion ---- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = new THREE.Clock();
  let time = 0, raf = 0, inView = true;

  function frame(dt) {
    time += dt;
    if (rig) {
      const p = samplePose(time % CONFIG.loopSeconds);
      rig.apply(p, time);
      fx.setGlow(p.glow, time, dt);
    } else if (glb) {
      glb.update(dt);
      fx.setGlow(glb.glow, time, dt);
    }
    dust.update(time);
    fogSprites.forEach(s => { s.sprite.position.x = s.x + Math.sin(time * s.speed + s.phase) * 0.6; });
    camera.position.x += (camBase.x + mouse.x * 0.35 - camera.position.x) * 0.04;
    camera.position.y += (camBase.y - mouse.y * 0.15 - camera.position.y) * 0.04;
    camera.position.z = camBase.z;
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  }
  function loop() { raf = requestAnimationFrame(loop); frame(Math.min(clock.getDelta(), 0.05)); }
  function sync() {
    const run = !document.hidden && inView && !reduce.matches;
    if (run && !raf) { clock.getDelta(); raf = requestAnimationFrame(loop); }
    else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!run && reduce.matches) { time = 11.5; frame(0); }   // still frame: sword raised
  }
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', sync);
  new IntersectionObserver(es => { inView = es[0].isIntersecting; sync(); }).observe(stage);

  frame(0);
  stage.classList.add('ready');
  sync();
}

/* ============================================================
   GLB path (real skeletal animation)
   ============================================================ */
async function tryGLB() {
  try {
    const head = await fetch(CONFIG.modelUrl, { method: 'HEAD' });
    if (!head.ok) return null;
    return await new GLTFLoader().loadAsync(CONFIG.modelUrl);
  } catch (e) { return null; }
}

function setupGLB(gltf, root, fx) {
  const model = gltf.scene;
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  root.add(model);
  (model.getObjectByName(CONFIG.swordNode) || root).add(fx.group);

  const mixer = new THREE.AnimationMixer(model);
  const names = [CONFIG.clipNames.kneel, CONFIG.clipNames.stand, CONFIG.clipNames.raise];
  const clips = names.map(n => THREE.AnimationClip.findByName(gltf.animations, n));
  if (clips.some(c => !c)) console.warn('GLB clips not found. Expected:', names, 'Found:', gltf.animations.map(a => a.name));
  const actions = clips.map(c => c && mixer.clipAction(c));
  const targets = [0, 0.15, 1];
  const state = { i: -1, prev: null, hold: 0, glow: 0 };

  function play(i) {
    const idx = i % 3, a = actions[idx];
    state.i = idx;
    if (!a) { state.hold = 1; return; }
    a.reset().setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true;
    if (state.prev && state.prev !== a) a.crossFadeFrom(state.prev, 0.6, false);
    a.play(); state.prev = a;
  }
  mixer.addEventListener('finished', () => { state.hold = state.i === 2 ? 2.0 : 0.3; });
  play(0);

  return {
    get glow() { return state.glow; },
    update(dt) {
      mixer.update(dt);
      if (state.hold > 0) { state.hold -= dt; if (state.hold <= 0) play(state.i + 1); }
      state.glow += (targets[state.i] - state.glow) * Math.min(1, dt * 1.5);
    },
  };
}

/* ============================================================
   Sword glow: halo + light + drifting energy motes
   ============================================================ */
function makeGlowFX() {
  const group = new THREE.Group();
  group.position.y = 0.6;                       // centre of the placeholder blade

  const light = new THREE.PointLight(0x13c9e8, 0, 5, 2); group.add(light);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTex([[0, 'rgba(19,201,232,.75)'], [0.4, 'rgba(163,75,250,.25)'], [1, 'rgba(163,75,250,0)']]),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0,
  }));
  group.add(halo);

  const N = 60, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.06 + Math.random() * 0.26;
    seed.push({ a, r, y: Math.random() * 1.1 - 0.5, s: 0.1 + Math.random() * 0.25 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.04, map: radialTex([[0, '#fff'], [1, 'rgba(255,255,255,0)']], 32), color: 0x7fe9ff,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0,
  }));
  motes.frustumCulled = false;
  group.add(motes);

  return {
    group,
    bladeMat: null,                             // set by buildRig
    setGlow(g, t, dt) {
      light.intensity = g * 5;
      halo.material.opacity = g * 0.85;
      const s = 1.5 + g * 1.1 + Math.sin(t * 3) * 0.05; halo.scale.set(s, s * 1.6, 1);
      motes.material.opacity = Math.min(1, g * 1.1);
      if (this.bladeMat) this.bladeMat.emissiveIntensity = 0.05 + g * 1.5;
      if (g < 0.02) return;
      const p = geo.attributes.position;
      for (let i = 0; i < N; i++) {
        const d = seed[i];
        d.y += d.s * dt; if (d.y > 0.6) d.y = -0.5;
        const a = d.a + t * 0.6;
        p.setXYZ(i, Math.cos(a) * d.r, d.y, Math.sin(a) * d.r);
      }
      p.needsUpdate = true;
    },
  };
}

/* ============================================================
   Procedural placeholder warrior (jointed rig + 2-bone IK arms)
   ============================================================ */
function buildRig(root, fx) {
  const L = { thigh: 0.45, shin: 0.45, up: 0.31, fore: 0.30 };
  const steel = new THREE.MeshStandardMaterial({ color: 0x2b3350, metalness: 0.85, roughness: 0.38 });
  const dark  = new THREE.MeshStandardMaterial({ color: 0x121726, metalness: 0.5, roughness: 0.6 });
  const trim  = new THREE.MeshStandardMaterial({ color: 0xdce3f0, metalness: 1, roughness: 0.3 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x2a1650, roughness: 0.9, side: THREE.DoubleSide });
  const visor = new THREE.MeshStandardMaterial({ color: 0x13c9e8, emissive: 0x13c9e8, emissiveIntensity: 2 });

  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m;
  };
  const limb = (len, r, mat) => {
    const m = mesh(new THREE.CapsuleGeometry(r, Math.max(len - 2 * r, 0.01), 6, 12), mat); m.position.y = -len / 2; return m;
  };

  const hips = new THREE.Group(); root.add(hips);
  hips.add(mesh(new THREE.BoxGeometry(0.34, 0.18, 0.22), dark));

  const spine = new THREE.Group(); spine.position.y = 0.08; hips.add(spine);
  const torso = mesh(new THREE.CapsuleGeometry(0.17, 0.26, 6, 14), steel, 0, 0.28, 0); torso.scale.set(1.12, 1, 0.78); spine.add(torso);
  spine.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), trim, 0, 0.42, 0.14));

  const neck = new THREE.Group(); neck.position.y = 0.58; spine.add(neck);
  neck.add(mesh(new THREE.SphereGeometry(0.105, 20, 16), steel, 0, 0.13, 0));
  neck.add(mesh(new THREE.BoxGeometry(0.13, 0.022, 0.02), visor, 0, 0.14, 0.098));

  // cape
  const capeHinge = new THREE.Group(); capeHinge.position.set(0, 0.52, -0.13); spine.add(capeHinge);
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.95), cloth); cape.position.y = -0.47; cape.castShadow = true;
  capeHinge.add(cape);

  // arms: pivot at shoulder
  const makeArm = side => {
    const upper = new THREE.Group(); upper.position.set(side * 0.23, 0.48, 0); spine.add(upper);
    upper.add(mesh(new THREE.SphereGeometry(0.1, 16, 12), steel));        // pauldron
    upper.add(limb(L.up, 0.052, steel));
    const fore = new THREE.Group(); fore.position.y = -L.up; upper.add(fore);
    fore.add(limb(L.fore, 0.045, dark));
    fore.add(mesh(new THREE.SphereGeometry(0.052, 12, 10), trim, 0, -L.fore, 0));
    return { upper, fore, side };
  };
  const armR = makeArm(-1), armL = makeArm(1);

  // legs
  const makeLeg = side => {
    const th = new THREE.Group(); th.position.set(side * 0.1, -0.02, 0); hips.add(th);
    th.add(limb(L.thigh, 0.07, steel));
    const sh = new THREE.Group(); sh.position.y = -L.thigh; th.add(sh);
    sh.add(limb(L.shin, 0.058, dark));
    sh.add(mesh(new THREE.BoxGeometry(0.11, 0.07, 0.26), steel, 0, -L.shin + 0.02, 0.06));
    return { th, sh };
  };
  const legR = makeLeg(-1), legL = makeLeg(1);

  // sword (grip at origin, blade along +Y, tip 1.09 from origin)
  const sword = new THREE.Group(); root.add(sword);
  sword.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), dark, 0, -0.04, 0));
  sword.add(mesh(new THREE.SphereGeometry(0.04, 12, 10), trim, 0, -0.17, 0));
  sword.add(mesh(new THREE.BoxGeometry(0.3, 0.04, 0.05), trim, 0, 0.09, 0));
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0); shape.lineTo(0.04, 0); shape.lineTo(0.04, 0.85); shape.lineTo(0, 0.98); shape.lineTo(-0.04, 0.85); shape.closePath();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xdce3f0, metalness: 1, roughness: 0.2, emissive: 0x13c9e8, emissiveIntensity: 0 });
  const blade = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }), bladeMat, 0, 0.11, -0.01);
  sword.add(blade);
  sword.add(fx.group);
  fx.bladeMat = bladeMat;

  /* ---- 2-bone IK (world space) ---- */
  const DOWN = new THREE.Vector3(0, -1, 0);
  const S = new THREE.Vector3(), T = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(),
        perp = new THREE.Vector3(), elbowDir = new THREE.Vector3(), elbow = new THREE.Vector3(),
        foreDir = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion();

  function aim(obj, d) {
    q.setFromUnitVectors(DOWN, d);
    obj.parent.getWorldQuaternion(pq);
    obj.quaternion.copy(pq.invert().multiply(q));
  }
  function solveArm(arm, targetWorld) {
    arm.upper.getWorldPosition(S);
    T.copy(targetWorld).sub(S);
    const maxR = (L.up + L.fore) * 0.995;
    let d = T.length(); if (d > maxR) { T.setLength(maxR); d = maxR; }
    dir.copy(T).normalize();
    pole.set(arm.side * 0.6, -0.5, -0.7).applyQuaternion(root.quaternion);
    perp.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    const alpha = Math.acos(THREE.MathUtils.clamp((L.up * L.up + d * d - L.fore * L.fore) / (2 * L.up * d), -1, 1));
    elbowDir.copy(dir).multiplyScalar(Math.cos(alpha)).addScaledVector(perp, Math.sin(alpha));
    elbow.copy(S).addScaledVector(elbowDir, L.up);
    foreDir.copy(S).add(T).sub(elbow).normalize();
    aim(arm.upper, elbowDir);
    arm.upper.updateMatrixWorld(true);
    aim(arm.fore, foreDir);
  }

  const tmp = new THREE.Vector3();
  return {
    apply(p, t) {
      const breath = Math.sin(t * 1.7) * 0.012;
      hips.position.set(0, p.hipsY, p.hipsZ);
      spine.rotation.x = p.spine + breath;
      neck.rotation.x = p.neck - breath * 0.6;
      legL.th.rotation.x = p.lTh; legL.sh.rotation.x = p.lSh;
      legR.th.rotation.x = p.rTh; legR.sh.rotation.x = p.rSh;
      sword.position.set(p.sx, p.sy, p.sz);
      sword.rotation.set(p.srx, 0, p.srz);
      capeHinge.rotation.x = 0.1 + Math.sin(t * 1.3) * 0.035 + Math.max(0, p.glow) * 0.08;
      root.updateMatrixWorld(true);

      sword.getWorldPosition(tmp);
      solveArm(armR, tmp);                                         // right hand on the grip
      solveArm(armL, root.localToWorld(tmp.set(p.lhx, p.lhy, p.lhz)));
    },
  };
}

/* ============================================================
   Atmosphere
   ============================================================ */
function makeDust() {
  const N = 140, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
  const c1 = new THREE.Color(0x13c9e8), c2 = new THREE.Color(0xa34bfa);
  for (let i = 0; i < N; i++) {
    seed.push({ x: (Math.random() - 0.5) * 6.5, y: Math.random() * 4, z: (Math.random() - 0.5) * 4, s: 0.03 + Math.random() * 0.08, p: Math.random() * 6.28 });
    (Math.random() > 0.5 ? c1 : c2).toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.05, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
    map: radialTex([[0, '#fff'], [1, 'rgba(255,255,255,0)']], 32),
  }));
  points.frustumCulled = false;
  return {
    points,
    update(t) {
      const p = geo.attributes.position;
      for (let i = 0; i < N; i++) {
        const d = seed[i];
        const y = (d.y + t * d.s) % 4;
        p.setXYZ(i, d.x + Math.sin(t * 0.3 + d.p) * 0.25, y, d.z);
      }
      p.needsUpdate = true;
    },
  };
}

function makeFog() {
  const tex = radialTex([[0, 'rgba(120,140,190,.5)'], [1, 'rgba(120,140,190,0)']], 128);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.16 + Math.random() * 0.08, depthWrite: false }));
    const x = -3 + i * 1.0, s = 3.5 + Math.random() * 2;
    sprite.scale.set(s * 1.6, s * 0.5, 1);
    sprite.position.set(x, 0.3 + Math.random() * 0.4, -2 + Math.random() * 3.5);
    out.push({ sprite, x, speed: 0.1 + Math.random() * 0.15, phase: Math.random() * 6.28 });
  }
  return out;
}