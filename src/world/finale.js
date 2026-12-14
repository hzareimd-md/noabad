import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, addCollider, dust, driftDust,
  pointLight, keyLight, textPlane, canvasTexture,
} from '../core/common.js';

function mistTexture() {
  return canvasTexture(256, 256, (g, W, H) => {
    const grd = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
    grd.addColorStop(0, 'rgba(120,110,150,.55)');
    grd.addColorStop(0.5, 'rgba(80,70,110,.22)');
    grd.addColorStop(1, 'rgba(40,40,60,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
  });
}

/* ---------- سایه ---------- */
function buildShadow() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0b0a12,
    roughness: 1,
    transparent: true,
    opacity: 0.94,
    emissive: 0x241a33,
    emissiveIntensity: 0.95,
    depthWrite: true,
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.35, 4.6, 10, 1, true), mat);
  body.position.y = 2.3;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), mat);
  head.position.y = 4.7;
  g.add(body, head);

  // دست‌های مه
  for (let i = 0; i < 7; i++) {
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 6), mat);
    const ang = (i / 7) * Math.PI * 2;
    a.position.set(Math.sin(ang) * 0.7, 1.1 + Math.random() * 1.2, Math.cos(ang) * 0.7);
    a.rotation.z = Math.sin(ang) * 0.5;
    a.rotation.x = Math.cos(ang) * 0.5;
    g.add(a);
  }
  return g;
}

