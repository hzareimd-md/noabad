import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, addCollider, dust, driftDust,
  pointLight, keyLight, canvasTexture,
} from '../core/common.js';

/* ---------- بافت انعکاس ---------- */
function mirrorTexture(kind) {
  return canvasTexture(256, 400, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#3a4a60');
    grd.addColorStop(0.55, '#22303f');
    grd.addColorStop(1, '#141d27');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);

    // سایه‌ی کودک پشت سر (فقط آینه‌ی درست)
    if (kind.child) {
      g.fillStyle = 'rgba(20,22,26,.85)';
      g.beginPath();
      g.ellipse(W / 2 + 46, 250, 26, 60, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(W / 2 + 46, 186, 20, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(120,90,60,.18)';
      g.beginPath();
      g.arc(W / 2 + 46, 186, 30, 0, 7);
      g.fill();
    }

    // بدن آوا
    const cx = W / 2;
    g.fillStyle = kind.wrongCoat ? '#3d4436' : '#3f4a5c';
    g.beginPath();
    g.moveTo(cx - 42, 360);
    g.quadraticCurveTo(cx - 52, 250, cx - 24, 214);
    g.lineTo(cx + 24, 214);
    g.quadraticCurveTo(cx + 52, 250, cx + 42, 360);
    g.closePath();
    g.fill();

    // سر
    g.fillStyle = '#c9a88f';
    g.beginPath();
    g.ellipse(cx, 186, 25, 29, 0, 0, 7);
    g.fill();
    // مو
    g.fillStyle = '#221e24';
    g.beginPath();
    g.ellipse(cx, 176, 27, 24, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillRect(cx - 27, 176, 54, 8);
    g.beginPath();
    g.ellipse(cx, 190, 27, 16, 0, Math.PI, Math.PI * 2);
    g.fill();

    // دستبند
    if (kind.ribbon) {
      const rx = cx + (kind.ribbonSide === 'left' ? -40 : 40);
      g.strokeStyle = '#e8b457';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(rx, 292, 9, 0, 7);
      g.stroke();
      g.fillStyle = 'rgba(232,180,87,.35)';
      g.beginPath();
      g.arc(rx, 292, 16, 0, 7);
      g.fill();
    }

    // شکاف شیشه
    if (kind.crack) {
      g.strokeStyle = 'rgba(200,215,230,.35)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(70, 40);
      g.lineTo(110, 150);
      g.lineTo(86, 240);
      g.lineTo(130, 360);
      g.stroke();
    }
  });
}

function brotherGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x2a2e36,
    transparent: true,
    opacity: 0,
    roughness: 1,
    emissive: 0x6a7c9a,
    emissiveIntensity: 0.25,
    depthWrite: false,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8), mat);
  body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat);
  head.position.y = 1.42;
  g.add(body, head);
  g.userData.mat = mat;
  return g;
}

