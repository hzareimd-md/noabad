import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, makeRoom, addCollider,
  dust, driftDust, pointLight, keyLight, makeDoor, canvasTexture,
} from '../core/common.js';

/* ---------- بافت عکس پاره ---------- */
function tornPhoto() {
  return canvasTexture(256, 220, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#6a6050';
    g.beginPath();
    g.moveTo(10, 10);
    g.lineTo(W - 10, 6);
    g.lineTo(W - 34, 110);
    g.lineTo(W - 12, H - 12);
    g.lineTo(20, H - 20);
    g.closePath();
    g.fill();
    g.fillStyle = '#3a352c';
    g.beginPath();
    g.ellipse(88, 96, 26, 32, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(220,212,196,.8)';
    g.beginPath();
    g.ellipse(158, 108, 16, 20, 0, 0, 7);
    g.fill();
  });
}

export function createForgotten(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const room = makeRoom({ w: 11, d: 9, h: 3.6, floor: 0x2a2d33, wall: 0x373a42, ceil: 0x1d2026 });
  group.add(room.group);
  colliders.push(...room.colliders);
  const bounds = room.bounds;

  /* ---------- نورهای پایه ---------- */
  const key = keyLight(0x9db0cc, 2.1);
  key.position.set(5, 11, 6);
  group.add(key);

  /* ---------- نسخه‌ی سرد (حال) ---------- */
  const cold = new THREE.Group();
  const coldLight = pointLight(0x7f96b8, 36, 20, 0, 3.2, 0);
  cold.add(coldLight);
  // پنجره‌ی نورماه
  const winFrame = box(0.16, 1.9, 1.5, M(0x3a3d44), -5.4, 1.95, 0.7);
  cold.add(winFrame);
  const winGlass = plane(1.3, 1.7, M(0x9db8dc, { emissive: 0x7e9cc4, ei: 1.1, rough: 0.3 }), -5.31, 1.95, 0.7, 0, Math.PI / 2);
  cold.add(winGlass);
  cold.add(box(0.04, 1.7, 0.08, M(0x2e3138), -5.3, 1.95, 0.7));
  cold.add(box(0.05, 0.06, 1.3, M(0x2e3138), -5.3, 1.95, 0.7));
  const winLight = pointLight(0x9db8dc, 14, 10, -4.2, 2.0, 0.7);
  cold.add(winLight);

  const dustCold = dust(160, 9, 0xa8b8cc, 0.055);
  dustCold.position.y = 0.2;
  cold.add(dustCold);

  // صندلی شکسته
  const broken = new THREE.Group();
  broken.position.set(-2.6, 0, -1.2);
  broken.rotation.z = 0.35;
  const w1 = Mtex(0x53402e, 0.16, [1, 1]);
  broken.add(box(0.5, 0.06, 0.48, w1, 0, 0.45, 0));
  broken.add(box(0.5, 0.6, 0.05, w1, 0, 0.76, -0.22));
  broken.add(box(0.05, 0.45, 0.05, w1, -0.2, 0.22, 0.19));
  broken.add(box(0.05, 0.45, 0.05, w1, 0.2, 0.22, 0.19));
  addCollider(colliders, -2.6, -1.2, 0.55, 0.55);
  cold.add(broken);

  // میز واژگون
  const tipped = new THREE.Group();
  tipped.position.set(2.4, 0, -2.4);
  tipped.rotation.z = Math.PI / 2;
  tipped.add(box(1.6, 0.07, 0.9, w1, 0, 0.7, 0));
  [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([x, z]) => tipped.add(box(0.07, 0.7, 0.07, w1, x, 0.35, z)));
  addCollider(colliders, 2.4, -2.4, 0.95, 1.65);
  cold.add(tipped);

  // عکس پاره روی زمین
  const photo = new THREE.Group();
  photo.position.set(2.9, 0.015, -0.35);
  photo.rotation.set(-Math.PI / 2, 0, 0.9);
  const pm = new THREE.MeshBasicMaterial({ map: tornPhoto(), transparent: true, side: THREE.DoubleSide });
  photo.add(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.44), pm));

  // جای خالی چمدان روی زمین (لکه)
  cold.add(plane(1.0, 0.7, M(0x20232a, { transparent: true, opacity: 0.6 }), -3.4, 0.011, -2.6, -Math.PI / 2));

  group.add(cold);

  /* ---------- نسخه‌ی گرم (گذشته) ---------- */
  const warm = new THREE.Group();
  warm.visible = false;
  const warmLight = pointLight(0xffc078, 30, 18, 0, 3.0, 0);
  warm.add(warmLight);
  const warmFill = pointLight(0xffa860, 14, 12, -3, 1.8, 1.5);
  warm.add(warmFill);
  const dustWarm = dust(200, 9, 0xffd9a0, 0.05);
  dustWarm.position.y = 0.2;
  warm.add(dustWarm);

  // میز چیده‌شده
  const table = new THREE.Group();
  table.position.set(0, 0, -1.6);
  const w2 = Mtex(0x6a5138, 0.12, [2, 1]);
  table.add(box(2.0, 0.08, 1.0, w2, 0, 0.76, 0));
  [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]].forEach(([x, z]) => table.add(box(0.08, 0.76, 0.08, w2, x, 0.38, z)));
  table.add(cyl(0.16, 0.14, 0.03, 14, M(0xd9d3c4, { flat: false }), -0.4, 0.815, 0));
  table.add(cyl(0.16, 0.14, 0.03, 14, M(0xd9d3c4, { flat: false }), 0.4, 0.815, 0));
  addCollider(colliders, 0, -1.6, 2.05, 1.05);
  warm.add(table);

  // چمدان باز
  const suitcase = new THREE.Group();
  suitcase.position.set(-3.3, 0, -2.4);
  const caseMat = M(0x6a4a32);
  suitcase.add(box(1.1, 0.28, 0.72, caseMat, 0, 0.15, 0));
  const lid = box(1.1, 0.24, 0.72, M(0x74513a), 0, 0.34, -0.34);
  lid.rotation.x = -0.5;
  suitcase.add(lid);
  suitcase.add(box(0.9, 0.1, 0.5, M(0x8a7a5e), 0, 0.26, 0.05));
  suitcase.add(box(0.2, 0.06, 0.4, M(0x9a6a4a), -0.2, 0.32, 0.05));
  addCollider(colliders, -3.3, -2.4, 1.15, 0.8);
  warm.add(suitcase);

  // نامه روی میز
  const letter = new THREE.Group();
  letter.position.set(0.15, 0.83, -1.5);
  letter.rotation.y = 0.2;
  letter.add(box(0.34, 0.015, 0.45, M(0xe0d7c0), 0, 0, 0));
  warm.add(letter);

  // صندلی‌ها
  [[-1.35, -1.6], [1.35, -1.6]].forEach(([x, z]) => {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    c.add(box(0.48, 0.06, 0.46, w2, 0, 0.45, 0));
    c.add(box(0.48, 0.58, 0.05, w2, 0, 0.74, -0.2));
    warm.add(c);
  });

  // دیوار گرم‌تر: کاغذ دیواری
  const paperStrip = box(11, 1.6, 0.02, M(0x5c4a3a, { transparent: true, opacity: 0.5 }), 0, 1.2, -4.42);
  warm.add(paperStrip);

  group.add(warm);

  /* ---------- وضعیت ---------- */
  let past = false;
  let ready = false;
  let flashT = 0;
  const found = { photo: false, letter: false, suitcase: false };

  const st = () => ctx.state();

  function setPast(v, silent = false) {
    if (past === v) return;
    past = v;
    cold.visible = !v;
    warm.visible = v;
    key.intensity = v ? 0.4 : 1.0;
    audio.setMood(v ? 'warm' : 'cold');
    audio.noiseHit({ dur: 0.5, freq: v ? 900 : 400, q: 0.8, vol: 0.05 });
    ui.warmth(v ? 0.6 : 0.05);
    flashT = 0.6;
    if (!silent) {
      ui.subtitle(v ? 'پا که از آستانه می‌گذرد، اتاق گرم می‌شود. بوی نان.' : 'برمی‌گردی. اتاق دوباره سرد است. خاک.', 3600);
    }
  }

  function check() {
    if (!found.photo || !found.letter || !found.suitcase || ready) return;
    ready = true;
    audio.chimeUp();
    ui.card('خانه‌ی فراموش‌شده', 'او خودش پنهان کرده بود');
    ui.objective('بیرون برو.');
    ui.fragments(3);
    later(() => ui.subtitle('آوا می‌فهمد بخشی از ماجرا را خودش از خودش پنهان کرده بود: چمدانی که برای رفتن بسته شده بود، و نامه‌ای که هرگز پست نشد.', 8000), 1400);
    later(() => {
      st().flags.forgotten = true;
      ctx.save();
    }, 4000);
    later(() => doorLight.intensity = 3.4, 5000);
    later(() => ctx.next(), 11000);
  }

  /* ---------- تعامل‌ها ---------- */
  ctx.interact.add({
    object: photo,
    radius: 2.1,
    label: 'عکس پاره',
    once: true,
    onUse() {
      audio.paper();
      found.photo = true;
      ui.subtitle('نیمی از عکس. آوا کامل است. نیمه‌ی دیگر — همان‌جایی که او ایستاده بود — پاره شده.', 6000);
      ui.fragments(1);
      check();
    },
  });

  ctx.interact.add({
    object: letter,
    radius: 2.0,
    label: 'خواندن نامه',
    once: true,
    onUse() {
      audio.paper();
      found.letter = true;
      ui.subtitle('«آوا، اگر من نرفتم، تو برو. شهر ما را فراموش می‌کند، ولی تو نباید فراموش کنی که ما دو نفر بودیم.»', 7000);
      ui.fragments(2);
      check();
    },
  });

  ctx.interact.add({
    object: suitcase,
    radius: 2.2,
    label: 'چمدان',
    once: true,
    onUse() {
      found.suitcase = true;
      ui.subtitle('چمدانِ نیمه‌بسته. لباس‌های کوچک. او می‌خواست برود — و آوا جلویش را گرفته بود.', 6500);
      ui.fragments(3);
      check();
    },
  });

  /* ---------- در ---------- */
    const door = makeDoor({ w: 1.2, h: 2.3, color: 0x5c4833 });
  door.position.set(0, 0, 4.39);
  door.rotation.y = Math.PI;
  group.add(door);
  const doorLight = pointLight(0xffb060, 0.3, 6, 0, 2.0, 4.1);
  group.add(doorLight);

  ctx.interact.add({
    object: door,
    radius: 2.4,
    label: 'بیرون رفتن',
    enabled: () => ready,
    onUse() {
      ctx.next();
    },
  });

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0, z: 0.6, yaw: Math.PI },
    objective: 'در این خانه چه چیزی را پنهان کرده بودی؟',
    mood: 'cold',
    fragments: 0,
    fogDensity: 0.028,
    fogColor: 0x0e131b,
    bg: 0x080b11,
    start() {
      delete ctx.state().flags.forgotten;
      ctx.player.camDist = 3.4;
      ui.subtitle('خانه‌ی خانوادگی. همان‌جا که بزرگ شدی — یا چیزی شبیه آن.', 5000);
      later(() => ui.subtitle('از آستانه که بگذری، اتاق سال‌های قبل را نشان می‌دهد.', 5000), 5200);
    },
    update(dt, t) {
      driftDust(cold.visible ? dustCold : dustWarm, dt, t);
      const z = ctx.player.pos.z;
      if (!past && z < -1.0) setPast(true);
      else if (past && z > 1.0) setPast(false);
      if (flashT > 0) flashT = Math.max(0, flashT - dt);
      warmLight.intensity = 30 + Math.sin(t * 2.2) * 1.2;
    },
    dispose() {
      timers.forEach(clearTimeout);
      ctx.player.camDist = 4.4;
      ui.warmth(0);
    },
  };
}
