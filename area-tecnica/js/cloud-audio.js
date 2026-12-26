/* =====================================================================
   1. CLOUDSYNC (localStorage + API Portal + TravessiaPortal + postMessage)
   ===================================================================== */
const CloudSync = (() => {
  const SLUG = 'area-tecnica';
  const KEY = 'travessia_area_tecnica_v5';
  const SOUND_KEY = 'travessia_area_tecnica_sound';
  const SPEED_KEY = 'travessia_area_tecnica_speed';
  let mode = 'local';
  let connected = false;
  let onOfflineFallback = null;
  let lastOfflineNotify = 0;

  function setOnOfflineFallback(fn) {
    onOfflineFallback = typeof fn === 'function' ? fn : null;
  }

  function notifyOffline() {
    if (!onOfflineFallback) return;
    const now = Date.now();
    if (now - lastOfflineNotify < 30_000) return;
    lastOfflineNotify = now;
    try { onOfflineFallback(); } catch (e) {}
  }

  function setBadge(state) {
    mode = state;
    const txt = state === 'cloud' ? '☁️ Salvo' : state === 'saving' ? '⏳ Salvando...' : '💾 Local';
    ['homeSyncBadge', 'hdrSyncBadge'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = txt;
      el.classList.toggle('local', state !== 'cloud');
    });
  }

  async function connect() {
    connected = true;
    try {
      const res = await fetch(`/api/games/${SLUG}/progress`, { method: 'GET', credentials: 'include' });
      if (res.ok) { setBadge('cloud'); return true; }
    } catch (e) {}
    setBadge('local');
    return false;
  }

  async function load() {
    let local = null;
    try { const raw = localStorage.getItem(KEY); if (raw) local = JSON.parse(raw); } catch (e) {}
    try {
      if (window.TravessiaPortal && typeof window.TravessiaPortal.loadProgress === 'function') {
        const p = await window.TravessiaPortal.loadProgress(SLUG);
        if (p && p.myClubId) { setBadge('cloud'); return p; }
      }
    } catch (e) {}
    try {
      const res = await fetch(`/api/games/${SLUG}/progress`, { method: 'GET', credentials: 'include' });
      if (res.ok) {
        const j = await res.json();
        const d = j && (j.payload || j.data || j);
        if (d && d.myClubId) {
          setBadge('cloud');
          try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
          return d;
        }
      }
    } catch (e) {}
    setBadge('local');
    return local;
  }

  async function save(payload) {
    if (!payload) return;
    const data = { ...payload, updatedAt: Date.now() };
    setBadge('saving');
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'TRAVESSIA_SAVE', slug: SLUG, payload: data }, '*');
      }
    } catch (e) {}
    try {
      if (window.TravessiaPortal && typeof window.TravessiaPortal.saveProgress === 'function') {
        await window.TravessiaPortal.saveProgress(SLUG, data);
        setBadge('cloud');
        return;
      }
    } catch (e) {}
    try {
      const res = await fetch(`/api/games/${SLUG}/progress`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: data })
      });
      if (res.ok) { setBadge('cloud'); return; }
    } catch (e) {}
    setBadge('local');
    notifyOffline();
  }

  function clearLocal() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function getSound() { try { const v = localStorage.getItem(SOUND_KEY); return v === null ? true : v === '1'; } catch (e) { return true; } }
  function setSound(v) { try { localStorage.setItem(SOUND_KEY, v ? '1' : '0'); } catch (e) {} }
  function getSpeed() { try { const v = Number(localStorage.getItem(SPEED_KEY)); return [1,2,4].includes(v) ? v : 1; } catch (e) { return 1; } }
  function setSpeed(v) { try { localStorage.setItem(SPEED_KEY, String(v)); } catch (e) {} }
  function getStatus() { return mode; }

  const api = { connect, save, load, clearLocal, getSound, setSound, getSpeed, setSpeed, getStatus, setOnOfflineFallback };
  window.AreaTecnicaCloudSync = { connect, save, load };
  return api;
})();

/* =====================================================================
   2. AUDIO ENGINE (Web Audio API — zero arquivos externos)
   ===================================================================== */
const AudioFX = (() => {
  let ctx = null;
  let on = CloudSync.getSound();
  const getCtx = () => {
    if (!on) return null;
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const tone = (freq, dur, type = 'triangle', vol = 0.07, delay = 0) => {
    const c = getCtx(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  };
  return {
    isOn: () => on,
    toggle: () => { on = !on; CloudSync.setSound(on); if (on) tone(520, 0.05); return on; },
    click: () => tone(540, 0.045, 'triangle', 0.06),
    post: () => { tone(210, 0.16, 'sawtooth', 0.09); tone(160, 0.25, 'sine', 0.07, 0.05); },
    whistle: (long = false) => {
      const d = long ? 0.42 : 0.2;
      tone(2760, d, 'sine', 0.07); tone(2830, d, 'sine', 0.05);
    },
    goal: () => {
      const c = getCtx(); if (!c) return;
      const dur = 1.2, buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * 0.45;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, c.currentTime);
      g.gain.linearRampToValueAtTime(0.14, c.currentTime + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(f); f.connect(g); g.connect(c.destination); src.start();
      [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => tone(fr, 0.45, 'triangle', 0.06, i * 0.06));
    },
    fanfare: () => { [523, 659, 784, 1046, 784, 1046].forEach((fr, i) => tone(fr, 0.26, 'triangle', 0.08, i * 0.13)); }
  };
})();

export { CloudSync, AudioFX };
