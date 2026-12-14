/* صدا — کاملاً سنتز‌شده با WebAudio، بدون فایل خارجی */

let ac = null;
let master = null;
let drone = null;
let wind = null;
let noiseBuf = null;
let muted = false;
let ready = false;

function makeNoiseBuffer() {
  const len = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function initAudio() {
  if (ready) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ac.destination);
    noiseBuf = makeNoiseBuffer();

    // درونِ پایه: دو اسیلاتور بم + فیلتر
    const g = ac.createGain();
    g.gain.value = 0.06;
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420;
    filt.Q.value = 0.7;
    const o1 = ac.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 55;
    const o2 = ac.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 82.7;
    const o3 = ac.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = 110;
    const g3 = ac.createGain();
    g3.gain.value = 0.18;
    o1.connect(filt);
    o2.connect(filt);
    o3.connect(g3).connect(filt);
    filt.connect(g).connect(master);
    o1.start();
    o2.start();
    o3.start();

    // باد
    const wsrc = ac.createBufferSource();
    wsrc.buffer = noiseBuf;
    wsrc.loop = true;
    const wf = ac.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 620;
    wf.Q.value = 0.6;
    const wg = ac.createGain();
    wg.gain.value = 0.028;
    wsrc.connect(wf).connect(wg).connect(master);
    wsrc.start();

    drone = { gain: g, filter: filt };
    wind = { gain: wg, filter: wf };
    ready = true;
    return true;
  } catch (e) {
    return false;
  }
}

export function resumeAudio() {
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function setMuted(v) {
  muted = !!v;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ac.currentTime, 0.15);
  return muted;
}
export function isMuted() {
  return muted;
}

export function setMood(mood) {
  if (!ready) return;
  const t = ac.currentTime;
  if (mood === 'cold') {
    drone.gain.gain.setTargetAtTime(0.055, t, 1.5);
    drone.filter.frequency.setTargetAtTime(380, t, 1.5);
    wind.gain.gain.setTargetAtTime(0.03, t, 1.5);
  } else if (mood === 'warm') {
    drone.gain.gain.setTargetAtTime(0.085, t, 1.5);
    drone.filter.frequency.setTargetAtTime(950, t, 1.5);
    wind.gain.gain.setTargetAtTime(0.012, t, 1.5);
  } else if (mood === 'shadow') {
    drone.gain.gain.setTargetAtTime(0.1, t, 0.8);
    drone.filter.frequency.setTargetAtTime(180, t, 0.8);
    wind.gain.gain.setTargetAtTime(0.055, t, 0.8);
  } else if (mood === 'silent') {
    drone.gain.gain.setTargetAtTime(0.012, t, 0.4);
    wind.gain.gain.setTargetAtTime(0.006, t, 0.4);
  }
}

function env(node, t0, attack, decay, peak) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  node.connect(g);
  return g;
}

export function piano(freq = 440, dur = 1.6, vol = 0.14, delay = 0) {
  if (!ready) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = 'triangle';
  o.frequency.value = freq;
  const o2 = ac.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = freq * 2.002;
  const g2 = ac.createGain();
  g2.gain.value = 0.35;
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(out);
  o2.connect(g2).connect(out);
  out.connect(master);
  o.start(t0);
  o2.start(t0);
  o.stop(t0 + dur + 0.05);
  o2.stop(t0 + dur + 0.05);
}

export function bell(freq = 660, vol = 0.16, delay = 0) {
  if (!ready) return;
  const t0 = ac.currentTime + delay;
  const partials = [1, 2.01, 2.98, 4.12, 5.4];
  const amps = [1, 0.5, 0.33, 0.18, 0.1];
  partials.forEach((p, i) => {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * p;
    const g = ac.createGain();
    const d = 2.4 / (1 + i * 0.35);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol * amps[i], t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  });
}

export function noiseHit({ dur = 0.25, freq = 900, q = 1, vol = 0.08, type = 'bandpass', delay = 0 } = {}) {
  if (!ready) return;
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const step = () => noiseHit({ dur: 0.13, freq: 260, q: 0.8, vol: 0.045, type: 'lowpass' });
export const paper = () => noiseHit({ dur: 0.22, freq: 2600, q: 0.8, vol: 0.05, type: 'highpass' });
export const tapeNoise = () => noiseHit({ dur: 0.7, freq: 1800, q: 1.4, vol: 0.035 });

export function chimeUp() {
  if (!ready) return;
  piano(523.25, 1.8, 0.12, 0);
  piano(659.25, 1.8, 0.1, 0.14);
  piano(783.99, 2.2, 0.1, 0.28);
}

export function chimeDown() {
  if (!ready) return;
  piano(392, 1.4, 0.1, 0);
  piano(311.13, 1.8, 0.1, 0.16);
}

export function heartbeat() {
  if (!ready) return;
  const t0 = ac.currentTime;
  [0, 0.18].forEach((d) => {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(68, t0 + d);
    o.frequency.exponentialRampToValueAtTime(38, t0 + d + 0.16);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.12, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.22);
    o.connect(g).connect(master);
    o.start(t0 + d);
    o.stop(t0 + d + 0.3);
  });
}
