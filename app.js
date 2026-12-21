'use strict';
// ---------- State ----------
const DEFAULTS = {
  bpm: 80, beats: 4, levels: [2, 1, 1, 1], subdiv: '1', sound: 'click',
  vol: 80, subVol: 50, flash: false, countIn: false, theme: 'dark',
  trainer: { start: 60, target: 100, step: 5, bars: 4, enabled: false },
  timerMin: 0,
};
const MIN_BPM = 20, MAX_BPM = 300;
const KEY = 'gp.metronome.v1', PRESET_KEY = 'gp.presets.v1';
let S = load(KEY, DEFAULTS);
S = { ...DEFAULTS, ...S, trainer: { ...DEFAULTS.trainer, ...(S.trainer || {}) } };
function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const $ = id => document.getElementById(id);
// Other modules (scales.js) plug in here.
const Hooks = { beat() {}, frame() {}, start() {}, stop() {}, bpm() {} };

// ---------- Audio ----------
let ctx = null, master = null, noiseBuf = null;
function ensureAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  master.gain.value = (S.vol / 100) ** 2;
}

// kind: 'accent' | 'beat' | 'sub' | 'count'
function playSound(t, kind) {
  const gainVal = kind === 'accent' ? 1 : kind === 'sub' ? 0.55 * (S.subVol / 100) : 0.7;
  if (gainVal <= 0) return;
  const g = ctx.createGain(); g.connect(master);
  const env = (attack, decay) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainVal, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  };
  const osc = (type, freq, dur) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    o.connect(g); o.start(t); o.stop(t + dur + 0.02); return o;
  };
  const noise = (dur, filterType, freq) => {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
    n.connect(f); f.connect(g); n.start(t); n.stop(t + dur);
  };
  const pitch = { accent: 1.5, beat: 1, sub: 0.8, count: 1.25 }[kind];
  switch (S.sound) {
    case 'wood': env(0.001, 0.08); osc('sine', 900 * pitch, 0.1); osc('triangle', 1800 * pitch, 0.05); break;
    case 'beep': env(0.002, 0.07); osc('square', 880 * pitch, 0.09); break;
    case 'hat': env(0.001, kind === 'accent' ? 0.09 : 0.04); noise(0.1, 'highpass', 6000 * pitch); break;
    default: env(0.0005, 0.03); osc('square', 1600 * pitch, 0.04); noise(0.02, 'bandpass', 3000 * pitch);
  }
}

// ---------- Scheduler (Web Audio lookahead, so timing never drifts) ----------
const LOOKAHEAD_MS = 25, SCHEDULE_AHEAD = 0.12;
let running = false, timerId = null, nextTime = 0, beatIdx = 0, subIdx = 0;
let barsPlayed = 0, countInLeft = 0, timerEnd = 0, curBpm = S.bpm, queue = [];

function subCount() { return S.subdiv === 'swing' ? 2 : +S.subdiv; }
function subDur(sub) {
  const beat = 60 / curBpm;
  if (S.subdiv === 'swing') return sub === 0 ? beat * 2 / 3 : beat / 3;
  return beat / subCount();
}

function scheduler() {
  while (nextTime < ctx.currentTime + SCHEDULE_AHEAD) {
    const counting = countInLeft > 0;
    let kind = null;
    if (subIdx === 0) {
      if (counting) kind = 'count';
      else { const lv = S.levels[beatIdx] ?? 1; kind = lv === 2 ? 'accent' : lv === 1 ? 'beat' : null; }
    } else if (!counting) kind = 'sub';
    if (kind) playSound(nextTime, kind);
    if (subIdx === 0 && !counting) Hooks.beat(nextTime, 60 / curBpm, beatIdx);
    if (subIdx === 0) queue.push({ t: nextTime, beat: beatIdx, counting });

    nextTime += subDur(subIdx);
    subIdx++;
    if (subIdx >= subCount()) {
      subIdx = 0; beatIdx++;
      if (beatIdx >= S.beats) { beatIdx = 0; onBarEnd(); }
    }
  }
  if (timerEnd && ctx.currentTime >= timerEnd) { stop(); setStatus('Timer finished'); return; }
}

function onBarEnd() {
  if (countInLeft > 0) {
    countInLeft--;
    if (countInLeft === 0) startClocks(nextTime);
    return;
  }
  barsPlayed++;
  const tr = S.trainer;
  if (tr.enabled && barsPlayed % tr.bars === 0) {
    const dir = Math.sign(tr.target - curBpm);
    if (dir !== 0) {
      curBpm = dir > 0 ? Math.min(tr.target, curBpm + tr.step) : Math.max(tr.target, curBpm - tr.step);
      setBpm(curBpm);
    }
  }
}

