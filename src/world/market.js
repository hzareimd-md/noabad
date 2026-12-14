import * as THREE from 'three';
import {
  M, Mtex, box, cyl, plane, addCollider, dust, driftDust,
  pointLight, keyLight, makeDoor,
} from '../core/common.js';

/* ---------- آدمک مغازه‌دار ---------- */
function shopkeeper() {
  const g = new THREE.Group();
  const coat = M(0x4a4438);
  const skin = M(0xc9a688);
  const cap = M(0x2f2a24);
  const legs = new THREE.Group();
  [-0.11, 0.11].forEach((x) => {
    const l = cyl(0.055, 0.05, 0.7, 6, M(0x33302a), x, 0.35, 0);
    legs.add(l);
  });
  g.add(legs);
  g.add(cyl(0.24, 0.3, 0.72, 8, coat, 0, 1.06, 0));
  g.add(cyl(0.08, 0.09, 0.1, 8, skin, 0, 1.46, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin);
  head.position.set(0, 1.6, 0);
  head.castShadow = true;
  g.add(head);
  const capM = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), cap);
  capM.position.set(0, 1.63, 0);
  g.add(capM);
  g.add(cyl(0.19, 0.19, 0.03, 12, cap, 0, 1.66, 0.09));
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

/* ---------- اسباب‌بازی ---------- */
function toyCar() {
  const g = new THREE.Group();
  const body = box(0.2, 0.09, 0.32, M(0x8a3a2c), 0, 0.09, 0);
  const cab = box(0.16, 0.08, 0.14, M(0x9c4636), 0, 0.17, -0.02);
  g.add(body, cab);
  const wheelM = M(0x1d1b19);
  [[-0.1, 0.1], [0.1, 0.1], [-0.1, -0.1], [0.1, -0.1]].forEach(([x, z]) => {
    const w = cyl(0.045, 0.045, 0.04, 8, wheelM, x, 0.045, z);
    w.rotation.z = Math.PI / 2;
    g.add(w);
  });
  return g;
}

function receipt() {
  const g = new THREE.Group();
  const paper = plane(0.17, 0.26, M(0xd9d2bf, { side: THREE.DoubleSide, rough: 0.9 }), 0, 0, 0, -Math.PI / 2);
  g.add(paper);
  return g;
}

function ribbonPiece() {
  const g = new THREE.Group();
  const r = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI * 1.5),
    M(0xe4b455, { emissive: 0x7a4c10, ei: 0.7, rough: 0.6 }),
  );
  r.rotation.x = Math.PI / 2;
  r.position.y = 0.03;
  g.add(r);
  return g;
}

