import * as THREE from 'three';
import { M, cyl, box, clamp, lerp } from './common.js';

/* ---------- ساخت آوا ---------- */
export function buildAva() {
  const root = new THREE.Group();
  const coat = M(0x53627a, { rough: 0.92 });
  const coatDark = M(0x3f4b60);
  const skin = M(0xd9b79c, { rough: 0.86 });
  const hair = M(0x241f26, { rough: 0.96 });
  const boot = M(0x282b31);
  const scarf = M(0x8d7f6a);
  const ribbonM = M(0xe0ad4e, { emissive: 0x6a3f08, ei: 0.45, rough: 0.6 });

  // پالتوی بلند
  const skirt = cyl(0.3, 0.44, 0.62, 8, coat, 0, 0.72, 0);
  const torso = cyl(0.25, 0.3, 0.62, 8, coat, 0, 1.28, 0);
  root.add(skirt, torso);

  // نور نرم همراهِ آوا تا در صحنه‌های تاریک خوانا بماند
  const fill = new THREE.PointLight(0xcfdcf0, 1.9, 5.2, 2);
  fill.position.set(0, 2.5, 0.75);
  root.add(fill);

  // یقه و شال
  const collar = cyl(0.27, 0.25, 0.13, 8, coatDark, 0, 1.58, 0);
  const scarfM = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 12), scarf);
  scarfM.position.set(0, 1.6, 0);
  scarfM.rotation.x = Math.PI / 2;
  scarfM.castShadow = true;
  root.add(collar, scarfM);

  // گردن و سر
  root.add(cyl(0.08, 0.09, 0.12, 8, skin, 0, 1.67, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skin);
  head.position.set(0, 1.84, 0.01);
  head.scale.set(0.92, 1.05, 0.95);
  head.castShadow = true;
  root.add(head);

  // مو
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
  hairCap.position.set(0, 1.86, 0);
  hairCap.rotation.x = -0.12;
  hairCap.castShadow = true;
  root.add(hairCap);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hair);
  bun.position.set(0, 1.83, -0.2);
  bun.castShadow = true;
  root.add(bun);

  // چشم‌ها (خیلی ساده)
  const eyeM = M(0x1a1620);
  [-0.072, 0.072].forEach((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeM);
    e.position.set(x, 1.85, 0.176);
    root.add(e);
  });

  // پاها
  const legGeo = new THREE.CylinderGeometry(0.062, 0.055, 0.62, 7);
  const bootGeo = new THREE.BoxGeometry(0.15, 0.19, 0.29);
  const legs = [];
  [-0.12, 0.12].forEach((x, i) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.72, 0);
    const leg = new THREE.Mesh(legGeo, M(0x3a4250));
    leg.position.y = -0.31;
    leg.castShadow = true;
    const bootM = new THREE.Mesh(bootGeo, boot);
    bootM.position.set(0, -0.63, 0.05);
    bootM.castShadow = true;
    hip.add(leg, bootM);
    root.add(hip);
    legs.push(hip);
  });

  // دست‌ها
  const armGeo = new THREE.CylinderGeometry(0.058, 0.05, 0.54, 7);
  const hands = [];
  [-0.3, 0.3].forEach((x, i) => {
    const sh = new THREE.Group();
    sh.position.set(x, 1.5, 0);
    const arm = new THREE.Mesh(armGeo, coatDark);
    arm.position.y = -0.27;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skin);
    hand.position.y = -0.56;
    hand.castShadow = true;
    sh.add(arm, hand);
    root.add(sh);
    hands.push(sh);
  });

  // دستبند زرد روی مچ چپ (index 0 = سمت چپ بدن؟)
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 12), ribbonM);
  ribbon.position.set(0, -0.5, 0);
  ribbon.rotation.x = Math.PI / 2;
  hands[0].add(ribbon);
  ribbon.visible = false;

  root.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false;
  });

  return { root, legs, hands, ribbon, head, torso };
}

