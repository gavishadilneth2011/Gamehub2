// assets/js/arena-bg.js  (GD Hub, Phase 1: arena scene only, no fighters yet)
import * as THREE from 'three';

export function createArenaBackground(container, options = {}) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile =
    window.matchMedia('(max-width: 800px)').matches ||
    (navigator.maxTouchPoints > 0 && window.innerWidth < 1100);

  // ---- WebGL support check -> static CSS fallback ----
  const probe = document.createElement('canvas');
  const hasGL = !!(window.WebGLRenderingContext &&
    (probe.getContext('webgl2') || probe.getContext('webgl')));
  if (!hasGL) {
    container.classList.add('arena-fallback');
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,                       // page background + CSS glows show through
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('[arena-bg] WebGL init failed, using fallback', err);
    container.classList.add('arena-fallback');
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  container.appendChild(renderer.domElement);

  // ---- Scene / camera ----
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0b17, 0.055);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 1.7, 8);
  camera.lookAt(0, 1.1, 0);

  // ---- Lighting: purple (left) vs cyan (right) ----
  scene.add(new THREE.AmbientLight(0x1a1d3a, 0.9));

  const purpleLight = new THREE.PointLight(0x7c5cff, 40, 14, 2);
  purpleLight.position.set(-3.2, 2.4, 2.2);
  const cyanLight = new THREE.PointLight(0x22d3ee, 40, 14, 2);
  cyanLight.position.set(3.2, 2.4, 2.2);
  const rim = new THREE.DirectionalLight(0x5b8cff, 0.6);
  rim.position.set(0, 4, -4);
  scene.add(purpleLight, cyanLight, rim);

  // ---- Arena floor (glossy dark surface + neon grid + center ring) ----
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x070a1c, roughness: 0.22, metalness: 0.65 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const grid = new THREE.GridHelper(40, 40, 0x5b4bd6, 0x1a2a55);
  grid.position.y = 0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  scene.add(grid);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.6, 3.7, 96),
    new THREE.MeshBasicMaterial({
      color: 0x7c5cff, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  // ---- Soft glowing particles ----
  function makeSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,255,255,.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const PCOUNT = isMobile ? 40 : 120;
  const pPos = new Float32Array(PCOUNT * 3);
  const pCol = new Float32Array(PCOUNT * 3);
  const pSpeed = new Float32Array(PCOUNT);
  const purple = new THREE.Color(0x7c5cff);
  const cyan = new THREE.Color(0x22d3ee);
  for (let i = 0; i < PCOUNT; i++) {
    pPos[i * 3]     = (Math.random() - 0.5) * 18;
    pPos[i * 3 + 1] = Math.random() * 6;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    pSpeed[i] = 0.08 + Math.random() * 0.18;
    const col = Math.random() > 0.5 ? purple : cyan;
    pCol.set([col.r, col.g, col.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sprite = makeSprite();
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: 0.14, map: sprite, vertexColors: true, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  scene.add(particles);

  // ---- Resize ----
  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the fight framed on narrow/portrait screens
    camera.position.z = camera.aspect < 0.8 ? 11 : camera.aspect < 1.2 ? 9.5 : 8;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- Update hooks (Phase 3 will register the fight controller here) ----
  const updaters = [];
  const clock = new THREE.Clock();
  let running = false;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (!reduceMotion) {
      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < PCOUNT; i++) {
        arr[i * 3 + 1] += pSpeed[i] * dt;
        if (arr[i * 3 + 1] > 6) arr[i * 3 + 1] = 0;
      }
      pGeo.attributes.position.needsUpdate = true;
      ring.material.opacity = 0.45 + Math.sin(t * 1.2) * 0.1;
      purpleLight.intensity = 38 + Math.sin(t * 1.7) * 4;
      cyanLight.intensity = 38 + Math.cos(t * 1.5) * 4;
    }
    for (const fn of updaters) fn(dt, t);
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();                    // discard time spent paused
    renderer.setAnimationLoop(frame);
  }
  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
  }

  // Pause when tab hidden
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);

  // WebGL context loss handling
  const onLost = (e) => { e.preventDefault(); stop(); container.classList.add('arena-fallback'); };
  const onRestored = () => { container.classList.remove('arena-fallback'); start(); };
  renderer.domElement.addEventListener('webglcontextlost', onLost);
  renderer.domElement.addEventListener('webglcontextrestored', onRestored);

  start();

  // ---- Cleanup ----
  const disposers = [];
  function dispose() {
    stop();
    disposers.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    document.removeEventListener('visibilitychange', onVis);
    renderer.domElement.removeEventListener('webglcontextlost', onLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
    ro.disconnect();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    THREE, scene, camera, renderer, isMobile, reduceMotion,
    addUpdater: (fn) => updaters.push(fn),
    onDispose: (fn) => disposers.push(fn),
    start, stop, dispose,
  };
}