export function createMarket(ctx) {
  const { ui, audio } = ctx;
  const group = new THREE.Group();
  const colliders = [];
  const timers = [];
  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  };

  const bounds = { minX: -4.4, maxX: 4.4, minZ: -15.5, maxZ: 13.5 };

  /* ---------- زمین و سنگفرش ---------- */
  const ground = plane(11, 34, Mtex(0x2a2b30, 0.16, [6, 18]), 0, 0, -1, -Math.PI / 2);
  group.add(ground);

  // خط میانی کوچه
  const path = plane(1.1, 32, M(0x34363c, { transparent: true, opacity: 0.5 }), 1.2, 0.006, -1, -Math.PI / 2);
  group.add(path);

  /* ---------- ساختمان‌ها ---------- */
  const facades = [
    { z: 10, h: 5.2, w: 1.6, c: 0x363840 },
    { z: 6.4, h: 4.4, w: 1.2, c: 0x3d3a3c },
    { z: 2.6, h: 6.0, w: 1.8, c: 0x33353d },
    { z: -1.6, h: 4.8, w: 1.4, c: 0x3a3833 },
    { z: -5.8, h: 5.6, w: 1.5, c: 0x35373f },
    { z: -10.4, h: 6.4, w: 1.7, c: 0x31333a },
    { z: -14.2, h: 5.0, w: 1.3, c: 0x38363a },
  ];
  facades.forEach((f, i) => {
    [-1, 1].forEach((side) => {
      const b = box(f.w, f.h, 3.4, Mtex(f.c, 0.1, [1.5, 2]), side * (5.2 - f.w / 2), f.h / 2, f.z);
      group.add(b);
      // پنجره‌های تاریک
      for (let k = 0; k < 2; k++) {
        const wy = 1.9 + k * 1.5;
        if (wy > f.h - 0.8) continue;
        const win = plane(0.6, 0.85, M(0x141820, { emissive: side > 0 ? 0x2a2a20 : 0x0a0e16, ei: 0.25 }), side * (5.2 - f.w - 0.02), wy, f.z + (k ? 0.9 : -0.9), 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        group.add(win);
      }
      // قرنیز
      group.add(box(0.1, 0.5, 3.4, M(0x24252a), side * (5.2 - f.w - 0.03), 0.25, f.z));
    });
    if (i < facades.length - 1) {
      // سیم بین خانه‌ها
      const wire = cyl(0.012, 0.012, 10.4, 4, M(0x15161a), 0, Math.min(f.h, 5.4), f.z - 1.9);
      wire.rotation.z = Math.PI / 2;
      group.add(wire);
    }
  });

  addCollider(colliders, -4.9, -1, 1.6, 34);
  addCollider(colliders, 4.9, -1, 1.6, 34);

  /* ---------- چراغ‌های خیابان ---------- */
  const lanterns = [];
  [8, 1, -6, -12].forEach((z, i) => {
    const post = new THREE.Group();
    post.position.set(i % 2 ? 3.6 : -3.6, 0, z);
    post.add(cyl(0.05, 0.07, 2.9, 6, M(0x2a2a2e), 0, 1.45, 0));
    post.add(box(0.5, 0.05, 0.05, M(0x2a2a2e), 0, 2.9, 0));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), M(0xffd8a0, { emissive: 0xffb460, ei: 0.4 }));
    bulb.position.set(0, 2.8, 0);
    post.add(bulb);
    const light = pointLight(0xffb877, 14, 14, post.position.x, 2.7, z);
    post.add(light);
    addCollider(colliders, post.position.x, z, 0.3, 0.3);
    group.add(post);
    lanterns.push({ light, bulb, base: 14 });
  });

  /* ---------- دکه‌ی مغازه‌دار ---------- */
  const stall = new THREE.Group();
  stall.position.set(3.5, 0, 5.2);
  const wood = Mtex(0x5a4433, 0.14, [2, 1]);
  stall.add(box(2.4, 0.9, 0.9, wood, 0, 0.45, 0));
  stall.add(box(2.6, 0.08, 1.0, M(0x6b523d), 0, 0.92, 0));
  // سایبان
  const awning = box(2.8, 0.06, 1.5, M(0x6b3a30), 0, 2.2, -0.25);
  awning.rotation.x = -0.18;
  stall.add(awning);
  stall.add(cyl(0.04, 0.04, 2.2, 6, M(0x2f2a24), -1.3, 1.1, 0.35));
  stall.add(cyl(0.04, 0.04, 2.2, 6, M(0x2f2a24), 1.3, 1.1, 0.35));
  addCollider(colliders, 3.5, 5.2, 2.5, 1.0);
  group.add(stall);

  const npc = shopkeeper();
  npc.position.set(3.3, 0, 6.4);
  npc.rotation.y = Math.PI;
  group.add(npc);

  /* ---------- ردِّ پا ---------- */
  const footGroup = new THREE.Group();
  const footMat = M(0x181a1f, { transparent: true, opacity: 0.55 });
  for (let i = 0; i < 12; i++) {
    const f = plane(0.16, 0.26, footMat, -1.5 + Math.sin(i) * 0.25, 0.012, 9.2 - i * 1.05, -Math.PI / 2, i * 0.35);
    footGroup.add(f);
  }
  group.add(footGroup);

  /* ---------- سه شیء ---------- */
  const items = [
    { id: 'toy', name: 'اسباب‌بازی', ico: '🧸', obj: toyCar(), pos: [-2.7, 0, 8.0], glow: 0xffc27a },
    { id: 'receipt', name: 'رسید خرید', ico: '🧾', obj: receipt(), pos: [2.5, 0, 2.4], glow: 0xd8e0ff },
    { id: 'ribbon', name: 'تکه روبان', ico: '🎗️', obj: ribbonPiece(), pos: [-2.8, 0, -3.4], glow: 0xffcf6a },
  ];
  const collected = new Set();

  items.forEach((it) => {
    it.obj.position.set(...it.pos);
    group.add(it.obj);
    it.light = pointLight(it.glow, 1.4, 2.2, it.pos[0], 0.35, it.pos[2]);
    group.add(it.light);
    it.baseY = it.pos[1];
  });

  /* ---------- میز چیدن ---------- */
  const counter = new THREE.Group();
  counter.position.set(0, 0, -8.2);
  counter.add(box(2.2, 0.86, 0.9, wood, 0, 0.43, 0));
  counter.add(box(2.35, 0.07, 1.0, M(0x6b523d), 0, 0.89, 0));
  for (let i = -1; i <= 1; i++) {
    counter.add(cyl(0.075, 0.09, 0.07, 10, M(0x8a7a5e), i * 0.62, 0.95, 0));
  }
  addCollider(colliders, 0, -8.2, 2.3, 1.0);
  group.add(counter);

  /* ---------- دروازه ---------- */
  const gate = new THREE.Group();
  gate.position.set(0, 0, -15.2);
  const stone = Mtex(0x4a4a52, 0.12, [1, 2]);
  gate.add(box(0.7, 4.2, 0.9, stone, -1.5, 2.1, 0));
  gate.add(box(0.7, 4.2, 0.9, stone, 1.5, 2.1, 0));
  gate.add(box(3.9, 0.6, 1.0, stone, 0, 4.3, 0));
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.3, 8, 18, Math.PI), stone);
  arch.position.set(0, 3.2, 0);
  gate.add(arch);
  const doorM = makeDoor({ w: 2.2, h: 3.0, color: 0x5a4b34 });
  doorM.position.set(0, 0, 0.1);
  gate.add(doorM);
  const gateLight = pointLight(0xffb060, 0.4, 8, 0, 2.0, 0.8);
  gate.add(gateLight);
  addCollider(colliders, 0, -15.2, 4.2, 1.2);
  group.add(gate);

  // دیوار پشت سر (انتهای کوچه)
  group.add(box(11, 6, 1.4, Mtex(0x2e3038, 0.1, [3, 2]), 0, 3, 15.4));
  addCollider(colliders, 0, 15.4, 11, 1.6);

  /* ---------- آسمان و غبار ---------- */  const stars = dust(160, 30, 0x9fb6e0, 0.07);
  stars.position.y = 9;
  group.add(stars);
  const motes = dust(120, 9, 0x9fb0cc, 0.05);
  motes.position.y = 0.3;
  group.add(motes);

  /* ---------- نور ---------- */
  const key = keyLight(0x8fa8cc, 2.2);
  key.position.set(-6, 14, 8);
  group.add(key);
  const fill = keyLight(0x7f92b8, 0.9);
  fill.position.set(9, 10, 3);
  fill.castShadow = false;
  group.add(fill);
  const moon = pointLight(0x7f9ac4, 20, 44, -6, 12, -4);
  group.add(moon);

  /* ---------- نورهای گرم بعد از حل ---------- */
  const warmLights = [];
  [
    [3.0, 2.4, 5.0], [-3.2, 2.2, 0.0], [3.2, 2.2, -6.0], [-3.0, 2.0, -11.0],
  ].forEach(([x, y, z]) => {
    const l = pointLight(0xffa860, 0, 12, x, y, z);
    group.add(l);
    warmLights.push(l);
  });

  /* ---------- وضعیت ---------- */
  let solved = false;
  let colorT = 0;
  let pendingSolve = false;

  const st = () => ctx.state();

  /* ---------- تعامل: مغازه‌دار ---------- */
  ctx.interact.add({
    object: npc,
    radius: 2.6,
    label: 'حرف زدن با مغازه‌دار',
    once: true,
    onUse() {
      ui.subtitle('«آوا؟ تو رو یادم می‌آد. همیشه می‌اومدی… فقط…»', 3600);
      later(() => ui.subtitle('«فقط چی؟»', 2400), 3700);
      later(() => {
        ui.subtitle('«نمی‌دونم چرا فکر می‌کردم یکی همرات بود.» — با خیال راحت برمی‌گردد سمت جعبه‌ها.', 5000);
        st().flags.marketNpc = true;
        ctx.save();
      }, 6300);
    },
  });

  /* ---------- تعامل: ردِّ پا ---------- */
  ctx.interact.add({
    object: footGroup,
    radius: 3.2,
    label: 'ردِّ پای کوچک',
    once: true,
    onUse() {
      ui.subtitle('جای پای کوچک روی خاک. هیچ‌کس از کنارش رد نمی‌شود. انگار فقط او می‌بیندش.', 5200);
    },
  });

  /* ---------- تعامل: سه شیء ---------- */
  items.forEach((it) => {
    ctx.interact.add({
      object: it.obj,
      radius: 1.9,
      label: 'برداشتن ' + it.name,
      once: true,
      onUse() {
        collected.add(it.id);
        it.obj.visible = false;
        it.light.intensity = 0;
        st().flags['m_' + it.id] = true;
        ctx.save();
        audio.paper();
        audio.piano(392 + collected.size * 55, 1.2, 0.09);
        ui.card(it.name, `${collected.size} از ۳`);
        const lines = {
          toy: 'ماشین چوبی. چرخ‌هایش هنوز خاکِ نرمِ کوچه را نگه داشته‌اند. این اولین چیزی است که انداخته.',
          receipt: 'رسید مغازه. کاغذش خشک است. تاریخش دو روز بعد از ماشین است.',
          ribbon: 'تکه‌ای از روبانِ زرد. آخرین چیزی است که از دستش افتاده.',
        };
        ui.subtitle(lines[it.id], 6000);
        if (collected.size === 3) {
          ui.objective('سه چیز را روی میز بچین.');
          later(() => ui.showToast('همه‌ی تکه‌ها برداشته شد. سرِ میزِ کوچه.'), 1400);
        }
        updateObjectiveCount();
      },
    });
  });

  function updateObjectiveCount() {
    if (solved) return;
    ui.objective(`تکه‌های خاطره را پیدا کن (${collected.size} از ۳).`);
  }

  /* ---------- پازل ---------- */
  async function openPuzzle() {
    const order = [];
    const display = [1, 2, 0]; // رسید، روبان، اسباب‌بازی
    let wrongs = 0;

    const result = await ui.overlay({
      title: 'سه چیز، یک ترتیب',
      desc: 'آنچه در کوچه افتاده، ترتیبش را لو می‌دهد. سه چیز را به ترتیبِ افتادن روی میز بگذار.',
      actions: [{ label: 'بعداً', value: null, ghost: true }],
      body: (close) => {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexDirection = 'column';
        wrap.style.gap = '10px';
        wrap.innerHTML = `
          <div class="ov-grid">
            ${display
              .map(
                (i) =>
                  `<button class="ov-item" data-i="${i}"><span class="ico">${items[i].ico}</span><span>${items[i].name}</span></button>`,
              )
              .join('')}
          </div>
          <div class="ov-slots">
            <div class="ov-slot"></div><div class="ov-slot"></div><div class="ov-slot"></div>
          </div>
          <div class="ov-msg"></div>`;
        const msg = wrap.querySelector('.ov-msg');
        const slots = wrap.querySelectorAll('.ov-slot');
        wrap.querySelectorAll('.ov-item').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (order.length >= 3) return;
            const i = +btn.dataset.i;
            order.push(i);
            btn.classList.add('done');
            const s = slots[order.length - 1];
            s.textContent = items[i].ico;
            s.classList.add('f');
            audio.piano(440 + i * 80, 0.4, 0.08);
            if (order.length === 3) {
              if (order.join(',') === '0,1,2') {
                msg.textContent = 'ترتیب درست است. کوچه یک نفس می‌کشد.';
                msg.style.color = '#9fdf9f';
                setTimeout(() => close('ok'), 900);
              } else {
                wrongs++;
                msg.textContent = wrongs >= 2 ? 'ردِّ پا از اسباب‌بازی شروع می‌شود.' : 'این ترتیب نیست. دوباره نگاه کن.';
                msg.style.color = '#e88a6a';
                audio.chimeDown();
                setTimeout(() => {
                  order.length = 0;
                  slots.forEach((s) => {
                    s.textContent = '';
                    s.classList.remove('f');
                  });
                  wrap.querySelectorAll('.ov-item').forEach((b) => b.classList.remove('done'));
                  msg.textContent = '';
                }, 900);
              }
            }
          });
        });
        return wrap;
      },
    });

    if (result === 'ok') solve();
  }

  ctx.interact.add({
    object: counter,
    radius: 2.6,
    label: 'چیدن سه چیز',
    enabled: () => collected.size === 3 && !solved,
    onUse: openPuzzle,
  });

  /* ---------- حل شدن ---------- */
  function solve() {
    if (solved) return;
    solved = true;
    pendingSolve = true;
    audio.chimeUp();
    ui.fragments(3);
    ui.card('خاطره', 'بازار نفس می‌کشد');
    ui.objective('انتخاب کن.');
    ui.subtitle('رنگ از زیر خاک برمی‌گردد. اولین باری است که کوچه چیزی را به یاد می‌آورد.', 5000);
    later(() => askChoice(), 5200);
  }

  /* ---------- انتخاب ---------- */
  async function askChoice() {
    const choice = await ui.overlay({
      title: 'کدام خاطره را برمی‌گردانی؟',
      desc: 'یک خاطره در بازار جا مانده. اما دو نسخه از آن هست.',
      actions: [
        { label: 'خاطره‌ی واقعی: دعوای او با مغازه‌دار', value: 'real' },
        { label: 'خاطره‌ی آرام: روزی که هیچ‌کس دعوا نکرد', value: 'soft', ghost: true },
      ],
    });
    if (!choice) return;
    st().flags.choice1 = choice;
    ctx.save();
    if (choice === 'real') {
      ui.subtitle('صدای شکستن چیزی. مغازه‌دار دستش را بالا می‌آورد. او فریاد می‌زند که مردم دروغ می‌گویند — و بعد ساکت می‌شود.', 6500);
    } else {
      ui.subtitle('مغازه‌دار می‌خندد و یک آب‌نبات می‌دهد. کوچه گرم می‌شود. چیزی در سینه‌ات می‌گوید این روز هرگز نبوده.', 6500);
    }
    pendingSolve = false;
    gateLight.intensity = 3.2;
    ui.objective('به سمت دروازه برو.');
    later(() => ui.showToast('دروازه باز شد.'), 1500);
  }

  /* ---------- دروازه ---------- */
  ctx.interact.add({
    object: gate,
    radius: 3.0,
    label: 'عبور از دروازه',
    enabled: () => solved && !pendingSolve,
    onUse() {
      ctx.next();
    },
  });

  return {
    group,
    colliders,
    bounds,
    spawn: { x: 0.4, z: 9.4, yaw: Math.PI },
    objective: 'از خانه بیرون آمدی. صدای زنگ را دنبال کن.',
    mood: 'cold',
    fragments: 0,
    fogDensity: 0.034,
    fogColor: 0x0a1220,
    bg: 0x070c15,
    start() {
      // چک‌پوینت = شروع مرحله: وضعیت داخلی این مرحله از نو
      const f = ctx.state().flags;
      delete f.m_toy;
      delete f.m_receipt;
      delete f.m_ribbon;
      delete f.marketNpc;
      delete f.choice1;
      ui.subtitle('بازار خاموش است. نه صدای چرخ‌دستی، نه بوی نان.', 4600);
      later(() => ui.subtitle('او گفته بود: «از زنگ بازار شروع کن.»', 4000), 4800);
      later(() => ui.objective('تکه‌های خاطره را پیدا کن (۰ از ۳).'), 1000);
    },
    update(dt, t) {
      // چرخش/شنا کردن اشیا
      items.forEach((it, i) => {
        if (!it.obj.visible) return;
        it.obj.position.y = it.baseY + Math.sin(t * 1.6 + i) * 0.02;
        it.obj.rotation.y += dt * 0.5;
        it.light.intensity = 1.1 + Math.sin(t * 2.2 + i) * 0.4;
      });
      driftDust(motes, dt, t);
      // نفس مغازه‌دار
      npc.rotation.y = Math.PI + Math.sin(t * 0.5) * 0.12;

      if (solved && colorT < 1) {
        colorT = Math.min(1, colorT + dt * 0.35);
        const c = colorT;
        key.color.lerpColors(new THREE.Color(0x8fa8cc), new THREE.Color(0xd9a86a), c);
        key.intensity = 0.9 + c * 1.1;
        warmLights.forEach((l) => (l.intensity = c * 5.5));
        lanterns.forEach((l) => {
          l.light.intensity = l.base + c * 4.5;
          l.bulb.material.emissiveIntensity = 0.4 + c * 2;
        });
        ctx.scene.fog.density = 0.05 - c * 0.03;
        ctx.scene.fog.color.lerpColors(new THREE.Color(0x0a1220), new THREE.Color(0x1b1410), c);
        ctx.scene.background.lerpColors(new THREE.Color(0x070c15), new THREE.Color(0x150f0c), c);
        ui.warmth(c * 0.5);
      }
    },
    dispose() {
      timers.forEach(clearTimeout);
      ui.warmth(0);
    },
  };
}