/* ---------- کنترلر ---------- */
export function createPlayer(scene) {
  const rig = buildAva();
  scene.add(rig.root);

  const p = {
    pos: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    camYaw: 0,
    camDist: 4.4,
    camPitch: 0.22,
    speed: 0,
    walkPhase: 0,
    stepFlag: false,
    moving: false,
    root: rig.root,
    ribbon: rig.ribbon,
    radius: 0.34,
  };

  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const camHit = new THREE.Vector3();
  const camRay = new THREE.Ray();
  let camInit = false;
  let bobT = 0;

  function setRibbon(v) {
    rig.ribbon.visible = !!v;
  }

  function teleport({ x = 0, z = 0, yaw = 0 }) {
    p.pos.set(x, 0, z);
    p.yaw = yaw;
    p.camYaw = yaw + Math.PI;
    p.speed = 0;
    p.walkPhase = 0;
    rig.root.position.copy(p.pos);
    rig.root.rotation.y = p.yaw;
    camInit = false;
  }

  function blocked(x, z, colliders) {
    const r = p.radius;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      const cx = clamp(x, b.min.x, b.max.x);
      const cz = clamp(z, b.min.z, b.max.z);
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  function update(dt, input, camera, colliders, bounds) {
    const mouse = input.consumeMouse();
    if (input.locked || input.mouse.locked) {
      p.camYaw -= mouse.dx * 0.0023;
      p.camPitch = clamp(p.camPitch + mouse.dy * 0.0017, -0.18, 0.5);
    }

    const axis = input.moveAxis();
    const run = input.running();
    const maxSpeed = run ? 5.2 : 2.7;

    // جهت حرکت نسبت به دوربین
    const fx = -Math.sin(p.camYaw);
    const fz = -Math.cos(p.camYaw);
    const rx = Math.cos(p.camYaw);
    const rz = -Math.sin(p.camYaw);

    let mx = fx * axis.y + rx * axis.x;
    let mz = fz * axis.y + rz * axis.x;
    const ml = Math.hypot(mx, mz);
    p.moving = ml > 0.02;

    if (p.moving) {
      mx /= ml;
      mz /= ml;
      const target = maxSpeed * Math.min(1, ml);
      p.speed = lerp(p.speed, target, 1 - Math.exp(-9 * dt));
      const d = p.speed * dt;
      const nx = p.pos.x + mx * d;
      const nz = p.pos.z + mz * d;
      if (!blocked(nx, p.pos.z, colliders)) p.pos.x = nx;
      if (!blocked(p.pos.x, nz, colliders)) p.pos.z = nz;

      // چرخش نرم به سمت حرکت
      const want = Math.atan2(mx, mz);
      let diff = want - p.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += diff * Math.min(1, 12 * dt);
    } else {
      p.speed = lerp(p.speed, 0, 1 - Math.exp(-12 * dt));
    }

    if (bounds) {
      p.pos.x = clamp(p.pos.x, bounds.minX, bounds.maxX);
      p.pos.z = clamp(p.pos.z, bounds.minZ, bounds.maxZ);
    }

    // انیمیشن
    const sp = p.speed / 5.2;
    if (p.moving) {
      const prev = p.walkPhase;
      p.walkPhase += dt * (5 + p.speed * 2.1);
      if (Math.floor(prev / Math.PI) !== Math.floor(p.walkPhase / Math.PI)) p.stepFlag = true;
    } else {
      p.walkPhase = lerp(p.walkPhase, Math.round(p.walkPhase / Math.PI) * Math.PI, 1 - Math.exp(-8 * dt));
    }
    const sw = Math.sin(p.walkPhase) * (0.28 + sp * 0.5);
    rig.legs[0].rotation.x = sw;
    rig.legs[1].rotation.x = -sw;
    rig.hands[0].rotation.x = -sw * 0.7;
    rig.hands[1].rotation.x = sw * 0.7;
    bobT += dt;
    const bob = Math.abs(Math.sin(p.walkPhase)) * 0.035 * (p.moving ? 1 : 0);
    rig.root.position.set(p.pos.x, p.pos.y + bob + Math.sin(bobT * 1.4) * 0.006, p.pos.z);
    rig.root.rotation.y = p.yaw;
    rig.head.rotation.x = Math.sin(bobT * 0.9) * 0.02;

    // دوربین — در حالت عمودی (موبایل) کمی دورتر می‌رود تا آوا قاب را پر نکند
    const aspect = camera.aspect || 16 / 9;
    const portraitBoost = aspect < 1 ? Math.min(1.55, 1 + (1 - aspect) * 1.1) : 1;
    const dist = (p.camDist || 4.4) * portraitBoost;
    const height = clamp(1.35 + Math.sin(p.camPitch) * dist, 0.6, 3.15);
    const horiz = Math.cos(p.camPitch) * dist;
    const rs = Math.cos(p.camYaw);
    const rc = -Math.sin(p.camYaw);
    camPos.set(
      p.pos.x + Math.sin(p.camYaw) * horiz + rs * 0.72,
      height,
      p.pos.z + Math.cos(p.camYaw) * horiz + rc * 0.72,
    );
    camTarget.set(p.pos.x + rs * 0.1, p.pos.y + 1.42, p.pos.z + rc * 0.1);

    // جلوگیری از رفتن دوربین داخل دیوار
    camDir.copy(camPos).sub(camTarget);
    const fullD = camDir.length();
    if (fullD > 0.001) {
      camDir.divideScalar(fullD);
      camRay.set(camTarget, camDir);
      let maxD = fullD;
      for (let i = 0; i < colliders.length; i++) {
        const hp = camRay.intersectBox(colliders[i], camHit);
        if (hp) {
          const d = hp.distanceTo(camTarget);
          if (d < maxD) maxD = d;
        }
      }
      if (maxD < fullD) camPos.copy(camTarget).addScaledVector(camDir, Math.max(1.1, maxD - 0.22));
    }

    if (!camInit) {
      camera.position.copy(camPos);
      camInit = true;
    } else {
      const k = 1 - Math.exp(-11 * dt);
      camera.position.lerp(camPos, k);
    }
    // نگاه نرم
    camera.lookAt(camTarget.x, camTarget.y + 0.05, camTarget.z);

    return p;
  }

  p.update = update;
  p.teleport = teleport;
  p.setRibbon = setRibbon;
  p.rig = rig;
  Object.defineProperty(p, 'position', { get: () => p.pos });
  return p;
}
