
/* GD Hub — 3D Arena Fighters
   Two fighters with looping fighting choreography.
   Supports animated GLB models or procedural placeholders.
*/

import * as THREE from 'three';

const LOOP = 8;

// ---------- Procedural fighting poses ----------

const GUARD = {
  sL: -1.0, sR: -0.85, sz: 0.25,
  eL: -1.9, eR: -1.9,
  hL: -0.4, kL: 0.5,
  hR: 0.35, kR: 0.45,
  tw: -0.3, lean: 0.12
};

const P = (o) => ({ ...GUARD, ...o });

const POSES = {
  guard: GUARD,

  wind: P({
    sR: 0.25, eR: -2.2,
    tw: -0.7, lean: 0.05, sz: 0.15
  }),

  punch: P({
    sR: -1.55, eR: -0.05,
    tw: 0.55, lean: 0.28,
    hL: -0.55, kL: 0.7, sz: 0.05
  }),

  block: P({
    sL: -1.5, sR: -1.5,
    eL: -2.4, eR: -2.4,
    sz: 0.12, tw: 0,
    lean: -0.12, kL: 0.6, kR: 0.6
  }),

  chamber: P({
    hR: -1.25, kR: 1.7,
    hL: 0.05, kL: 0.35,
    lean: -0.2, sL: -0.6, sR: -0.2,
    sz: 0.5, eL: -1.5, eR: -0.9, tw: 0
  }),

  kick: P({
    hR: -1.5, kR: 0.12,
    hL: 0.05, kL: 0.3,
    lean: -0.45, sL: -0.5,
    sR: 0.3, sz: 0.7,
    eL: -1.3, eR: -0.4, tw: 0
  }),

  dodge: P({
    lean: -0.55, kL: 0.9, kR: 1.0,
    hL: -0.5, hR: 0.5, tw: 0.2,
    sL: -1.2, sR: -1.1
  })
};

const POSE_KEYS = Object.keys(GUARD);

// ---------- Fighting timelines ----------

const TL_A = [
  [0, 'guard', -1.4],
  [1.5, 'guard', -1.4],
  [2.5, 'guard', -0.45],
  [2.75, 'wind', -0.45],
  [3.0, 'punch', -0.35],
  [3.15, 'punch', -0.35],
  [3.7, 'guard', -0.45],
  [3.9, 'guard', -0.45],
  [4.2, 'dodge', -0.9],
  [4.6, 'dodge', -0.9],
  [5.4, 'guard', -1.4],
  [LOOP, 'guard', -1.4]
];

const TL_B = [
  [0, 'guard', 1.4],
  [1.5, 'guard', 1.4],
  [2.5, 'guard', 0.7],
  [2.95, 'block', 0.7],
  [3.4, 'block', 0.7],
  [3.7, 'guard', 0.7],
  [3.95, 'chamber', 0.7],
  [4.15, 'kick', 0.7],
  [4.4, 'kick', 0.7],
  [4.9, 'guard', 0.7],
  [6.0, 'guard', 1.4],
  [LOOP, 'guard', 1.4]
];

const EV_A = [
  [0, 'idle'],
  [1.5, 'walk'],
  [2.5, 'idle'],
  [2.6, 'punch'],
  [3.8, 'idle'],
  [3.95, 'dodge'],
  [4.9, 'walk'],
  [5.6, 'idle']
];

const EV_B = [
  [0, 'idle'],
  [1.5, 'walk'],
  [2.5, 'idle'],
  [2.85, 'block'],
  [3.6, 'idle'],
  [3.85, 'kick'],
  [4.9, 'idle'],
  [5.0, 'walk'],
  [6.0, 'idle']
];

// ---------- Helpers ----------

const ease = (t) => t * t * (3 - 2 * t);

function sample(tl, t) {
  let i = 0;

  while (i < tl.length - 2 && t >= tl[i + 1][0]) {
    i++;
  }

  const [t0, n0, x0] = tl[i];
  const [t1, n1, x1] = tl[i + 1];

  const k = ease(
    THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1)
  );

  const a = POSES[n0];
  const b = POSES[n1];

  const out = {
    x: x0 + (x1 - x0) * k
  };

  for (const key of POSE_KEYS) {
    out[key] = a[key] + (b[key] - a[key]) * k;
  }

  return out;
}

// ---------- Procedural fighter builder ----------