export function createMirrors(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const bounds = { minX: -9, maxX: 9, minZ: -9, maxZ: 9 };

  // زمین حیاط
  const ground = plane(26, 26, Mtex(0x1c2028, 0.07, [6, 6]), 0, 0, 0, -Math.PI / 2);
  group.add(ground);

  // دیوارهای اطراف
  const wallMat = Mtex(0x333a45, 0.1, [4, 2]);
  [
    [0, -11, 26, 0.7],
    [0, 11, 26, 0.7],
    [-11, 0, 0.7, 22],
    [11, 0, 0.7, 22],
  ].forEach(([x, z, w, d]) => {
    group.add(box(w, 7, d, wallMat, x, 3.5, z));
  });
  addCollider(colliders, 0, -11, 26, 1);
  addCollider(colliders, 0, 11, 26, 1);
  addCollider(colliders, -11, 0, 1, 24);
  addCollider(colliders, 11, 0, 1, 24);

  /* ---------- مه زمینی ---------- */
  const mistTex = canvasTexture(256, 256, (g, W, H) => {
    const grd = g.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, W / 2);
    grd.addColorStop(0, 'rgba(150,170,200,.34)');
    grd.addColorStop(0.5, 'rgba(110,130,165,.16)');
    grd.addColorStop(1, 'rgba(80,100,130,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
  });
  const mists = [];
  for (let i = 0; i < 4; i++) {
    const m = plane(18, 3.6, new THREE.MeshBasicMaterial({
      map: mistTex, transparent: true, opacity: 0.09, depthWrite: false, color: 0x93a8c8,
    }), (i % 2 ? 1 : -1) * 1.5, 1.55, 7.0 - i * 3.0);
    mists.push(m);
    group.add(m);
  }

  /* ---------- درخت خشک و نیمکت ---------- */
  const bark = M(0x2b2620);
  const tree = new THREE.Group();
  tree.position.set(-7.4, 0, 3.2);
  const trunk = cyl(0.14, 0.24, 3.1, 7, bark, 0, 1.55, 0);
  trunk.rotation.z = 0.08;
  tree.add(trunk);
  [
    [0.5, 2.3, 0.1, 1.2, 0.5],
    [-0.6, 2.0, -0.2, 1.0, -0.7],
    [0.25, 2.9, 0.35, 0.8, 0.9],
  ].forEach(([x, y, z, len, rz]) => {
    const br = cyl(0.05, 0.09, len, 5, bark, x, y, z);
    br.rotation.z = rz;
    br.rotation.x = z * 0.9;
    tree.add(br);
  });
  addCollider(colliders, -7.4, 3.2, 0.6, 0.6);
  group.add(tree);

  const bench = new THREE.Group();
  bench.position.set(7.6, 0, 2.4);
  bench.rotation.y = -Math.PI / 2.4;
  const stoneB = Mtex(0x3a3f49, 0.14, [2, 1]);
  bench.add(box(2.0, 0.14, 0.5, stoneB, 0, 0.46, 0));
  bench.add(box(0.18, 0.46, 0.44, stoneB, -0.8, 0.23, 0));
  bench.add(box(0.18, 0.46, 0.44, stoneB, 0.8, 0.23, 0));
  addCollider(colliders, 7.6, 2.4, 2.1, 0.7);
  group.add(bench);

  // دو فانوس کم‌سو
  const lamps = [];
  [[-3.4, 3.4], [3.4, 3.4]].forEach(([x, z]) => {
    const rg = new THREE.Group();
    rg.position.set(x, 0, z);
    const post = cyl(0.05, 0.07, 2.6, 6, M(0x2c2a26), 0, 1.3, 0);
    rg.add(post);
    rg.add(box(0.26, 0.3, 0.26, M(0x2c2a26), 0, 2.72, 0));
    const glass = box(0.19, 0.22, 0.19, M(0xffc074, { emissive: 0xffa040, ei: 1.6, transparent: true, opacity: 0.9 }), 0, 2.7, 0);
    rg.add(glass);
    const pl = pointLight(0xffb365, 3.0, 8, 0, 2.65, 0);
    rg.add(pl);
    lamps.push({ pl, glass, seed: Math.random() * 10 });
    addCollider(colliders, x, z, 0.3, 0.3);
    group.add(rg);
  });

  /* ---------- آینه‌ها ---------- */
  const mirrorDefs = [
    { x: -6.6, ribbon: true, ribbonSide: 'right', crack: true },
    { x: -3.9, ribbon: false, crack: true },
    { x: -1.3, ribbon: true, ribbonSide: 'right' },
    { x: 1.3, ribbon: true, ribbonSide: 'left', child: true }, // درست
    { x: 3.9, ribbon: true, ribbonSide: 'right', wrongCoat: true },
    { x: 6.6, ribbon: false, crack: true },
  ];

  const mirrors = [];
  mirrorDefs.forEach((def, i) => {
    const mg = new THREE.Group();
    mg.position.set(def.x, 0, -4.0);
    mg.rotation.y = -def.x * 0.035;

    // پایه و قاب
    mg.add(box(1.6, 0.2, 0.6, M(0x2e2a25), 0, 0.1, 0));
    mg.add(box(1.72, 2.8, 0.18, M(0x6b5236, { emissive: 0x2a1d0c, ei: 0.6 }), 0, 1.55, 0));
    mg.add(box(1.46, 2.58, 0.06, M(0xb08a4a, { metal: 0.35, rough: 0.5, emissive: 0x3a2a10, ei: 0.4 }), 0, 1.55, 0.1));

    const face = plane(
      1.3, 2.42,
      new THREE.MeshBasicMaterial({ map: mirrorTexture(def), toneMapped: false }),
      0, 1.55, 0.14,
    );
    mg.add(face);

    // انعکاس ضعیف
    const sheen = plane(1.3, 2.42, M(0xaecbe8, { transparent: true, opacity: 0.1, depthWrite: false }), 0, 1.55, 0.145);
    mg.add(sheen);

    // نور جلوی آینه
    const frontLight = pointLight(0x9fb8d8, 1.5, 5.5, def.x, 2.0, -2.9);
    group.add(frontLight);

    const correct = !!def.child;
    if (correct) {
      const glow = pointLight(0xffc074, 2.6, 5.5, 0, 1.9, 0.7);
      mg.add(glow);
      mg.userData.glow = glow;
    }

    addCollider(colliders, def.x, -4.0, 1.7, 0.7);
    group.add(mg);
    mirrors.push({ group: mg, def, correct, i });
  });

  /* ---------- نور ---------- */
  const key = keyLight(0x9db4d8, 0.95);
  key.position.set(0, 14, 7);
  group.add(key);
  const moon = pointLight(0x8ba6d0, 4.2, 30, 0, 12, -2);
  group.add(moon);

  // نور کم‌رنگ پشت آینه‌ها
  const back = new THREE.Group();
  back.add(box(16, 0.4, 0.4, M(0x232833), 0, 3.2, -5.0));
  group.add(back);

  const motes = dust(160, 16, 0x9fb4d4, 0.05);
  motes.position.y = 0.4;
  group.add(motes);

  /* ---------- شبح برادر ---------- */
  const ghost = brotherGhost();
  ghost.position.set(0, 0, 2.5);
  ghost.visible = false;
  group.add(ghost);

  /* ---------- وضعیت ---------- */
  let wrongs = 0;
  let done = false;
  let ghostT = 0;
  let ghosting = false;
  const st = () => ctx.state();

  mirrors.forEach((m) => {
    ctx.interact.add({
      object: m.group,
      radius: 2.4,
      label: 'نگاه کردن در آینه',
      enabled: () => !done,
      onUse() {
        if (m.correct) {
          success();
          return;
        }
        wrongs++;
        audio.chimeDown();
        audio.heartbeat();
        const lines = [
          'این من نیستم. آینه چیزی را جا انداخته.',
          'نه. دستبند روی مچ اشتباهی است.',
          'این هم من نیستم. کدام یکی واقعی است؟',
        ];
        ui.subtitle(lines[Math.min(wrongs - 1, lines.length - 1)], 4200);
        key.intensity = Math.max(0.35, key.intensity - 0.18);
        if (wrongs === 2) {
          later(() => ui.subtitle('در آینه‌ای که درست است، یک سایه‌ی کوچک پشت من ایستاده.', 5200), 1600);
        }
      },
    });
  });

  function success() {
    if (done) return;
    done = true;
    audio.chimeUp();
    audio.setMood('warm');
    ui.card('حیاط آینه‌ها', 'یکی از آن‌ها واقعی بود');
    ui.objective('او را دیدی. حالا زنگ‌ها.');
    ui.warmth(0.55);

    ghost.position.set(ctx.player.pos.x, 0, ctx.player.pos.z - 1.6);
    ghost.visible = true;
    ghosting = true;
    ghostT = 0;

    ui.subtitle('پشت سرم، در انعکاس، یک پسر بچه ایستاده. دستش را بلند می‌کند.', 4600);
    later(() => ui.subtitle('«خواهر پیر… دیر کردی.» بعد انعکاس می‌شکند.', 5000), 4800);
    later(() => {
      ghosting = false;
      ghost.visible = false;
      st().flags.mirror = true;
      ctx.save();
      ctx.next();
    }, 10500);
  }

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0, z: 4.6, yaw: Math.PI },
    objective: 'کدام تصویر واقعی است؟',
    mood: 'shadow',
    fragments: 1,
    fogDensity: 0.022,
    fogColor: 0x0d1420,
    bg: 0x080d16,
    start() {
      delete ctx.state().flags.mirror;
      ctx.engine.hemi.intensity = 0.4;
      ui.subtitle('حیاط آینه‌ها. هر آینه یک نسخه از تو را نشان می‌دهد — ولی همه‌شان تو نیستند.', 6000);
      later(() => ui.subtitle('به دستبند خودت نگاه کن. آینه‌ی درست همان چیزی را برمی‌گرداند که واقعی است.', 6000), 2000);
    },
    update(dt, t) {
      driftDust(motes, dt, t);
      mists.forEach((m, i) => {
        m.position.x = (i % 2 ? 1 : -1) * 1.5 + Math.sin(t * 0.08 + i * 1.1) * 0.9;
        m.position.z = 7.0 - i * 3.0;
        const c = ctx.engine.camera.position;
        m.rotation.y = Math.atan2(c.x - m.position.x, c.z - m.position.z);
        m.material.opacity = 0.06 + Math.sin(t * 0.32 + i) * 0.025;
      });
      lamps.forEach((l) => {
        const f = 0.86 + Math.sin(t * 7 + l.seed) * 0.06 + Math.sin(t * 13.7 + l.seed) * 0.04;
        l.pl.intensity = 3.0 * f;
        l.glass.material.emissiveIntensity = 1.5 * f;
      });
      if (mirrors[3].group.userData.glow) {
        mirrors[3].group.userData.glow.intensity = 2.0 + Math.sin(t * 2) * 0.4;
      }
      if (ghosting) {
        ghostT += dt;
        const mat = ghost.userData.mat;
        mat.opacity = Math.min(0.55, ghostT * 0.5);
        ghost.position.y = Math.sin(t * 1.2) * 0.02;
        ghost.rotation.y = Math.sin(t * 0.5) * 0.15 + Math.PI;
        if (ghostT > 3.2) mat.opacity = Math.max(0, 0.55 - (ghostT - 3.2) * 0.24);
      }
    },
    dispose() {
      timers.forEach(clearTimeout);
      ctx.engine.hemi.intensity = 0.55;
      ui.warmth(0);
    },
  };
}
