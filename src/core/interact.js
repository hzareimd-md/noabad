import * as THREE from 'three';

export function createInteractions(ui) {
  const items = [];
  const tmp = new THREE.Vector3();
  let current = null;
  let paused = false;

  function visibleInWorld(o) {
    let n = o;
    while (n) {
      if (!n.visible) return false;
      n = n.parent;
    }
    return true;
  }

  function add(opts) {
    const it = {
      object: opts.object,
      radius: opts.radius ?? 2.0,
      label: opts.label ?? 'تعامل',
      onUse: opts.onUse,
      once: !!opts.once,
      used: false,
      enabled: opts.enabled || null,
      require: opts.require || null,
    };
    items.push(it);
    return it;
  }

  function clear() {
    items.length = 0;
    current = null;
    ui.prompt(null);
  }

  function update(pos) {
    if (paused) {
      ui.prompt(null);
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const it of items) {
      if (it.once && it.used) continue;
      if (it.enabled && !it.enabled()) continue;
      if (!visibleInWorld(it.object)) continue;
      it.object.getWorldPosition(tmp);
      const dx = tmp.x - pos.x;
      const dz = tmp.z - pos.z;
      const dy = tmp.y - (pos.y + 1.0);
      const d = Math.sqrt(dx * dx + dz * dz + dy * dy * 0.35);
      if (d < it.radius && d < bestD) {
        bestD = d;
        best = it;
      }
    }
    if (best !== current) {
      current = best;
      ui.prompt(best ? best.label : null);
    }
  }

  function use() {
    if (!current) return false;
    if (current.once) {
      if (current.used) return false;
      current.used = true;
    }
    const fn = current.onUse;
    current = null;
    try {
      fn();
    } catch (e) {
      console.error('interaction failed', e);
    }
    return true;
  }

  return {
    add,
    clear,
    update,
    use,
    get current() {
      return current;
    },
    setPaused(v) {
      paused = v;
      if (v) ui.prompt(null);
    },
  };
}