function buildProcedural(accent, mobile) {
  const seg = mobile ? 6 : 12;
  const cap = mobile ? 3 : 6;

  const suit = new THREE.MeshStandardMaterial({
    color: 0x151833,
    roughness: 0.55,
    metalness: 0.3
  });

  const skin = new THREE.MeshStandardMaterial({
    color: 0xd8c2b0,
    roughness: 0.8
  });

  const neon = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.9,
    roughness: 0.4
  });

  const capsule = (r, len, mat) => {
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(r, len, cap, seg),
      mat
    );

    m.position.y = -(len / 2 + r);

    return m;
  };

  const group = new THREE.Group();
  const root = new THREE.Group();

  group.add(root);

  root.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.18, 0.2),
      suit
    )
  );

  const torso = new THREE.Group();
  torso.position.y = 0.08;

  root.add(torso);

  const chest = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.17, 0.26, cap, seg),
    suit
  );

  chest.position.y = 0.28;
  chest.scale.z = 0.7;

  torso.add(chest);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.42, 0.02),
    neon
  );

  strip.position.set(0, 0.3, 0.125);

  torso.add(strip);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, seg + 4, seg + 2),
    skin
  );

  head.position.y = 0.74;

  torso.add(head);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.016, 6, seg + 6),
    neon
  );

  band.position.y = 0.77;
  band.rotation.x = Math.PI / 2;

  torso.add(band);

  // Spiky anime-style hair
  for (let i = 0; i < 5; i++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.24, 5),
      neon
    );

    const a = (i / 5) * Math.PI - Math.PI / 2;

    spike.position.set(
      Math.sin(a) * 0.1,
      0.88,
      -0.04
    );

    spike.rotation.set(-0.5, 0, -Math.sin(a) * 0.9);

    torso.add(spike);
  }

  // Arms
  const makeArm = (side) => {
    const s = new THREE.Group();

    s.position.set(side * 0.24, 0.5, 0);

    s.add(capsule(0.06, 0.26, suit));

    const e = new THREE.Group();

    e.position.y = -0.38;

    s.add(e);
    e.add(capsule(0.055, 0.24, suit));

    const glove = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, seg, seg),
      neon
    );

    glove.position.y = -0.38;

    e.add(glove);
    torso.add(s);

    return { s, e };
  };

  const armL = makeArm(1);
  const armR = makeArm(-1);

  // Legs
  const boots = [];

  const makeLeg = (side) => {
    const h = new THREE.Group();

    h.position.set(side * 0.12, -0.05, 0);

    h.add(capsule(0.09, 0.32, suit));

    const k = new THREE.Group();

    k.position.y = -0.5;

    h.add(k);
    k.add(capsule(0.07, 0.34, suit));

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.27),
      neon
    );

    boot.position.set(0, -0.53, 0.05);

    k.add(boot);
    boots.push(boot);

    root.add(h);

    return { h, k };
  };

  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  const v = new THREE.Vector3();

  return {
    group,

    update(p, bob) {
      torso.rotation.set(
        p.lean + bob * 0.015,
        p.tw,
        0
      );

      armL.s.rotation.set(p.sL, 0, p.sz);
      armR.s.rotation.set(p.sR, 0, -p.sz);

      armL.e.rotation.x = p.eL;
      armR.e.rotation.x = p.eR;

      legL.h.rotation.x = p.hL;
      legR.h.rotation.x = p.hR;

      legL.k.rotation.x = p.kL + bob * 0.05;
      legR.k.rotation.x = p.kR + bob * 0.05;

      root.position.y = 0;
      group.updateMatrixWorld(true);

      let minY = Infinity;

      for (const b of boots) {
        b.getWorldPosition(v);
        minY = Math.min(minY, v.y - 0.05);
      }

      root.position.y = -minY;
    }
  };
}

// ---------- Animated GLB fighter builder ----------