export function createFinale(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

  /* ---------- زمین و مه ---------- */
  const ground = plane(30, 30, Mtex(0x1e2228, 0.06, [8, 8]), 0, 0, 0, -Math.PI / 2);
  group.add(ground);

  const fogPlane = plane(26, 26, new THREE.MeshBasicMaterial({
    map: mistTexture(), transparent: true, opacity: 0.32, depthWrite: false,
  }), 0, 0.9, 0, -Math.PI / 2);
  group.add(fogPlane);

  // ستون‌های ویران
  const stone = Mtex(0x3a3c44, 0.12, [1, 3]);
  [[-7, -6], [7, -6], [-8.5, 2], [8.5, 2], [-5, -9], [5, -9]].forEach(([x, z], i) => {
    const h = 3 + (i % 3) * 1.4;
    group.add(box(1.1, h, 1.1, stone, x, h / 2, z));
  });

  /* ---------- نور ---------- */
  const key = keyLight(0x8c9cc4, 2.2);
  key.position.set(-6, 12, 4);
  group.add(key);
  const fill = keyLight(0x7f92b8, 0.7);
  fill.position.set(9, 9, 7);
  fill.castShadow = false;
  group.add(fill);
  const moon = pointLight(0x7f8ec0, 28, 40, 0, 12, -6);
  group.add(moon);

  /* ---------- سایه ---------- */
  const shadow = buildShadow();
  shadow.position.set(2.6, 0, -6.6);
  shadow.scale.setScalar(1.18);
  group.add(shadow);
  const shadowGlow = pointLight(0x6a3f8a, 7, 14, 2.6, 2.6, -7.2);
  group.add(shadowGlow);

  const motes = dust(240, 20, 0x9a94c0, 0.06);
  motes.position.y = 0.4;
  group.add(motes);

  /* ---------- سه انتخاب ---------- */
  const options = [
    {
      id: 'truth',
      title: 'حقیقت',
      x: -4.2,
      color: 0xe8c78a,
      label: 'همه‌ی حقیقت را برگردان',
      desc: 'شهر یادش می‌آید چه چیزی را دفن کرده بود. دردناک، اما واقعی.',
      line: '«برگردان. حتی اگر بسوزد.»',
    },
    {
      id: 'forget',
      title: 'فراموشی',
      x: 0,
      color: 0x9fb4d8,
      label: 'خاطرات تلخ را پاک کن',
      desc: 'شهر آرام می‌شود. رنگ برمی‌گردد. و هیچ‌کس نمی‌داند چه کم دارد.',
      line: '«بگذار آرام باشد. کسی که نبود، نبود.»',
    },
    {
      id: 'sacrifice',
      title: 'فداکاری',
      x: 4.2,
      color: 0xe08a6a,
      label: 'همه‌ی خاطراتت را بده',
      desc: 'شهر و او، برای یک لحظه، همدیگر را به یاد می‌آورند. تو از یادها می‌روی.',
      line: '«مرا به یاد نیاورید. او را به یاد بیاورید.»',
    },
  ];

  const steles = [];
  options.forEach((op, i) => {
    const g = new THREE.Group();
    g.position.set(op.x, 0, -2.2);
    const obelisk = box(1.0, 2.4, 0.6, stone, 0, 1.2, 0);
    g.add(obelisk);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 4), M(0x4a4a52));
    top.position.y = 2.65;
    top.rotation.y = Math.PI / 4;
    g.add(top);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), M(op.color, { emissive: op.color, ei: 1.6 }));
    gem.position.y = 1.5;
    g.add(gem);
    const glow = pointLight(op.color, 2.2, 5, 0, 1.5, 0.4);
    g.add(glow);
    const lbl = textPlane(op.title, { w: 1.35, h: 0.4, color: '#e9e2d0', size: 70 });
    lbl.position.set(0, 2.05, 0.32);
    g.add(lbl);
    addCollider(colliders, op.x, -2.2, 1.1, 0.7);
    g.userData.gem = gem;
    group.add(g);
    steles.push(g);

    ctx.interact.add({
      object: g,
      radius: 2.3,
      label: op.label,
      enabled: () => !chosen,
      onUse() {
        choose(op);
      },
    });
  });

  /* ---------- وضعیت ---------- */
  let chosen = false;

  async function choose(op) {
    if (chosen) return;
    const ok = await ui.overlay({
      title: 'این انتخاب برگشت‌پذیر نیست',
      desc: op.desc,
      actions: [
        { label: 'آری. همین را می‌خواهم.', value: 'yes' },
        { label: 'صبر کن…', value: null, ghost: true },
      ],
    });
    if (ok !== 'yes') return;
    chosen = true;
    audio.bell(196, 0.2);
    audio.setMood('silent');

    const c1 = ctx.state().flags.choice1;

    let ending;
    if (op.id === 'truth') {
      ending = {
        title: 'پایان آشتی',
        color: '#f0d9a4',
        text:
          (c1 === 'real'
            ? 'آوا حقیقت را کامل برمی‌گرداند. شهر دردناک می‌شود، اما واقعی. سایه از بین نمی‌رود؛ بخشی پذیرفته‌شده از شهر می‌شود. آوا صدای برادر را برای همیشه از دست می‌دهد، ولی دیگر کسی نمی‌تواند وجود او را انکار کند.'
            : 'آوا حقیقت را برمی‌گرداند، اما با خاطره‌ای نرم‌تر در میان. شهر بیدار می‌شود و یادش می‌آید یک نفر کم بود. صندلی خالی حالا اسم دارد — و اسمش را کسی می‌داند.'),
      };
    } else if (op.id === 'forget') {
      ending = {
        title: 'پایان فراموشی',
        color: '#b9cbe6',
        text:
          'آوا خاطرات تلخ را پاک می‌کند. شهر رنگی و آرام می‌شود؛ نان می‌پزد، چراغ روشن می‌کند. اما دیگر هیچ‌کس برادر را نمی‌شناسد — حتی آوا. در خانه، یک صندلی خالی می‌ماند که کسی دلیلش را به یاد ندارد.',
      };
    } else {
      ending = {
        title: 'پایان فداکاری',
        color: '#e5a582',
        text:
          'آوا همه‌ی خاطرات خودش را می‌دهد تا شهر و برادر، برای یک لحظه، همدیگر را به یاد بیاورند. مردم شهر آوا را نمی‌شناسند. اما روی شاخه‌ی یک درخت در میدان، یک روبان زرد بسته شده — و هر کسی از کنارش می‌گذرد، بی‌دلیل می‌ایستد.',
      };
    }

    // تغییر بصری قبل از پایان
    shadowGlow.color.set(op.color);
    shadowGlow.intensity = 9;
    ui.warmth(op.id === 'forget' ? 0.5 : 0.3);
    ui.subtitle(op.line, 3200);
    if (op.id === 'truth') audio.chimeUp();
    else if (op.id === 'forget') audio.piano(261.63, 3.0, 0.07);
    else {
      audio.piano(196, 3.0, 0.06);
      audio.piano(293.66, 3.0, 0.05, 0.4);
    }
    ctx.state().flags.ending = op.id;
    ctx.save();

    later(() => ctx.finish(ending), 3400);
  }

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0, z: 7.5, yaw: Math.PI },
    objective: 'یک انتخاب. و بعد، شهر.',
    mood: 'shadow',
    fragments: 3,
    fogDensity: 0.055,
    fogColor: 0x0d0f18,
    bg: 0x070810,
    start() {
      ui.subtitle('شب مه‌زاده‌ها. سایه همه‌ی محله‌هایی را که برگرداندی تهدید می‌کند.', 5200);
      later(() => ui.subtitle('سه راه مانده. هیچ‌کدام بی‌هزینه نیست.', 4800), 5400);
      later(() => ui.objective('یکی از سه راه را انتخاب کن.'), 1000);
    },
    update(dt, t) {
      driftDust(motes, dt, t);
      shadow.position.y = Math.sin(t * 0.7) * 0.06;
      shadow.rotation.y = Math.sin(t * 0.35) * 0.18;
      shadowGlow.intensity = 7 + Math.sin(t * 1.6) * 1.5;
      steles.forEach((s, i) => {
        s.userData.gem.rotation.y += dt * 1.2;
        s.userData.gem.position.y = 1.5 + Math.sin(t * 1.8 + i) * 0.04;
      });
      fogPlane.position.x = Math.sin(t * 0.12) * 0.8;
      fogPlane.opacity = 0.26 + Math.sin(t * 0.5) * 0.06;
    },
    dispose() {
      timers.forEach(clearTimeout);
      ui.warmth(0);
    },
  };
}
