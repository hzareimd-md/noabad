import * as THREE from 'three';

/* ---------- ریاضی ---------- */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const smooth = (t) => t * t * (3 - 2 * t);

/* ---------- متریال ---------- */
export function M(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    map: o.map ?? null,
    roughness: o.rough ?? 0.92,
    metalness: o.metal ?? 0,
    flatShading: o.flat !== false,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.ei ?? 0,
    side: o.side ?? THREE.FrontSide,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
    depthWrite: o.depthWrite ?? true,
  });
}

const texCache = new Map();

export function noiseTexture(base, amount = 0.13, size = 128) {
  const key = `${base}:${amount}:${size}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#' + (base >>> 0).toString(16).padStart(6, '0');
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() * 2 - 1) * 255 * amount;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i + 1] = clamp(d[i + 1] + n, 0, 255);
    d[i + 2] = clamp(d[i + 2] + n, 0, 255);
  }
  g.putImageData(img, 0, 0);
  // خطوط ظریفِ قلم‌مو مانند
  g.globalAlpha = 0.06;
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
    g.lineWidth = Math.random() * 2 + 0.4;
    g.beginPath();
    g.moveTo(Math.random() * size, Math.random() * size);
    g.lineTo(Math.random() * size, Math.random() * size);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

export function Mtex(color, amount = 0.13, repeat = [1, 1], o = {}) {
  const tex = noiseTexture(color, amount).clone();
  tex.needsUpdate = true;
  tex.repeat.set(repeat[0], repeat[1]);
  return M(0xffffff, { ...o, map: tex });
}

/* ---------- هندسه ---------- */
export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cyl(rt, rb, h, seg, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function plane(w, h, material, x = 0, y = 0, z = 0, rx = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  m.receiveShadow = true;
  return m;
}

export function addCollider(list, x, z, w, d, y0 = 0, y1 = 3.4) {
  list.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2, y0, z - d / 2),
      new THREE.Vector3(x + w / 2, y1, z + d / 2),
    ),
  );
}

/* ---------- اتاق ---------- */
export function makeRoom({ w = 9, d = 7, h = 3.6, floor = 0x2b3039, wall = 0x3a4250, ceil = 0x22262e } = {}) {
  const g = new THREE.Group();
  const colliders = [];

  const floorMat = Mtex(floor, 0.12, [w / 1.6, d / 1.6]);
  const wallMat = Mtex(wall, 0.1, [w / 2, h / 2]);

  const f = plane(w, d, floorMat, 0, 0, 0, -Math.PI / 2);
  g.add(f);

  const c = plane(w, d, M(ceil, { side: THREE.DoubleSide }), 0, h, 0, Math.PI / 2);
  g.add(c);

  // دیوارها
  const t = 0.16;
  const north = box(w, h, t, wallMat, 0, h / 2, -d / 2);
  const south = box(w, h, t, wallMat, 0, h / 2, d / 2);
  const west = box(t, h, d, wallMat, -w / 2, h / 2, 0);
  const east = box(t, h, d, wallMat, w / 2, h / 2, 0);
  g.add(north, south, west, east);

  // قرنیز
  const trimMat = M(0x4a4133);
  const trimH = 0.12;
  g.add(box(w, trimH, 0.05, trimMat, 0, trimH / 2, -d / 2 + t / 2 + 0.02));
  g.add(box(0.05, trimH, d, trimMat, -w / 2 + t / 2 + 0.02, trimH / 2, 0));
  g.add(box(0.05, trimH, d, trimMat, w / 2 - t / 2 - 0.02, trimH / 2, 0));

  addCollider(colliders, 0, -d / 2, w, t + 0.4);
  addCollider(colliders, 0, d / 2, w, t + 0.4);
  addCollider(colliders, -w / 2, 0, t + 0.4, d);
  addCollider(colliders, w / 2, 0, t + 0.4, d);

  return {
    group: g,
    colliders,
    bounds: { minX: -w / 2 + 0.6, maxX: w / 2 - 0.6, minZ: -d / 2 + 0.6, maxZ: d / 2 - 0.6, h },
  };
}

/* ---------- مه و غبار ---------- */
function dotTexture() {
  if (dotTexture._t) return dotTexture._t;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  dotTexture._t = new THREE.CanvasTexture(c);
  return dotTexture._t;
}

export function dust(count = 220, area = 8, color = 0xffd9a0, size = 0.035) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * area;
    pos[i * 3 + 1] = Math.random() * 3;
    pos[i * 3 + 2] = (Math.random() - 0.5) * area;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: dotTexture(),
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    alphaTest: 0.01,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData.dust = true;
  pts.userData.base = pos.slice();
  return pts;
}

/* ---------- متن روی بوم ---------- */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function textPlane(text, { w = 2, h = 0.5, color = '#e8dcc0', bg = 'rgba(0,0,0,0)', size = 64, font = 'Vazirmatn, Tahoma, sans-serif' } = {}) {
  const tex = canvasTexture(Math.round(w * 200), Math.round(h * 200), (g, W, H) => {
    if (bg !== 'rgba(0,0,0,0)') {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = color;
    g.font = `700 ${size}px ${font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = 'rtl';
    g.fillText(text, W / 2, H / 2);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

/* ---------- نور ---------- */
export function pointLight(color, intensity, distance, x, y, z) {
  const l = new THREE.PointLight(color, intensity, distance, 2);
  l.position.set(x, y, z);
  return l;
}

export function keyLight(color = 0xbcd2f0, intensity = 1.6) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(6, 12, 5);
  l.castShadow = true;
  l.shadow.mapSize.set(1024, 1024);
  l.shadow.camera.near = 1;
  l.shadow.camera.far = 45;
  l.shadow.camera.left = -14;
  l.shadow.camera.right = 14;
  l.shadow.camera.top = 14;
  l.shadow.camera.bottom = -14;
  l.shadow.bias = -0.0015;
  l.shadow.normalBias = 0.03;
  return l;
}

/* ---------- در ---------- */
export function makeDoor({ w = 1.1, h = 2.2, color = 0x6b5439 } = {}) {
  const g = new THREE.Group();
  const wood = Mtex(color, 0.16, [1, 2]);
  const panel = box(w, h, 0.09, wood, 0, h / 2, 0);
  g.add(panel);
  const frame = M(0x3c2f22);
  g.add(box(w + 0.16, 0.1, 0.14, frame, 0, h + 0.02, 0));
  g.add(box(0.1, h + 0.1, 0.14, frame, -w / 2 - 0.05, h / 2, 0));
  g.add(box(0.1, h + 0.1, 0.14, frame, w / 2 + 0.05, h / 2, 0));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), M(0xd8b46a, { metal: 0.7, rough: 0.35 }));
  knob.position.set(-w * 0.34, h * 0.48, 0.1);
  g.add(knob);
  return g;
}

/* ---------- انیمیشن گره‌ها ---------- */
export function driftDust(points, dt, t) {
  const a = points.geometry.attributes.position;
  const base = points.userData.base;
  for (let i = 0; i < a.count; i++) {
    const b = i * 3;
    a.array[b] = base[b] + Math.sin(t * 0.6 + i) * 0.25;
    a.array[b + 1] = base[b + 1] + Math.sin(t * 0.9 + i * 1.7) * 0.18;
    a.array[b + 2] = base[b + 2] + Math.cos(t * 0.5 + i * 0.7) * 0.25;
  }
  a.needsUpdate = true;
}
