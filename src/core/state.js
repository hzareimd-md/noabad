// ذخیره‌سازی و وضعیت بازی — با fallback امن برای localStorage خراب
const KEY = 'noabad.save.v2';

export function freshState() {
  return {
    v: 2,
    stage: 0,            // 0 = نوار صوتی، 1 = خاطره‌ها، 2 = خروج
    frags: [],           // [0,1,2]
    flags: {},           // tapePlayed, braceletTaken, photoSeen, notebookSeen ...
    pos: null,           // {x,y,z} آخرین موقعیت
    muted: false,
    ended: false,
    t: Date.now()
  };
}

let _state = freshState();

export const state = () => _state;

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return _state;
    const s = JSON.parse(raw);
    if (!s || typeof s !== 'object' || s.v !== 2) return _state;
    if (!Array.isArray(s.frags)) s.frags = [];
    if (!s.flags || typeof s.flags !== 'object') s.flags = {};
    _state = { ...freshState(), ...s };
  } catch (e) {
    // localStorage مسدود یا داده خراب — بازی بدون save ادامه می‌دهد
  }
  return _state;
}

export function save(patch = {}) {
  Object.assign(_state, patch, { t: Date.now() });
  try { localStorage.setItem(KEY, JSON.stringify(_state)); } catch (e) {}
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  _state = freshState();
}

export function resetState() {
  _state = freshState();
}