async function buildGLB(url, accent) {
  const { GLTFLoader } = await import(
    'three/addons/loaders/GLTFLoader.js'
  );

  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;

  model.traverse((o) => {
    if (o.isMesh && o.material) {
      const materials = Array.isArray(o.material)
        ? o.material
        : [o.material];

      const cloned = materials.map((material) => {
        const copy = material.clone();

        if (copy.emissive) {
          copy.emissive.set(accent);
          copy.emissiveIntensity = 0.15;
        }

        return copy;
      });

      o.material = Array.isArray(o.material)
        ? cloned
        : cloned[0];
    }
  });

  const group = new THREE.Group();

  group.add(model);

  const mixer = new THREE.AnimationMixer(model);

  const find = (name) =>
    gltf.animations.find((clip) =>
      clip.name.toLowerCase().includes(name)
    );

  const actions = {};

  for (const name of [
    'idle',
    'walk',
    'punch',
    'kick',
    'block',
    'dodge'
  ]) {
    const clip = find(name);

    if (!clip) continue;

    const action = mixer.clipAction(clip);

    if (name !== 'idle' && name !== 'walk') {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }

    actions[name] = action;
  }

  if (!actions.idle) {
    throw new Error(
      'GLB has no idle animation. Available clips: ' +
      gltf.animations.map((c) => c.name).join(', ')
    );
  }

  return {
    group,
    mixer,
    actions,
    cur: null,

    play(name) {
      const next = actions[name] || actions.idle;

      if (next === this.cur) return;

      next.reset();
      next.fadeIn(0.2);
      next.play();

      if (this.cur) {
        this.cur.fadeOut(0.2);
      }

      this.cur = next;
    }
  };
}

// ---------- Public API ----------

export async function addFighters(arena, options = {}) {
  const {
    scene,
    isMobile,
    reduceMotion
  } = arena;

  const scale = options.scale ?? (isMobile ? 1.2 : 1.4);
  const speed = isMobile ? 0.85 : 1;

  const stage = new THREE.Group();

  stage.scale.setScalar(scale);

  scene.add(stage);

  async function make(url, accent) {
    if (url) {
      try {
        return await buildGLB(url, accent);
      } catch (err) {
        console.warn(
          '[arena] GLB failed. Using procedural fighter:',
          err
        );
      }
    }

    return buildProcedural(accent, isMobile);
  }

  const A = await make(
    options.models?.a,
    0x7c5cff
  );

  const B = await make(
    options.models?.b,
    0x22d3ee
  );

  A.group.rotation.y = Math.PI / 2;
  B.group.rotation.y = -Math.PI / 2;

  stage.add(A.group, B.group);

  const flash = new THREE.PointLight(
    0xb69cff,
    0,
    7,
    2
  );

  flash.position.set(0.1, 1.4, 0.6);

  stage.add(flash);

  let time = 0;
  let last = 0;

  // Play GLB animation events safely
  function fire(fighter, events, from, to) {
    if (!fighter.play) return;

    for (const [t, name] of events) {
      if (t > from && t <= to) {
        fighter.play(name);
      }
    }
  }

  if (A.play) A.play('idle');
  if (B.play) B.play('idle');

  arena.addUpdater((dt) => {
    last = time;

    if (!reduceMotion) {
      time += dt * speed;
    }

    const wrapped = time >= LOOP;

    if (wrapped) {
      time -= LOOP;
    }

    const pa = sample(TL_A, time);
    const pb = sample(TL_B, time);

    A.group.position.x = pa.x;
    B.group.position.x = pb.x;

    // Fighter A
    if (A.mixer) {
      if (wrapped) {
        fire(A, EV_A, last, LOOP);
        fire(A, EV_A, -1, time);
      } else {
        fire(A, EV_A, last, time);
      }

      A.mixer.update(dt * speed);
    } else {
      A.update(pa, Math.sin(time * 3.2));
    }

    // Fighter B
    if (B.mixer) {
      if (wrapped) {
        fire(B, EV_B, last, LOOP);
        fire(B, EV_B, -1, time);
      } else {
        fire(B, EV_B, last, time);
      }

      B.mixer.update(dt * speed);
    } else {
      B.update(
        pb,
        Math.sin(time * 3.2 + 1.7)
      );
    }

    // Punch impact flash
    flash.intensity =
      time >= 3.0 && time < 3.7
        ? 26 * Math.exp(-(time - 3.0) * 12)
        : 0;
  });

  arena.onDispose(() => {
    if (A.mixer) A.mixer.stopAllAction();
    if (B.mixer) B.mixer.stopAllAction();

    scene.remove(stage);

    stage.traverse((object) => {
      if (object.geometry) {
        object.geometry.dispose();
      }

      if (object.material) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.dispose();
        });
      }
    });

    flash.dispose();
  });

  console.log('[arena] Two fighters created successfully.');

  return {
    A,
    B,
    stage
  };
}
