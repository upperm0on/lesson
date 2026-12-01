// Shared 3D "stage": renderer, camera, orbit, lights, labels, picking,
// tweening and clean disposal. Every lab builds on this.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { token } from './theme.js';

export { THREE };
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};
export const col = (name) => new THREE.Color(token(name));

export function createStage(host, opts = {}) {
  const {
    camera = [0, 5, 12], target = [0, 0, 0], fov = 42, orbit = true,
    minDistance = 3, maxDistance = 45, autoRotate = false, pan = false, shadows = true, fitAspect = 1.6,
  } = opts;
  const camBase = new THREE.Vector3(...camera), camTarget = new THREE.Vector3(...target);

  host.classList.add('stage3d');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = 'stage-labels';
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 500);
  cam.position.set(...camera);

  let controls = null;
  if (orbit) {
    controls = new OrbitControls(cam, renderer.domElement);
    controls.target.set(...target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.enablePan = pan;
    controls.autoRotate = autoRotate && !reducedMotion;
    controls.autoRotateSpeed = 0.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.addEventListener('start', () => { controls.autoRotate = false; });
  } else cam.lookAt(...target);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8888aa, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(6, 14, 9);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // ── resize / visibility
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    labels.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    // keep the whole scene in frame on narrow canvases
    const k = Math.max(1, fitAspect / cam.aspect);
    cam.position.copy(camTarget).add(camBase.clone().sub(camTarget).multiplyScalar(k));
    if (controls) controls.maxDistance = Math.max(maxDistance, camBase.distanceTo(camTarget) * k * 1.3);
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);

  // ── picking
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const pickables = [];
  let hovered = null, downAt = null;
  const dom = renderer.domElement;
  function hit(e) {
    const r = dom.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    const hits = ray.intersectObjects(pickables.map((p) => p.obj), true);
    for (const hh of hits) {
      let o = hh.object;
      while (o && !o.userData.__pick) o = o.parent;
      if (o && o.visible) return o.userData.__pick;
    }
    return null;
  }
  const onDown = (e) => { downAt = [e.clientX, e.clientY]; };
  const onUp = (e) => {
    if (!downAt) return;
    const d = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (d > 6) return;
    const p = hit(e);
    if (p) p.onClick?.(p.obj, e); else stage.onEmptyClick?.();
  };
  const onMove = (e) => {
    const p = hit(e);
    dom.style.cursor = p ? 'pointer' : '';
    if (hovered !== p) { hovered?.onHover?.(false, hovered.obj); p?.onHover?.(true, p.obj); hovered = p; }
  };
  dom.addEventListener('pointerdown', onDown);
  dom.addEventListener('pointerup', onUp);
  dom.addEventListener('pointermove', onMove);

  // ── loop
  const tickers = new Set();
  const clock = new THREE.Clock();
  let raf = 0, disposed = false;
  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    const t = clock.elapsedTime;
    tickers.forEach((f) => f(dt, t));
    controls?.update();
    renderer.render(scene, cam);
    labels.render(scene, cam);
  }
  frame();

  const stage = {
    THREE, scene, camera: cam, renderer, controls, host, sun,
    onEmptyClick: null,
    tick(fn) { tickers.add(fn); return () => tickers.delete(fn); },
    pick(obj, onClick, onHover) {
      const p = { obj, onClick, onHover };
      obj.userData.__pick = p;
      pickables.push(p);
      return () => { const i = pickables.indexOf(p); if (i >= 0) pickables.splice(i, 1); };
    },
    unpickAll() { pickables.length = 0; },
    /** Animate k: 0→1 over ms. Resolves when done. */
    tween(ms, fn, ez = ease.out) {
      if (reducedMotion) ms = Math.min(ms, 120);
      return new Promise((res) => {
        let el = 0;
        const off = stage.tick((dt) => {
          el += dt * 1000;
          const k = Math.min(1, el / ms);
          fn(ez(k), k);
          if (k >= 1) { off(); res(); }
        });
      });
    },
    label(html, cls = '') {
      const div = document.createElement('div');
      div.className = `s-label ${cls}`;
      div.innerHTML = html;
      return new CSS2DObject(div);
    },
    mat(colorName, extra = {}) {
      return new THREE.MeshStandardMaterial({ color: col(colorName), roughness: 0.55, metalness: 0.05, ...extra });
    },
    ground(size = 40, y = 0) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity: 0.16 }));
      g.rotation.x = -Math.PI / 2; g.position.y = y; g.receiveShadow = true;
      scene.add(g);
      const grid = new THREE.GridHelper(size, size, col('scene-grid'), col('scene-grid'));
      grid.position.y = y + 0.001;
      grid.material.transparent = true; grid.material.opacity = 0.55;
      scene.add(grid);
      return { plane: g, grid };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointermove', onMove);
      controls?.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { mm.map?.dispose?.(); mm.dispose?.(); });
        if (o.isCSS2DObject) o.element.remove();
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
      host.innerHTML = '';
    },
  };
  return stage;
}

/** Canvas texture with wrapped text — used for sticky notes, slabs etc. */
export function textTexture(text, { w = 512, h = 512, bg = '#fff3b8', fg = '#15151c', font = '600 40px Inter, sans-serif', pad = 44, lh = 1.3 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = font; g.textBaseline = 'top';
  const size = parseInt(font.match(/(\d+)px/)[1], 10);
  const words = text.split(' '); let line = '', y = pad;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > w - pad * 2 && line) { g.fillText(line, pad, y); line = word; y += size * lh; }
    else line = test;
  }
  g.fillText(line, pad, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
