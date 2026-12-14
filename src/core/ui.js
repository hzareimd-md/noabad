/* رابط کاربری: هدف، زیرنویس، اعلان تعامل، کارت خاطره، محو، مودال، پایان */

const $ = (id) => document.getElementById(id);

export function createUI() {
  const el = {
    objective: $('objective'),
    objText: $('objText'),
    prompt: $('prompt'),
    promptText: $('promptText'),
    subtitle: $('subtitle'),
    card: $('memoryCard'),
    cardT: document.querySelector('#memoryCard .t'),
    cardS: document.querySelector('#memoryCard .s'),
    fade: $('fade'),
    warmth: $('warmth'),
    start: $('start'),
    help: $('help'),
    ending: $('ending'),
    endingText: $('endingText'),
    hud: $('hud'),
    fragments: document.querySelectorAll('#fragments .dot'),
    fragBox: document.getElementById('fragments'),
    loading: $('loading'),
  };

  /* CSS تکمیلی */
  const style = document.createElement('style');
  style.textContent = `
  .ov-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px}
  .ov-actions button{min-width:180px;max-width:300px;line-height:1.7}
  .ov-note{font-size:12.5px;color:#7c879b;max-width:520px;line-height:1.9;margin-top:2px}
  .ov-grid{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:4px}
  .ov-item{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;
    padding:14px 18px;min-width:130px;cursor:pointer;color:#e9edf5;font-family:var(--f-body);font-size:14.5px;
    transition:.18s;display:flex;flex-direction:column;align-items:center;gap:8px}
  .ov-item:hover{background:rgba(232,200,133,.15);border-color:rgba(232,200,133,.55);transform:translateY(-2px)}
  .ov-item.done{opacity:.35;pointer-events:none}
  .ov-item .ico{font-size:26px;line-height:1}
  .ov-slots{display:flex;gap:10px;justify-content:center;margin-top:6px}
  .ov-slot{width:60px;height:60px;border-radius:12px;border:1px dashed rgba(255,255,255,.28);
    display:flex;align-items:center;justify-content:center;font-size:24px;color:#e9edf5}
  .ov-slot.f{border-style:solid;border-color:rgba(232,200,133,.6);background:rgba(232,200,133,.1)}
  .ov-msg{font-size:13px;color:#e8b457;height:18px}
  #toast{position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:22;
    background:rgba(10,14,22,.9);border:1px solid rgba(255,255,255,.14);border-radius:10px;
    padding:9px 18px;font-size:13.5px;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80vw;text-align:center}
  #toast.on{opacity:1}
  `;
  document.head.appendChild(style);

  const toast = document.createElement('div');
  toast.id = 'toast';
  document.body.appendChild(toast);

  /* ---------- زیرنویس با صف ---------- */
  const queue = [];
  let showing = false;

  function pump() {
    if (showing || !queue.length) return;
    showing = true;
    const { text, ms, cls } = queue.shift();
    el.subtitle.innerHTML = text;
    el.subtitle.className = 'show' + (cls ? ' ' + cls : '');
    setTimeout(() => {
      el.subtitle.className = cls || '';
      setTimeout(() => {
        showing = false;
        pump();
      }, 380);
    }, ms);
  }

  function subtitle(text, ms = 4200) {
    queue.push({ text, ms });
    if (queue.length > 6) queue.splice(0, queue.length - 6);
    pump();
  }

  function clearSubtitles() {
    queue.length = 0;
    el.subtitle.className = '';
    showing = false;
  }

  /* ---------- هدف ---------- */
  function objective(text) {
    if (!text) {
      el.objective.style.opacity = '0';
      return;
    }
    el.objText.textContent = text;
    el.objective.style.opacity = '1';
  }

  /* ---------- اعلان تعامل ---------- */
  function prompt(text) {
    if (!text) {
      el.prompt.classList.remove('show');
      return;
    }
    el.promptText.textContent = text;
    el.prompt.classList.add('show');
  }

  /* ---------- تکه‌های خاطره ---------- */
  function fragments(n) {
    if (el.fragBox) el.fragBox.style.display = n > 0 ? '' : 'none';
    el.fragments.forEach((d, i) => d.classList.toggle('on', i < n));
  }

  /* ---------- کارت خاطره ---------- */
  let cardTimer = null;
  function card(title, sub = '', ms = 3200) {
    el.cardT.textContent = title;
    el.cardS.textContent = sub;
    el.card.classList.add('show');
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => el.card.classList.remove('show'), ms);
  }

  /* ---------- محو ---------- */
  function fade(on, ms = 900) {
    el.fade.style.transition = `opacity ${ms}ms ease`;
    el.fade.classList.toggle('on', !!on);
    return new Promise((r) => setTimeout(r, ms));
  }

  /* ---------- گرمی ---------- */
  function warmth(v) {
    el.warmth.style.opacity = String(v);
  }

  /* ---------- توست ---------- */
  let toastTimer = null;
  function showToast(text, ms = 2600) {
    toast.textContent = text;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), ms);
  }

  /* ---------- مودال ---------- */
  let modalHooks = { onOpen: null, onClose: null };
  function overlay({ title, desc = '', body = '', actions = [] }) {
    return new Promise((resolve) => {
      modalHooks.onOpen?.();
      const wrap = document.createElement('div');
      wrap.className = 'overlay';
      wrap.style.zIndex = '40';
      wrap.innerHTML = `
        ${title ? `<h3>${title}</h3>` : ''}
        ${desc ? `<p>${desc}</p>` : ''}
        <div class="ov-body"></div>
        <div class="ov-actions"></div>`;
      const bodyEl = wrap.querySelector('.ov-body');
      const actEl = wrap.querySelector('.ov-actions');

      const close = (v) => {
        wrap.style.opacity = '0';
        wrap.style.transition = 'opacity .18s';
        setTimeout(() => wrap.remove(), 180);
        modalHooks.onClose?.();
        resolve(v);
      };

      if (typeof body === 'string') bodyEl.innerHTML = body;
      else if (typeof body === 'function') bodyEl.appendChild(body(close));
      else if (body instanceof Node) bodyEl.appendChild(body);

      actions.forEach((a) => {
        const b = document.createElement('button');
        b.textContent = a.label;
        if (a.ghost) b.className = 'ghost';
        b.addEventListener('click', () => close(a.value));
        actEl.appendChild(b);
      });

      document.body.appendChild(wrap);
      requestAnimationFrame(() => {
        wrap.style.opacity = '1';
      });
    });
  }

  function hideStart() {
    el.start.classList.add('hidden');
    el.hud.classList.remove('hidden');
  }
  function showStart() {
    el.start.classList.remove('hidden');
    el.hud.classList.add('hidden');
  }
  function showHelp(v) {
    el.help.classList.toggle('hidden', !v);
  }
  function showEnding(title, text, color = '#f0d9a4') {
    el.ending.classList.remove('hidden');
    el.ending.querySelector('h3').textContent = title;
    el.ending.querySelector('h3').style.color = color;
    el.endingText.textContent = text;
  }
  function hideEnding() {
    el.ending.classList.add('hidden');
  }

  return {
    el,
    subtitle,
    clearSubtitles,
    objective,
    prompt,
    fragments,
    card,
    fade,
    warmth,
    showToast,
    overlay,
    hideStart,
    showStart,
    showHelp,
    showEnding,
    hideEnding,
    set modalHooks(v) {
      modalHooks = { onOpen: v?.onOpen ?? null, onClose: v?.onClose ?? null };
    },
    setLoading(t) {
      if (el.loading) el.loading.textContent = t;
    },
  };
}
