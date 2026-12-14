/* ورودی: کیبورد + ماوس (pointer lock) + لمس حداقلی */

export function createInput(canvas) {
  const keys = new Set();
  const presses = new Map(); // کلید -> bool مصرف‌نشده
  const mouse = { dx: 0, dy: 0, locked: false, sensitivity: 1 };
  const listeners = [];
  const touch = { x: 0, y: 0, active: false, run: false, use: false };

  function press(code) {
    presses.set(code, (presses.get(code) || 0) + 1);
  }

  function onKeyDown(e) {
    const c = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
    if (!keys.has(c)) press(c);
    keys.add(c);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    if (!mouse.locked) return;
    mouse.dx += e.movementX * mouse.sensitivity;
    mouse.dy += e.movementY * mouse.sensitivity;
  }
  function onLockChange() {
    mouse.locked = document.pointerLockElement === canvas;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onLockChange);

  function lock() {
    if (canvas.requestPointerLock) {
      try {
        canvas.requestPointerLock();
      } catch (e) {}
    }
  }
  function unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /* ---------- لمس ---------- */
  let stick = null;
  let stickOrigin = null;
  const touchEl = document.getElementById('touch');
  const stickEl = document.getElementById('stick');
  const knob = stickEl ? stickEl.querySelector('i') : null;
  const btnUse = document.getElementById('btnUse');
  const btnRun = document.getElementById('btnRun');

  if (touchEl && matchMedia('(pointer: coarse)').matches) {
    touchEl.classList.remove('hidden');
    const startStick = (e) => {
      const t = e.changedTouches ? e.changedTouches[0] : e;
      stick = t.identifier;
      stickOrigin = { x: t.clientX, y: t.clientY };
      touch.active = true;
      e.preventDefault();
    };
    const moveStick = (e) => {
      if (!touch.active) return;
      for (const t of e.changedTouches || []) {
        if (t.identifier !== stick) continue;
        const dx = t.clientX - stickOrigin.x;
        const dy = t.clientY - stickOrigin.y;
        const r = 46;
        const len = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, len / r);
        touch.x = (dx / len) * k;
        touch.y = (dy / len) * k;
        if (knob) knob.style.transform = `translate(${(dx / len) * k * 34}px,${(dy / len) * k * 34}px)`;
      }
      e.preventDefault();
    };
    const endStick = () => {
      touch.active = false;
      touch.x = touch.y = 0;
      if (knob) knob.style.transform = '';
    };
    stickEl.addEventListener('touchstart', startStick, { passive: false });
    stickEl.addEventListener('touchmove', moveStick, { passive: false });
    stickEl.addEventListener('touchend', endStick);
    stickEl.addEventListener('touchcancel', endStick);
    if (btnUse)
      btnUse.addEventListener('touchstart', (e) => {
        press('KeyF');
        e.preventDefault();
      });
    if (btnRun)
      btnRun.addEventListener('touchstart', (e) => {
        touch.run = true;
        e.preventDefault();
      });
    if (btnRun)
      btnRun.addEventListener('touchend', (e) => {
        touch.run = false;
        e.preventDefault();
      });
  }

  return {
    keys,
    mouse,
    touch,
    lock,
    unlock,
    get locked() {
      return mouse.locked;
    },
    down(code) {
      return keys.has(code);
    },
    take(code) {
      const n = presses.get(code) || 0;
      if (n > 0) {
        presses.set(code, n - 1);
        return true;
      }
      return false;
    },
    consumeMouse() {
      const d = { dx: mouse.dx, dy: mouse.dy };
      mouse.dx = mouse.dy = 0;
      return d;
    },
    flush() {
      presses.clear();
      mouse.dx = mouse.dy = 0;
    },
    moveAxis() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
      if (touch.active) {
        x += touch.x;
        y -= touch.y;
      }
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      return { x, y };
    },
    running() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.run;
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      listeners.forEach((f) => f());
    },
  };
}
