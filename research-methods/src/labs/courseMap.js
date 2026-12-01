// Home hero: the course as a rising spiral of modules.
import { createStage, THREE, col, reducedMotion } from '../core/stage3d.js';
import { CONFIG } from '../config.js';
import { MODULES } from '../data/course.js';
import { esc } from '../ui/format.js';

export function mount(host, { scores, current }) {
  const H = 5.6, dy = H / Math.max(1, MODULES.length - 1), da = 6.6 / Math.max(1, MODULES.length - 1);
  const S = createStage(host, { camera: [0, 5.5, 15], target: [0, H / 2, 0], autoRotate: true, minDistance: 7, maxDistance: 22, shadows: false, fitAspect: 1 });
  const pts = MODULES.map((m, i) => {
    const a = i * da - 1.2, r = 4.1;
    return new THREE.Vector3(Math.cos(a) * r, i * dy, Math.sin(a) * r);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  S.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.05, 8), new THREE.MeshStandardMaterial({ color: col('line'), roughness: 0.9 })));

  const orbs = MODULES.map((m, i) => {
    const part = CONFIG.parts.find((p) => p.id === m.part);
    const c = col(part.color);
    const done = scores[i] >= 0.999;
    const g = new THREE.Group();
    g.position.copy(pts[i]);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 40, 24),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.1, emissive: c, emissiveIntensity: done ? 0.55 : 0.08, transparent: !done && scores[i] === 0, opacity: done || scores[i] > 0 ? 1 : 0.85 }));
    g.add(ball);
    // progress halo
    if (scores[i] > 0) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 8, 64, Math.PI * 2 * scores[i]), new THREE.MeshBasicMaterial({ color: c }));
      halo.rotation.x = Math.PI / 2; g.add(halo);
    }
    if (i === current) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: col('hot'), transparent: true }));
      g.add(ring);
      S.tick((dt, t) => { ring.lookAt(S.camera.position); const k = (t * 0.8) % 1; ring.scale.setScalar(1 + k * 0.5); ring.material.opacity = 1 - k; });
    }
    const lab = S.label(`<span class="map-n">${m.n}</span><span class="map-t">${esc(m.title)}</span>`, 'map-label');
    lab.position.set(0, 0.85, 0);
    lab.element.classList.toggle('show', i === current);
    g.add(lab);
    S.scene.add(g);
    S.pick(g, () => { location.hash = `#/m/${m.id}`; }, (on) => {
      lab.element.classList.toggle('show', on || i === current);
      S.tween(200, (k) => ball.scale.setScalar(on ? 1 + 0.25 * k : 1.25 - 0.25 * k));
    });
    return { g, ball, phase: i };
  });

  if (!reducedMotion) S.tick((dt, t) => orbs.forEach((o) => { o.ball.position.y = Math.sin(t * 1.4 + o.phase) * 0.06; }));
  return S;
}
