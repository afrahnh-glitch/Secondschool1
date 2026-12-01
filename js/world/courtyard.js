// الساحة المدرسية الخارجية: ممرات، نافورة، مسطحات خضراء، جلسات، إنارة، شاشات، وأفق المدينة
import * as THREE from 'three';
import { boxGeo, rbox, mapRect, mapLabels } from './kit.js';
import { tree, bench, lamp, umbrellaSet, plant } from './props.js';
import { screenMesh } from './school.js';

export function buildCourtyard(world) {
  const { scene, B, C, M, slab, strip, wall } = world;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const X0 = -24, X1 = 24, Z0 = -40, Z1 = -2;

  slab(X0, X1, Z0, Z1, -0.02, 0.02, M.paver, { cast: false });
  mapRect(X0, X1, Z0, Z1, '#3a4466');

  // الممر الرئيسي المضيء من باب المبنى إلى المقصف مباشرة
  slab(-2.2, 2.2, -24, Z1, 0.0, 0.03, M.path, { cast: false });
  for (const s of [-1, 1]) strip(s * 2.25 - 0.04, s * 2.25 + 0.04, -22.5, Z1 - 0.3, 0.035, M.stripCyan, 0.02);
  for (let z = -4; z > -23; z -= 2.5) B.add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), M.stripViolet, V(0, 0.035, z), null, null, { cast: false });
  mapRect(-2.2, 2.2, -24, Z1, '#8fa3d8');

  // المسطحات الخضراء بحواف لؤلؤية
  const lawn = (a, b, c, d) => {
    slab(a, b, c, d, 0.0, 0.06, M.grass, { cast: false });
    B.add(boxGeo(b - a + 0.3, 0.16, 0.15), M.pearl, V((a + b) / 2, 0.08, c)); B.add(boxGeo(b - a + 0.3, 0.16, 0.15), M.pearl, V((a + b) / 2, 0.08, d));
    B.add(boxGeo(0.15, 0.16, d - c), M.pearl, V(a, 0.08, (c + d) / 2)); B.add(boxGeo(0.15, 0.16, d - c), M.pearl, V(b, 0.08, (c + d) / 2));
    mapRect(a, b, c, d, '#3f7a4a');
  };
  lawn(-22.5, -6, -38.5, -17); lawn(5.5, 22.5, -14, -3.5); lawn(-22.5, -16, -15, -3.5);
  for (const [x, z, s] of [[-18, -21, 1.15], [-12, -29, 1.25], [-20, -33, 1.0], [-9.5, -36.5, 0.95], [-15, -36, 0.9], [-19.5, -7, 1.1], [12, -6.5, 1.2], [19, -11, 1.05], [8, -11.5, 0.9], [20.5, -5, 0.85]]) tree(world, x, z, s);
  for (const [x, z] of [[-8, -20], [-7.5, -26], [-14, -18.5]]) plant(world, x, 0.06, z, 0.7);

  // النافورة المستقبلية
  const fx = -11, fz = -10.5;
  const basinPts = [[0, 0], [2.9, 0], [2.95, 0.55], [2.75, 0.6], [2.7, 0.2], [0, 0.2]].map(p => new THREE.Vector2(p[0], p[1]));
  B.add(new THREE.LatheGeometry(basinPts, 64), M.pearl, V(fx, 0, fz));
  B.add(new THREE.TorusGeometry(2.85, 0.03, 8, 96), M.stripCyan, V(fx, 0.6, fz), new THREE.Euler(Math.PI / 2, 0, 0), null, { cast: false });
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), M.water);
  water.rotation.x = -Math.PI / 2; water.position.set(fx, 0.45, fz); scene.add(water);
  B.add(new THREE.CylinderGeometry(0.35, 0.5, 1.2, 32), M.silver, V(fx, 0.6, fz));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 16, 80), M.stripCyan);
  halo.position.set(fx, 2.0, fz); scene.add(halo);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 12, 64), M.stripViolet);
  halo2.position.set(fx, 2.0, fz); scene.add(halo2);
  // قطرات الماء (جزيئات)
  const N = 360, jets = new Float32Array(N * 3), life = new Float32Array(N);
  for (let i = 0; i < N; i++) life[i] = Math.random();
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(jets, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xd8f6ff, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(pts);
  world.anim.push((t, dt) => {
    halo.rotation.y = t * 0.6; halo2.rotation.x = t * 0.9; halo.position.y = 2.0 + Math.sin(t) * 0.08;
    for (let i = 0; i < N; i++) {
      life[i] += dt * 0.55; if (life[i] > 1) life[i] -= 1;
      const a = (i / N) * Math.PI * 2 * 7, L = life[i];
      const rr = 0.35 + L * 1.8;
      jets[i * 3] = fx + Math.cos(a) * rr; jets[i * 3 + 2] = fz + Math.sin(a) * rr;
      jets[i * 3 + 1] = 1.25 + L * 2.4 - L * L * 3.1;
    }
    pg.attributes.position.needsUpdate = true;
    water.material.color.setHSL(0.55, 0.7, 0.62 + Math.sin(t * 2) * 0.02);
  });
  C.add(fx - 2.9, fx + 2.9, fz - 2.9, fz + 2.9, 0, 0.7);
  mapRect(fx - 2.9, fx + 2.9, fz - 2.9, fz + 2.9, '#5fc8f0');
  mapLabels.push({ x: fx, z: fz, t: 'النافورة' });

  // مقاعد وإنارة على جانبي الممر
  for (const s of [-1, 1]) {
    bench(world, s * 3.5, -8, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    bench(world, s * 3.5, -15.5, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const z of [-4.5, -11.8, -19]) lamp(world, s * 2.9, z);
  }

  // جلسات خارجية بمظلات قرب المقصف
  umbrellaSet(world, 11, -19.5, M.fabricViolet); umbrellaSet(world, 17, -24, M.fabricWhite);
  umbrellaSet(world, 11, -28, M.fabricWhite); umbrellaSet(world, 17.5, -32.5, M.fabricViolet);
  mapLabels.push({ x: 14, z: -26, t: 'الجلسات' });

  // شاشة الساحة الرقمية
  const tot = screenMesh(world, 3.2, 1.9, 'yard');
  tot.position.set(6.4, 2.35, -4.2); tot.rotation.y = -0.35; scene.add(tot);
  B.add(rbox(0.25, 1.4, 0.25, 0.05), M.silver, V(6.4, 0.7, -4.35));
  C.add(5.9, 6.9, -4.7, -3.9, 0, 3.3);

  // أسوار الساحة بتصميم حديث
  const fence = (x1, z1, x2, z2) => {
    wall(x1, z1, x2, z2, 2.8, 0.35, M.pearl);
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const inward = alongX ? (z1 > -20 ? -1 : 1) : (x1 > 0 ? -1 : 1);
    if (alongX) strip(Math.min(x1, x2), Math.max(x1, x2), z1 + inward * 0.18, z1 + inward * 0.2, 2.2, M.stripCyan, 0.05);
    else strip(x1 + inward * 0.18, x1 + inward * 0.2, Math.min(z1, z2), Math.max(z1, z2), 2.2, M.stripCyan, 0.05);
    const len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    for (let d = 1; d < len; d += 1.6) {
      const p = alongX ? V(Math.min(x1, x2) + d, 1.3, z1 + inward * 0.2) : V(x1 + inward * 0.2, 1.3, Math.min(z1, z2) + d);
      B.add(boxGeo(alongX ? 0.06 : 0.08, 1.6, alongX ? 0.08 : 0.06), M.silver, p);
    }
  };
  fence(X0, Z0, X1, Z0); fence(X0, Z0, X0, Z1); fence(X1, Z0, X1, Z1);
  wall(-24, Z1, -16, Z1, 2.8, 0.35, M.pearl); wall(16, Z1, 24, Z1, 2.8, 0.35, M.pearl);
  // أشجار خلف الأسوار لإحساس العمق
  for (let x = -30; x <= 30; x += 5.5) tree(world, x + (x % 3), -44 - Math.abs(x % 4), 1.3, { collide: false });
  for (let z = -6; z > -42; z -= 6) { tree(world, -28, z, 1.2, { collide: false }); tree(world, 28, z - 2, 1.25, { collide: false }); }

  // أفق مدينة المستقبل
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x9fb2d6, roughness: 0.12, metalness: 0.8, envMapIntensity: 1.4 });
  const towerMat2 = new THREE.MeshStandardMaterial({ color: 0xd7dcef, roughness: 0.3, metalness: 0.5 });
  const sk = [[-60, -95, 9, 55], [-42, -110, 12, 80], [-20, -120, 10, 46], [8, -115, 14, 92], [30, -100, 9, 60], [52, -112, 13, 72], [72, -80, 8, 40], [-78, -70, 10, 50], [85, -40, 10, 35], [-88, -20, 9, 42], [60, 70, 10, 48], [-55, 80, 12, 58], [0, 95, 16, 36]];
  sk.forEach(([x, z, w, h], i) => {
    B.add(rbox(w, h, w, 1.2), i % 2 ? towerMat : towerMat2, V(x, h / 2, z), null, null, { cast: false, receive: false });
    B.add(boxGeo(w + 0.2, 0.3, w + 0.2), M.stripCyan, V(x, h * 0.8, z), null, null, { cast: false, receive: false });
  });
}
