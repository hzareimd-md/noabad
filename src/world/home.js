import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, makeRoom, addCollider, makeDoor,
  dust, driftDust, pointLight, keyLight, canvasTexture, textPlane,
} from '../core/common.js';

/* ---------- بافت عکس خانوادگی ---------- */
function person(g, x, y, s) {
  g.fillStyle = '#4b453b';
  g.beginPath();
  g.moveTo(x - 58 * s, y + 74 * s);
  g.quadraticCurveTo(x - 50 * s, y + 2 * s, x, y - 4 * s);
  g.quadraticCurveTo(x + 50 * s, y + 2 * s, x + 58 * s, y + 74 * s);
  g.closePath();
  g.fill();
  g.fillStyle = '#71695a';
  g.beginPath();
  g.arc(x, y - 32 * s, 27 * s, 0, 7);
  g.fill();
}

function photoTexture() {
  return canvasTexture(512, 400, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#6a6051');
    grd.addColorStop(1, '#37322b');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = `rgba(20,16,10,${Math.random() * 0.06})`;
      g.beginPath();
      g.arc(Math.random() * W, Math.random() * H, Math.random() * 45 + 10, 0, 7);
      g.fill();
    }
    person(g, 196, 262, 1.0);
    person(g, 332, 296, 0.74);
    // جای پاک‌شده‌ی صورت
    g.fillStyle = 'rgba(227,220,204,.95)';
    g.beginPath();
    g.ellipse(333, 256, 27, 33, -0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(198,190,172,.55)';
    g.beginPath();
    g.ellipse(342, 241, 23, 19, 0.2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(238,233,222,.35)';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(306 + i * 10, 224);
      g.lineTo(296 + i * 10, 288);
      g.stroke();
    }
  });
}

/* ---------- بافت قالیچه ---------- */
function rugTexture() {
  return canvasTexture(512, 384, (g, W, H) => {
    g.fillStyle = '#57352f';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#8a6845';
    g.lineWidth = 16;
    g.strokeRect(20, 20, W - 40, H - 40);
    g.strokeStyle = '#3b2420';
    g.lineWidth = 7;
    g.strokeRect(44, 44, W - 88, H - 88);
    g.strokeStyle = '#7d5c3d';
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const cx = 96 + i * 80;
      g.beginPath();
      g.moveTo(cx, 150);
      g.lineTo(cx + 34, 192);
      g.lineTo(cx, 234);
      g.lineTo(cx - 34, 192);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(cx, 192, 11, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * W, Math.random() * H, 3, 3);
    }
  });
}