function startClocks(at) {
  barsPlayed = 0;
  timerEnd = S.timerMin > 0 ? at + S.timerMin * 60 : 0;
}

function start() {
  ensureAudio();
  if (S.trainer.enabled) setBpm(S.trainer.start);
  curBpm = S.bpm;
  beatIdx = 0; subIdx = 0; queue = [];
  nextTime = ctx.currentTime + 0.08;
  countInLeft = S.countIn ? 1 : 0;
  if (!countInLeft) startClocks(nextTime); else timerEnd = 0;
  running = true;
  scheduler();
  timerId = setInterval(scheduler, LOOKAHEAD_MS);
  $('playBtn').textContent = '■ Stop'; $('playBtn').classList.add('running');
  Hooks.start();
  requestWakeLock();
  requestAnimationFrame(draw);
}

function stop() {
  running = false; clearInterval(timerId); timerId = null; timerEnd = 0; queue = [];
  $('playBtn').textContent = '▶ Start'; $('playBtn').classList.remove('running');
  document.querySelectorAll('.beat.on').forEach(b => b.classList.remove('on'));
  setStatus(''); $('timerLeft').textContent = '';
  releaseWakeLock();
  Hooks.stop();
}
const toggle = () => (running ? stop() : start());

// ---------- Visuals ----------
function draw() {
  if (!running) return;
  const now = ctx.currentTime;
  Hooks.frame(now);
  let item = null;
  while (queue.length && queue[0].t <= now) item = queue.shift();
  if (item) {
    const els = $('beats').children;
    for (let i = 0; i < els.length; i++) els[i].classList.toggle('on', i === item.beat);
    if (item.beat === 0 && S.flash && !item.counting) {
      const f = $('flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 60);
    }
    updateStatus(item.counting);
  }
  requestAnimationFrame(draw);
}

function updateStatus(counting) {
  if (counting) { setStatus('Count-in…'); return; }
  const parts = [];
  if (S.trainer.enabled) parts.push(curBpm >= S.trainer.target ? `Trainer: at target ${S.trainer.target}` : `Trainer: ${curBpm} → ${S.trainer.target}`);
  if (timerEnd) {
    const left = Math.max(0, timerEnd - ctx.currentTime);
    const txt = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left`;
    parts.push(txt); $('timerLeft').textContent = txt;
  }
  setStatus(parts.join(' · '));
}
const setStatus = s => { $('status').textContent = s; };

// ---------- Wake lock (keep phone screen on) ----------
let wakeLock = null;
async function requestWakeLock() { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {} }
function releaseWakeLock() { wakeLock?.release?.(); wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (running && document.visibilityState === 'visible') requestWakeLock(); });

// ---------- UI ----------
const TEMPO_NAMES = [[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [168, 'Allegro'], [200, 'Presto'], [999, 'Prestissimo']];
function setBpm(v) {
  v = clamp(Math.round(+v || S.bpm), MIN_BPM, MAX_BPM);
  S.bpm = v; curBpm = v;
  $('bpmInput').value = v; $('bpmSlider').value = v;
  $('tempoName').textContent = TEMPO_NAMES.find(([max]) => v < max)[1];
  save();
  Hooks.bpm(v);
}

function renderBeats() {
  const wrap = $('beats'); wrap.innerHTML = '';
  while (S.levels.length < S.beats) S.levels.push(1);
  S.levels.length = S.beats;
  S.levels.forEach((lv, i) => {
    const b = document.createElement('button');
    b.className = 'beat'; b.dataset.level = lv;
    b.setAttribute('aria-label', `Beat ${i + 1}: ${['muted', 'normal', 'accent'][lv]}`);
    b.onclick = () => { S.levels[i] = (lv + 2) % 3; save(); renderBeats(); };
    wrap.appendChild(b);
  });
}

// tap tempo
let taps = [];
function tap() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
  taps.push(now); if (taps.length > 6) taps.shift();
  if (taps.length >= 2) {
    const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    setBpm(60000 / avg);
  }
  const btn = $('tapBtn'); btn.style.borderColor = 'var(--accent)'; setTimeout(() => (btn.style.borderColor = ''), 100);
}

// presets
function presets() { return load(PRESET_KEY, []); }
function renderPresets() {
  const ul = $('presetList'); ul.innerHTML = '';
  const list = presets();
  if (!list.length) { ul.innerHTML = '<li class="small">No presets yet. Set it up the way you like, name it, and save.</li>'; return; }
  list.forEach((p, i) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = `${p.name} · ${p.s.bpm} BPM · ${p.s.beats}/4`;
    const loadBtn = document.createElement('button'); loadBtn.textContent = 'Load';
    loadBtn.onclick = () => { const wasRunning = running; if (wasRunning) stop(); S = { ...S, ...structuredClone(p.s) }; save(); syncUI(); };
    const del = document.createElement('button'); del.textContent = '✕'; del.title = 'Delete';
    del.onclick = () => { const l = presets(); l.splice(i, 1); localStorage.setItem(PRESET_KEY, JSON.stringify(l)); renderPresets(); };
    li.append(name, loadBtn, del); ul.appendChild(li);
  });
}
function savePreset() {
  const name = $('presetName').value.trim() || `${S.bpm} BPM`;
  const { theme, ...s } = S;
  const l = presets().filter(p => p.name !== name);
  l.push({ name, s: structuredClone(s) });
  localStorage.setItem(PRESET_KEY, JSON.stringify(l));
  $('presetName').value = ''; renderPresets();
}

function syncUI() {
  document.documentElement.classList.toggle('light', S.theme === 'light');
  setBpm(S.bpm);
  $('beatsSel').value = S.beats; $('subdivSel').value = S.subdiv; $('soundSel').value = S.sound;
  $('volSlider').value = S.vol; $('subVolSlider').value = S.subVol; $('flashChk').checked = S.flash;
  $('countInBtn').setAttribute('aria-pressed', S.countIn);
  $('trStart').value = S.trainer.start; $('trTarget').value = S.trainer.target;
  $('trStep').value = S.trainer.step; $('trBars').value = S.trainer.bars; $('trEnable').checked = S.trainer.enabled;
  $('timerMin').value = S.timerMin;
  renderBeats();
}

function init() {
  const sel = $('beatsSel');
  for (let i = 1; i <= 12; i++) sel.add(new Option(i, i));
  syncUI(); renderPresets();

  $('playBtn').onclick = toggle;
  $('tapBtn').onclick = tap;
  $('countInBtn').onclick = () => { S.countIn = !S.countIn; save(); syncUI(); };
  document.querySelectorAll('.step').forEach(b => (b.onclick = () => setBpm(S.bpm + +b.dataset.step)));
  $('bpmSlider').oninput = e => setBpm(e.target.value);
  $('bpmInput').onchange = e => setBpm(e.target.value);
  $('beatsSel').onchange = e => { S.beats = +e.target.value; if (beatIdx >= S.beats) beatIdx = 0; save(); renderBeats(); };
  $('subdivSel').onchange = e => { S.subdiv = e.target.value; subIdx = 0; save(); };
  $('soundSel').onchange = e => { S.sound = e.target.value; save(); };
  $('volSlider').oninput = e => { S.vol = +e.target.value; if (master) master.gain.value = (S.vol / 100) ** 2; save(); };
  $('subVolSlider').oninput = e => { S.subVol = +e.target.value; save(); };
  $('flashChk').onchange = e => { S.flash = e.target.checked; save(); };
  const tr = (id, key, min, max) => ($(id).onchange = e => { S.trainer[key] = clamp(+e.target.value || DEFAULTS.trainer[key], min, max); e.target.value = S.trainer[key]; save(); });
  tr('trStart', 'start', MIN_BPM, MAX_BPM); tr('trTarget', 'target', MIN_BPM, MAX_BPM); tr('trStep', 'step', 1, 50); tr('trBars', 'bars', 1, 64);
  $('trEnable').onchange = e => { S.trainer.enabled = e.target.checked; save(); };
  $('timerMin').onchange = e => { S.timerMin = clamp(+e.target.value || 0, 0, 180); e.target.value = S.timerMin; save(); };
  $('savePreset').onclick = savePreset;
  $('presetName').onkeydown = e => { if (e.key === 'Enter') savePreset(); };
  $('themeBtn').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; save(); syncUI(); };
  $('fullBtn').onclick = toggleFullscreen;

  document.addEventListener('keydown', e => {
    if (e.target.matches('input[type=text], input[type=number], select')) return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setBpm(S.bpm + (e.shiftKey ? 5 : 1)); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setBpm(S.bpm - (e.shiftKey ? 5 : 1)); }
    else if (e.key.toLowerCase() === 't') tap();
    else if (e.key.toLowerCase() === 'f') toggleFullscreen();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.GP = {
  Hooks, setBpm, toggle, save, syncUI,
  get S() { return S; },
  get running() { return running; },
  get ctx() { return ctx; },
  get master() { return master; },
};
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
init();
