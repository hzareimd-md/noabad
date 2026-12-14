import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, addCollider, dust, driftDust,
  pointLight, keyLight, textPlane,
} from '../core/common.js';

const NOTES = [349.23, 440.0, 523.25, 659.25];
const TARGET = [1, 0, 2, 1];

function bellMesh(size = 1) {
  const g = new THREE.Group();
  const bronze = M(0x8a6b3a, { metal: 0.65, rough: 0.35, emissive: 0x120c04, ei: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * size, 0.34 * size, 0.5 * size, 12, 1, true), bronze);
  body.position.y = -0.25 * size;
  body.material.side = THREE.DoubleSide;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17 * size, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), bronze);
  cap.position.y = 0.0;
  const clap = new THREE.Mesh(new THREE.SphereGeometry(0.07 * size, 8, 8), M(0x4a4030));
  clap.position.y = -0.42 * size;
  g.add(body, cap, clap);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.userData.body = body;
  g.userData.clap = clap;
  return g;
}

export function createBells(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const bounds = { minX: -8.4, maxX: 8.4, minZ: -6.4, maxZ: 11 };

  const ground = plane(22, 22, Mtex(0x252a32, 0.06, [7, 7]), 0, 0, 0, -Math.PI / 2);
  group.add(ground);

  // دیوارهای شهر
  const wallMat = Mtex(0x343b46, 0.1, [5, 2]);
  group.add(box(22, 7, 0.7, wallMat, 0, 3.5, -9));
  group.add(box(0.7, 7, 22, wallMat, -8.8, 3.5, 0));
  group.add(box(0.7, 7, 22, wallMat, 8.8, 3.5, 0));

  // برج زنگ
  const tower = new THREE.Group();
  tower.position.set(0, 0, -5.5);
  const stone = Mtex(0x4a4a52, 0.12, [2, 3]);
  tower.add(box(5.4, 0.5, 3.4, stone, 0, 0.25, 0));
  tower.add(box(0.6, 5.6, 0.6, stone, -2.4, 2.8, 0));
  tower.add(box(0.6, 5.6, 0.6, stone, 2.4, 2.8, 0));
  tower.add(box(5.6, 0.5, 0.7, stone, 0, 5.5, 0));
  tower.add(box(0.7, 0.7, 3.0, stone, -2.4, 3.6, 0));
  tower.add(box(0.7, 0.7, 3.0, stone, 2.4, 3.6, 0));
  group.add(tower);
  addCollider(colliders, 0, -5.5, 5.4, 3.4);

  // زنگ‌ها
  const bells = [];
  NOTES.forEach((f, i) => {
    const bg = new THREE.Group();
    const x = -2.4 + i * 1.2;
    bg.position.set(x, 3.4, -5.2);
    const rope = cyl(0.025, 0.025, 0.5, 5, M(0x4a4030), 0, 0.4, 0);
    bg.add(rope);
    const b = bellMesh(1.45 + (i % 2) * 0.18);
    b.position.y = 1.45;
    bg.add(b);
    bg.userData.bell = b;
    // لنگر تعامل روی زمین (زنگ‌ها بالای سر آوا هستند)
    const anchor = new THREE.Object3D();
    anchor.position.set(x, 1.1, -3.9);
    group.add(anchor);
    bg.userData.anchor = anchor;
    bg.userData.swing = 0;
    bg.userData.freq = f;
    group.add(bg);
    bells.push(bg);
  });

  /* ---------- گرامافون ---------- */
  const gramo = new THREE.Group();
  gramo.position.set(-4.6, 0, 2.2);
  gramo.add(box(0.7, 0.22, 0.55, M(0x5a4432), 0, 0.72, 0));
  gramo.add(box(0.55, 0.6, 0.42, M(0x4a3a2c), 0, 0.3, 0));
  gramo.add(cyl(0.05, 0.05, 0.6, 6, M(0x2f2a24), 0, 0.95, -0.1));
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 0.55, 12, 1, true), M(0xb08a4a, { metal: 0.5, rough: 0.4, side: THREE.DoubleSide }));
  horn.position.set(0, 1.2, 0.1);
  horn.rotation.x = -0.7;
  gramo.add(horn);
  gramo.add(cyl(0.2, 0.2, 0.02, 16, M(0x1d1a16), 0, 0.84, 0));
  addCollider(colliders, -4.6, 2.2, 0.8, 0.7);
  group.add(gramo);

  /* ---------- نور و مه ---------- */
  const key = keyLight(0x9ab2d6, 2.2);
  key.position.set(4, 13, 8);
  group.add(key);
  group.add(pointLight(0x8aa6cc, 22, 30, 0, 10, 0));
  const lamp = pointLight(0xffc27a, 14, 14, 0, 4.2, -4.6);
  group.add(lamp);

  const motes = dust(150, 16, 0xa8bcd8, 0.05);
  motes.position.y = 0.3;
  group.add(motes);

  /* ---------- وضعیت ---------- */
  const inputSeq = [];
  let done = false;
  let playing = false;

  const st = () => ctx.state();

  function ring(i, vol = 0.2) {
    const b = bells[i];
    audio.bell(b.userData.freq, vol);
    b.userData.swing = 1;
  }

  function playMotif() {
    if (playing) return;
    playing = true;
    audio.noiseHit({ dur: 0.5, freq: 1400, q: 1.2, vol: 0.03 });
    ui.subtitle('گرامافون چهار ضربه را پخش می‌کند. دو تا پایین، یکی بالا، یکی پایین‌تر.', 4600);
    TARGET.forEach((n, k) => {
      later(() => ring(n, 0.24), 700 + k * 780);
    });
    later(() => {
      playing = false;
      ui.objective('همان چهار ضربه را روی زنگ‌ها بزن.');
    }, 700 + TARGET.length * 780 + 400);
  }

  bells.forEach((bg, i) => {
    ctx.interact.add({
      object: bg.userData.anchor,
      radius: 2.4,
      label: `زنگ ${i + 1}`,
      enabled: () => !done,
      onUse() {
        ring(i);
        if (inputSeq.length >= TARGET.length) return;
        inputSeq.push(i);
        const idx = inputSeq.length - 1;
        if (inputSeq[idx] !== TARGET[idx]) {
          audio.chimeDown();
          ui.showToast('اشتباه بود. از اول.');
          inputSeq.length = 0;
          return;
        }
        ui.showToast(`درست — ${inputSeq.length} از ${TARGET.length}`);
        if (inputSeq.length === TARGET.length) win();
      },
    });
  });

  ctx.interact.add({
    object: gramo,
    radius: 2.6,
    label: 'پخش دوباره‌ی نوا',
    enabled: () => !done,
    onUse: playMotif,
  });

  function win() {
    done = true;
    audio.chimeUp();
    audio.setMood('warm');
    ui.fragments(2);
    ui.card('زنگ‌های شهر', 'شهر صدایش را پیدا کرد');
    ui.objective('صدای او را دنبال کن.');
    ui.warmth(0.6);
    later(() => {
      ui.subtitle('«آوا… سایه از ما نیست. از چیزی‌ست که قایمش کردیم.»', 6500);
      st().flags.bells = true;
      ctx.save();
    }, 1200);
    later(() => ctx.next(), 9000);
  }

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0, z: 8.5, yaw: Math.PI },
    objective: 'ترتیب زنگ‌ها را پیدا کن.',
    mood: 'shadow',
    fragments: 1,
    fogDensity: 0.03,
    fogColor: 0x101826,
    bg: 0x0a0f18,
    start() {
      delete ctx.state().flags.bells;
      ui.subtitle('برج زنگ‌های شهر. چهار زنگ، چهار صدا.', 4200);
      later(playMotif, 2600);
    },
    update(dt, t) {
      driftDust(motes, dt, t);
      bells.forEach((b, i) => {
        b.userData.swing *= Math.exp(-2.2 * dt);
        b.rotation.z = Math.sin(t * 14 + i) * 0.09 * b.userData.swing;
        b.userData.bell.rotation.z = Math.sin(t * 16 + i) * 0.05 * b.userData.swing;
      });
      lamp.intensity = 13 + Math.sin(t * 3) * 1.2;
    },
    dispose() {
      timers.forEach(clearTimeout);
      ui.warmth(0);
    },
  };
}