export function createHome(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const room = makeRoom({ w: 12, d: 10, h: 3.6, floor: 0x2c313a, wall: 0x3a4250, ceil: 0x1e222a });
  group.add(room.group);
  colliders.push(...room.colliders);
  const bounds = room.bounds;

  /* ---------- نور ---------- */
  const key = keyLight(0xb6cdee, 1.6);
  key.position.set(5, 9, 6);
  group.add(key);
  const winLight = pointLight(0x9ec2ec, 9, 10, -3.2, 2.3, 0.4);
  group.add(winLight);
  const lampLight = pointLight(0xffc78a, 7, 7, 0.2, 3.0, -0.7);
  group.add(lampLight);

  // لامپ آویز
  const lamp = new THREE.Group();
  lamp.add(cyl(0.02, 0.02, 0.55, 6, M(0x2a2a2a), 0, 0.27, 0));
  const shade = cyl(0.02, 0.2, 0.18, 8, M(0x5a4a34, { side: THREE.DoubleSide }), 0, 0, 0);
  lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), M(0xffd9a0, { emissive: 0xffb85c, ei: 2 }));
  bulb.position.y = -0.03;
  lamp.add(bulb);
  lamp.position.set(0.2, 3.05, -0.7);
  group.add(lamp);

  /* ---------- پنجره ---------- */
  const win = new THREE.Group();
  const winMat = M(0x1e2b3d, { emissive: 0x35506e, ei: 0.65, rough: 0.4 });
  win.add(plane(2.1, 1.55, winMat, 0, 0, 0));
  const wf = M(0x3a3026);
  win.add(box(0.07, 1.7, 0.08, wf, -1.08, 0, 0.05));
  win.add(box(0.07, 1.7, 0.08, wf, 1.08, 0, 0.05));
  win.add(box(2.24, 0.07, 0.08, wf, 0, 0.82, 0.05));
  win.add(box(2.24, 0.07, 0.08, wf, 0, -0.82, 0.05));
  win.add(box(0.05, 1.6, 0.05, wf, 0, 0, 0.06));
  win.position.set(-5.9, 1.95, 0.2);
  win.rotation.y = Math.PI / 2;
  group.add(win);

  /* ---------- میز و صندلی ---------- */
  const wood = Mtex(0x5b4632, 0.14, [2, 2]);
  const table = new THREE.Group();
  table.position.set(0, 0, -0.7);
  table.add(box(1.9, 0.08, 0.98, wood, 0, 0.77, 0));
  [
    [-0.82, -0.4], [0.82, -0.4], [-0.82, 0.4], [0.82, 0.4],
  ].forEach(([x, z]) => table.add(box(0.09, 0.76, 0.09, wood, x, 0.38, z)));
  addCollider(colliders, 0, -0.7, 1.95, 1.0);
  group.add(table);

  // بشقاب‌ها و لیوان‌ها
  const plateM = M(0xd9d3c4, { rough: 0.55, flat: false });
  [-0.36, 0.38].forEach((x) => {
    table.add(cyl(0.17, 0.14, 0.025, 14, plateM, x, 0.81, 0.02));
    table.add(cyl(0.055, 0.045, 0.1, 10, M(0xbfc6cc, { rough: 0.4, flat: false }), x, 0.85, -0.26));
  });
  // قوری
  const pot = new THREE.Group();
  pot.add(cyl(0.1, 0.12, 0.22, 10, M(0x8a5b3a), 0, 0.11, 0));
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(0x6d452c));
  lid.position.y = 0.22;
  pot.add(lid);
  pot.position.set(0.02, 0.81, -0.28);
  table.add(pot);

  // صندلی‌ها
  function chair(x, z, rot = 0) {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = rot;
    c.add(box(0.5, 0.06, 0.48, wood, 0, 0.45, 0));
    c.add(box(0.5, 0.62, 0.05, wood, 0, 0.76, -0.22));
    [
      [-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19],
    ].forEach(([dx, dz]) => c.add(box(0.05, 0.45, 0.05, wood, dx, 0.22, dz)));
    group.add(c);
    addCollider(colliders, x, z, 0.56, 0.54);
    return c;
  }
  const chairAva = chair(-1.35, -0.7, Math.PI / 2);
  const chairEmpty = chair(1.35, -0.7, -Math.PI / 2);

  /* ---------- عکس خانوادگی ---------- */
  const photo = new THREE.Group();
  photo.position.set(-1.8, 1.86, -4.86);
  photo.add(box(1.16, 0.9, 0.08, M(0x4a3b29), 0, 0, 0));
  const photoImg = plane(1.02, 0.76, new THREE.MeshBasicMaterial({ map: photoTexture(), toneMapped: true }), 0, 0, 0.045);
  photo.add(photoImg);
  group.add(photo);

  /* ---------- قفسه و دستبند ---------- */
  const shelf = new THREE.Group();
  shelf.position.set(-5.05, 0, 1.9);
  shelf.add(box(1.5, 0.07, 0.55, wood, 0, 0.92, 0));
  [[-0.62, -0.18], [0.62, -0.18], [-0.62, 0.18], [0.62, 0.18]].forEach(([x, z]) =>
    shelf.add(box(0.07, 0.92, 0.07, wood, x, 0.46, z)),
  );
  addCollider(colliders, -5.05, 1.9, 1.55, 0.6);
  group.add(shelf);

  const bracelet = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.026, 8, 18),
    M(0xe4b455, { emissive: 0x8a5a12, ei: 0.9, rough: 0.5 }),
  );
  bracelet.position.set(-4.95, 1.0, 1.9);
  bracelet.rotation.x = Math.PI / 2;
  bracelet.castShadow = true;
  group.add(bracelet);
  const bLight = pointLight(0xffcf7a, 1.6, 2.4, -4.95, 1.05, 1.9);
  group.add(bLight);

  /* ---------- نوار صوتی ---------- */
  const tape = new THREE.Group();
  tape.position.set(0.58, 0.82, -0.42);
  tape.add(box(0.38, 0.09, 0.27, M(0x2c2f34, { rough: 0.55 }), 0, 0.045, 0));
  const reelM = M(0x8d939c, { metal: 0.5, rough: 0.4, flat: false });
  const reel1 = cyl(0.045, 0.045, 0.02, 12, reelM, -0.08, 0.1, 0.03);
  const reel2 = cyl(0.045, 0.045, 0.02, 12, reelM, 0.08, 0.1, 0.03);
  reel1.rotation.x = reel2.rotation.x = Math.PI / 2;
  tape.add(reel1, reel2);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), M(0xff5a3c, { emissive: 0xff3a1c, ei: 2 }));
  led.position.set(0.15, 0.09, 0.06);
  tape.add(led);
  group.add(tape);
  addCollider(colliders, 0.58, -0.42, 0.42, 0.3, 0, 0.95);

  /* ---------- دفترچه ---------- */
  const notebook = new THREE.Group();
  notebook.position.set(-5.25, 0.97, 1.86);
  notebook.rotation.y = 0.3;
  notebook.add(box(0.34, 0.035, 0.44, M(0x8c6f4c), 0, 0, 0));
  notebook.add(box(0.3, 0.012, 0.4, M(0xd7cdb6), 0, 0.023, 0));
  group.add(notebook);

  /* ---------- قالیچه ---------- */
  const rug = plane(
    4.4, 3.3,
    new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 0.99 }),
    0, 0.012, 0.6, -Math.PI / 2,
  );
  group.add(rug);

  /* ---------- آشپزخانه‌ی کنار دیوار غربی ---------- */
  const kitchen = new THREE.Group();
  const cabinetMat = Mtex(0x4a3d30, 0.12, [2, 1]);
  kitchen.add(box(0.68, 0.9, 3.0, cabinetMat, -5.05, 0.45, -2.7));
  kitchen.add(box(0.76, 0.07, 3.1, M(0x6a5744), -5.05, 0.93, -2.7));
  // کابینت بالایی
  kitchen.add(box(0.42, 0.75, 2.6, cabinetMat, -5.2, 2.25, -2.7));
  // لگن و شیر
  kitchen.add(cyl(0.24, 0.2, 0.12, 14, M(0x8d9196, { metal: 0.6, rough: 0.35, flat: false }), -5.0, 0.84, -2.2));
  kitchen.add(cyl(0.02, 0.02, 0.3, 6, M(0x9aa0a6, { metal: 0.8, rough: 0.3 }), -5.0, 0.98, -2.6));
  // شیشه‌ها و قوطی‌ها
  const jarColors = [0x7d8a6a, 0x9a7a52, 0x6a7280, 0x8a6a58];
  for (let i = 0; i < 6; i++) {
    const jar = cyl(0.055, 0.06, 0.16 + (i % 3) * 0.04, 8, M(jarColors[i % 4]), -5.0, 1.05, -4.0 + i * 0.28);
    kitchen.add(jar);
  }
  addCollider(colliders, -5.05, -2.7, 0.8, 3.1);
  group.add(kitchen);

  /* ---------- کمد شرقی ---------- */
  const dresser = new THREE.Group();
  dresser.position.set(4.85, 0, -2.3);
  dresser.add(box(0.6, 1.02, 1.9, cabinetMat, 0, 0.51, 0));
  dresser.add(box(0.66, 0.06, 1.98, M(0x6a5744), 0, 1.05, 0));
  for (let i = 0; i < 3; i++) {
    dresser.add(box(0.04, 0.24, 1.72, M(0x3c3127), -0.31, 0.28 + i * 0.3, 0));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), M(0xc0a468, { metal: 0.6, rough: 0.4 }));
    knob.position.set(-0.34, 0.28 + i * 0.3, 0);
    dresser.add(knob);
  }
  addCollider(colliders, 4.85, -2.3, 0.7, 2.0);
  group.add(dresser);

  /* ---------- مبل ---------- */
  const sofa = new THREE.Group();
  sofa.position.set(-3.5, 0, -4.15);
  const fabric = M(0x4c443c);
  sofa.add(box(2.3, 0.35, 0.95, fabric, 0, 0.32, 0));
  sofa.add(box(2.3, 0.72, 0.24, fabric, 0, 0.62, -0.36));
  sofa.add(box(0.26, 0.58, 0.95, fabric, -1.03, 0.48, 0));
  sofa.add(box(0.26, 0.58, 0.95, fabric, 1.03, 0.48, 0));
  sofa.add(box(0.9, 0.14, 0.8, M(0x5a5048), -0.5, 0.56, 0.03));
  sofa.add(box(0.9, 0.14, 0.8, M(0x5a5048), 0.5, 0.56, 0.03));
  addCollider(colliders, -3.5, -4.15, 2.4, 1.1);
  group.add(sofa);

  /* ---------- پرده ---------- */
  const curtainMat = M(0x554842, { side: THREE.DoubleSide });
  [-1.35, 1.35].forEach((dz) => {
    const cur = box(0.16, 2.4, 0.62, curtainMat, -5.78, 1.85, 0.2 + dz);
    cur.geometry.translate(0, -0.5, 0);
    cur.position.y = 2.9;
    group.add(cur);
  });
  // رادیاتور
  const rad = new THREE.Group();
  rad.position.set(-5.78, 0, 0.2);
  rad.add(box(0.12, 0.55, 1.7, M(0x8a8377)));
  for (let i = 0; i < 7; i++) rad.add(box(0.16, 0.5, 0.09, M(0x9a9387), 0, 0, -0.72 + i * 0.24));
  group.add(rad);

  /* ---------- بخاری نفتی ---------- */
  const heater = new THREE.Group();
  heater.position.set(3.7, 0, 2.6);
  heater.add(box(0.75, 0.62, 0.55, M(0x3d3a35), 0, 0.31, 0));
  heater.add(box(0.6, 0.28, 0.04, M(0x2a2724), 0, 0.34, 0.29));
  const ember = box(0.5, 0.12, 0.02, M(0xff7a2a, { emissive: 0xff5210, ei: 2.4 }), 0, 0.35, 0.31);
  heater.add(ember);
  heater.add(cyl(0.05, 0.05, 0.35, 6, M(0x2a2724), 0, 0.78, 0));
  const hLight = pointLight(0xff7a3a, 2.6, 4.5, 3.7, 0.5, 2.9);
  group.add(hLight);
  addCollider(colliders, 3.7, 2.6, 0.85, 0.65);
  group.add(heater);

  /* ---------- قاب‌های کوچک روی دیوار شمالی ---------- */
  [
    [1.4, 2.15, 0.34, 0.42],
    [2.1, 2.05, 0.3, 0.36],
    [2.7, 2.2, 0.4, 0.3],
  ].forEach(([x, y, w, h]) => {
    group.add(box(w + 0.07, h + 0.07, 0.05, M(0x4a3b29), x, y, -4.86));
    group.add(plane(w, h, M(0x2e2d28), x, y, -4.82));
  });

  /* ---------- ساعت ---------- */
  const clock = new THREE.Group();
  clock.position.set(3.6, 2.55, -4.84);
  clock.add(cyl(0.22, 0.22, 0.05, 20, M(0x4a3b29), 0, 0, 0));
  clock.add(cyl(0.19, 0.19, 0.02, 20, M(0xc9c1ae), 0, 0, 0.04));
  const hh = box(0.012, 0.11, 0.01, M(0x1a1a1a), 0, 0.045, 0.06);
  hh.rotation.z = 0.9;
  const mh = box(0.01, 0.15, 0.01, M(0x1a1a1a), 0, 0.05, 0.06);
  mh.rotation.z = -0.5;
  clock.add(hh, mh);
  clock.rotation.x = Math.PI / 2;
  clock.rotation.z = 0;
  group.add(clock);

  /* ---------- در ---------- */
  const door = makeDoor({ w: 1.15, h: 2.35, color: 0x6b5439 });
  door.position.set(2.6, 0, 4.89);
  door.rotation.y = Math.PI;
  group.add(door);

  /* ---------- غبار ---------- */
  const dustPts = dust(200, 8, 0xbfd4ee, 0.04);
  dustPts.position.y = 0.2;
  group.add(dustPts);

  /* ---------- وضعیت داخلی ---------- */
  let playing = false;
  let reelSpeed = 0;
  const st = () => ctx.state();

  /* ---------- تعامل‌ها ---------- */
  ctx.interact.add({
    object: photo,
    radius: 2.2,
    label: 'نگاه کردن به عکس',
    onUse() {
      audio.paper();
      ui.subtitle('عکس خانوادگی. دو نفر. اما جای صورت او یک لکه‌ی سفید است — انگار کسی با پاک‌کن کشیده باشد.', 6200);
      ctx.save();
    },
  });

  ctx.interact.add({
    object: chairEmpty,
    radius: 2.1,
    label: 'صندلی خالی',
    onUse() {
      ui.subtitle('صندلی روبه‌رو خالی است. بشقابش دست‌نخورده. دو نفر برای صبحانه نشسته بودند، نه یکی.', 6000);
    },
  });

  ctx.interact.add({
    object: bracelet,
    radius: 2.0,
    label: 'برداشتن دستبند',
    once: true,
    onUse() {
      audio.chimeUp();
      bracelet.visible = false;
      bLight.intensity = 0;
      ctx.player.setRibbon(true);
      st().flags.bracelet = true;
      ctx.save();
      ui.card('دستبند زرد', 'از او مانده بود');
      ui.subtitle('دستبند زرد برادرش. روی مچ خودش می‌بندد. هنوز بوی دست او را می‌دهد.', 5200);
    },
  });

  ctx.interact.add({
    object: tape,
    radius: 2.0,
    label: 'پخش نوار',
    onUse() {
      if (playing) return;
      playing = true;
      reelSpeed = 1;
      led.material.emissiveIntensity = 3;
      audio.tapeNoise();
      audio.piano(196, 1.4, 0.05);
      ui.subtitle('«آوا… اگه دوباره یادت رفت…»', 2400);
      later(() => {
        audio.tapeNoise();
        ui.subtitle('«از زنگ بازار شروع کن. اون‌جا اولین بار فهمیدیم مردم دروغ می‌گن.»', 4200);
      }, 2600);
      later(() => {
        playing = false;
        reelSpeed = 0;
        led.material.emissiveIntensity = 0.6;
        st().flags.tape = true;
        ctx.save();
        ui.card('نوار صوتی', 'صدای او');
        ui.objective('از خانه بیرون برو.');
        ui.subtitle('نوار تمام می‌شود. صدایش آن‌قدر واقعی بود که دستش را بلند کرد.', 5000);
        audio.piano(261.63, 2.0, 0.06);
      }, 7300);
    },
  });

  ctx.interact.add({
    object: notebook,
    radius: 1.9,
    label: 'دفترچه',
    onUse() {
      audio.paper();
      ui.subtitle('دفترچه‌ی مدرسه. اسم کوچکش با جوهر پاک شده — ولی جای فشار خودکار مانده: «…و خواهرم آوا».', 6200);
    },
  });

  ctx.interact.add({
    object: door,
    radius: 2.2,
    label: 'بیرون رفتن',
    onUse() {
      if (!st().flags.tape) {
        ui.showToast('هنوز صدایش را پیدا نکرده‌ای.');
        ui.subtitle('دستش روی دستگیره می‌ماند. نه. اول باید صدایش را پیدا کند.', 3800);
        return;
      }
      ctx.next();
    },
  });

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0.8, z: 1.2, yaw: Math.PI },
    objective: 'صدای برادرت را پیدا کن.',
    mood: 'cold',
    fragments: 0,
    start() {
      ctx.player.camDist = 3.9;
      ui.subtitle('صبح است، ولی نور نیست. میز برای دو نفر چیده شده.', 5200);
      later(() => ui.subtitle('او این‌جا نبود. او هیچ‌جا نیست. و هیچ‌کس هم نیست که بگوید «دیر کرد».', 5600), 5400);
    },
    update(dt, t) {
      if (reelSpeed > 0) {
        reel1.rotation.z += dt * 6;
        reel2.rotation.z -= dt * 5;
      }
      driftDust(dustPts, dt, t);
      // نفس کشیدن آرام لامپ
      lampLight.intensity = 7 + Math.sin(t * 1.7) * 0.35;
      bracelet.rotation.z += dt * 0.6;
    },
    dispose() {
      ctx.player.camDist = 4.4;
      timers.forEach(clearTimeout);
    },
  };
}
