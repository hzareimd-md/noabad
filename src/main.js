import * as THREE from 'three';
import { createEngine } from './core/engine.js';
import { createUI } from './core/ui.js';
import { createInput } from './core/input.js';
import { createPlayer } from './core/player.js';
import { createInteractions } from './core/interact.js';
import * as audio from './core/audio.js';
import { load, save, clearSave, resetState, state } from './core/state.js';
import { createHome } from './world/home.js';
import { createMarket } from './world/market.js';
import { createMirrors } from './world/mirrors.js';
import { createBells } from './world/bells.js';
import { createForgotten } from './world/forgotten.js';
import { createFinale } from './world/finale.js';

const canvas = document.getElementById('c');
const engine = createEngine(canvas);
const ui = createUI();
const input = createInput(canvas);
const player = createPlayer(engine.scene);
const interact = createInteractions(ui);

const STAGES = [createHome, createMarket, createMirrors, createBells, createForgotten, createFinale];

let current = null;
let stageIndex = 0;
let running = false;
let paused = false;
let ended = false;
let modal = false;
let started = false;
let last = performance.now();
let time = 0;

const ctx = {
  engine,
  scene: engine.scene,
  camera: engine.camera,
  ui,
  audio,
  input,
  player,
  interact,
  state: () => state(),
  save,
  next: () => goto(stageIndex + 1),
  goto: (i) => goto(i),
  finish: (ending) => finish(ending),
};

/* ---------- پاک‌سازی صحنه ---------- */
function disposeGroup(g) {
  g.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        if (m.map && !m.map.userData?.shared) m.map.dispose();
        m.dispose();
      });
    }
    if (o.isPoints) {
      o.geometry?.dispose();
      o.material?.dispose();
    }
    if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
  });
}

/* ---------- رفتن به مرحله ---------- */
async function goto(i) {
  running = false;
  ended = false;
  ui.showHelp(false);
  ui.hideEnding();
  await ui.fade(true, 650);
  if (current) {
    engine.scene.remove(current.group);
    disposeGroup(current.group);
    try {
      current.dispose?.();
    } catch (e) {}
    current = null;
  }
  interact.clear();
  ui.clearSubtitles();

  if (i >= STAGES.length) {
    ui.showToast('پایان روایت — شهر حالا یادش می‌آید');
    finishingTransition = false;
    await ui.fade(false, 500);
    running = false;
    return;
  }

  stageIndex = i;
  save({ stage: i, ended: false });
  const factory = STAGES[i];
  current = factory(ctx);
  engine.scene.add(current.group);
  player.teleport(current.spawn);
  player.setRibbon(!!state().flags.bracelet);
  ui.objective(current.objective || '');
  ui.fragments(current.fragments || 0);
  audio.setMood(current.mood || 'cold');
  engine.scene.fog.density = current.fogDensity ?? 0.03;
  engine.scene.background.set(current.bg ?? 0x070a11);
  engine.scene.fog.color.set(current.fogColor ?? 0x0a1019);

  await ui.fade(false, 650);
  running = true;
  started = true;
  input.flush();
  try {
    current.start?.();
  } catch (e) {
    console.error('stage start failed', e);
  }
}

let finishingTransition = false;

/* ---------- مودال: قفل ماوس را آزاد کن تا دکمه‌ها کلیک شوند ---------- */
ui.modalHooks = {
  onOpen() {
    modal = true;
    interact.setPaused(true);
    input.unlock();
  },
  onClose() {
    modal = false;
    interact.setPaused(false);
    setTimeout(() => {
      if (running && !paused && !ended) input.lock();
    }, 60);
  },
};

/* ---------- پایان ---------- */
function finish(ending) {
  ended = true;
  running = false;
  save({ ended: true, stage: STAGES.length - 1 });
  ui.fade(true, 1400).then(() => {
    ui.objective(null);
    ui.prompt(null);
    ui.showEnding(ending.title, ending.text, ending.color || '#f0d9a4');
    input.unlock();
  });
}

/* ---------- توقف ---------- */
function setPaused(v) {
  if (!started || ended) return;
  paused = v;
  ui.showHelp(v);
  interact.setPaused(v);
  if (v) input.unlock();
  else {
    input.flush();
    input.lock();
  }
}

/* ---------- شروع ---------- */
function begin(stage = 0) {
  audio.initAudio();
  audio.resumeAudio();
  ui.hideStart();
  ui.setLoading('');
  input.lock();
  goto(stage);
}

const btnContinue = document.getElementById('btnContinue');

document.getElementById('btnStart').addEventListener('click', () => {
  const resumeFrom = state().stage;
  // شروع تازه: پیشرفت قبلی پاک می‌شود، ولی چک‌پوینت یعنی شروعِ مرحله، پس
  // فقط وقتی «شروع» زده شد واقعاً از صفر می‌رویم.
  if (resumeFrom > 0) {
    clearSave();
    resetState();
  }
  btnContinue.classList.add('hidden');
  begin(0);
});

document.getElementById('btnResume').addEventListener('click', () => setPaused(false));
document.getElementById('btnRestart').addEventListener('click', () => {
  clearSave();
  resetState();
  setPaused(false);
  goto(0);
});
const btnMute = document.getElementById('btnMute');
function syncMute() {
  btnMute.textContent = 'صدا: ' + (audio.isMuted() ? 'خاموش' : 'روشن');
}
btnMute.addEventListener('click', () => {
  audio.setMuted(!audio.isMuted());
  syncMute();
});
syncMute();

document.getElementById('btnAgain').addEventListener('click', () => {
  clearSave();
  resetState();
  ui.hideEnding();
  goto(0);
});

canvas.addEventListener('click', () => {
  if (started && !ended && !paused && !input.locked) input.lock();
});

/* ---------- حلقه بازی ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (running && !paused && current) {
    if (!modal) player.update(dt, input, engine.camera, current.colliders, current.bounds);
    interact.update(player.position);
    try {
      current.update?.(dt, time, player);
    } catch (e) {
      console.error('stage update failed', e);
    }

    if (player.stepFlag) {
      player.stepFlag = false;
      audio.step();
    }
    if (input.take('KeyF')) interact.use();
    if (input.take('KeyM')) {
      audio.setMuted(!audio.isMuted());
      syncMute();
    }
    if (input.take('Escape') && !modal) setPaused(true);
  }

  engine.render();
}

/* ---------- pause از دست دادن فوکوس ---------- */
window.addEventListener('blur', () => {
  if (running && !paused && !ended) setPaused(true);
});

load();
if (state().stage > 0 && !state().ended) {
  btnContinue.classList.remove('hidden');
  btnContinue.addEventListener('click', () => {
    const i = state().stage;
    btnContinue.classList.add('hidden');
    begin(i);
  });
}
requestAnimationFrame(frame);

/* قلاب تست */
window.__noabad = {
  THREE,
  engine,
  player,
  ui,
  input,
  goto,
  state,
  get stage() {
    return stageIndex;
  },
  get running() {
    return running;
  },
};
