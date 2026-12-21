'use strict';
// Scales: fretboard diagrams, play-along highlighting, daily shape rotation, clean-tempo log.
(() => {
const $ = id => document.getElementById(id);
const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const TUNING = [40, 45, 50, 55, 59, 64]; // MIDI, low E (index 0) to high e
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const INT = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

const SCALES = {
  minPent: { name: 'Minor pentatonic', iv: [0, 3, 5, 7, 10], nps: 2, desc: 'The rock and blues workhorse. Learn all 5 shapes and you can play anywhere on the neck.' },
  majPent: { name: 'Major pentatonic', iv: [0, 2, 4, 7, 9], nps: 2, desc: 'Bright, country and classic rock sound. Same 5 shapes as the minor pentatonic three frets lower, with a different root.' },
  blues: { name: 'Blues', iv: [0, 3, 5, 7, 10], nps: 2, blue: 6, desc: 'Minor pentatonic plus the ♭5 "blue note". Use it as a passing note, bend into it or slide through it.' },
  ionian: { name: 'Ionian (major)', iv: [0, 2, 4, 5, 7, 9, 11], nps: 3, desc: 'Mode 1: the major scale. Happy, resolved.' },
  dorian: { name: 'Dorian', iv: [0, 2, 3, 5, 7, 9, 10], nps: 3, desc: 'Mode 2: minor with a natural 6. Funky, jazzy minor (Santana, "Oye Como Va").' },
  phrygian: { name: 'Phrygian', iv: [0, 1, 3, 5, 7, 8, 10], nps: 3, desc: 'Mode 3: minor with a ♭2. Dark, Spanish and metal flavour.' },
  lydian: { name: 'Lydian', iv: [0, 2, 4, 6, 7, 9, 11], nps: 3, sharp4: true, desc: 'Mode 4: major with a ♯4. Dreamy, floating (film scores, Satriani).' },
  mixolydian: { name: 'Mixolydian', iv: [0, 2, 4, 5, 7, 9, 10], nps: 3, desc: 'Mode 5: major with a ♭7. Bluesy rock over dominant chords.' },
  aeolian: { name: 'Aeolian (natural minor)', iv: [0, 2, 3, 5, 7, 8, 10], nps: 3, desc: 'Mode 6: the natural minor scale. Sad, serious.' },
  locrian: { name: 'Locrian', iv: [0, 1, 3, 5, 6, 8, 10], nps: 3, desc: 'Mode 7: ♭2 and ♭5. Unstable and tense, mostly used over diminished chords.' },
};
const TECHNIQUES = [
  ['Alternate picking', 'Strict down-up on every note, even when you cross strings. Keep the pick motion small and from the wrist.'],
  ['Legato', 'Pick only the first note on each string, then hammer-on going up and pull-off coming down. Aim for even volume.'],
  ['Economy picking', 'Alternate pick on a string, but when you change strings sweep in the same direction as the string change.'],
  ['Hybrid picking', 'Pick the lower note of each string with the pick and pluck the higher one with your middle finger.'],
  ['Tapping', 'Fret the shape with your left hand and tap the highest note of each string with a right hand finger.'],
  ['Sweep picking', 'Play one note per string in one smooth pick motion across strings, muting each note as you leave it.'],
];
const STEPS = [
  ['Understanding', 'Play each of today\'s shapes slowly, saying the interval names out loud. Find every root (R) in each shape.', 'Set 60 BPM, 1 note per click, intervals on', s => { GP.setBpm(60); setOpt({ npb: 1, label: 'int', view: 'shape', cycle: false }); }],
  ['Accuracy', 'Play the focus shape up and down with no mistakes 3 times in a row. If you slip, drop 5 BPM. When clean, log it and add 5.', 'Set my clean tempo, 2 notes per click', s => { GP.setBpm(bestBpm(SC.scale, SC.shape) || 70); setOpt({ npb: 2, view: 'shape', cycle: false }); }],
  ['Connecting shapes', 'Play through today\'s 3 shapes, sliding between them on one string. Watch the full neck view to see how they overlap.', 'Show today\'s 3 shapes and move through them', s => { setOpt({ view: 'today', cycle: true, npb: 2 }); }],
  ['Speed', 'Use the speed trainer: start 10 under your clean tempo and climb to 10 over it. Log a new record only if it stays clean.', 'Set the speed trainer from my log', s => {
    const best = bestBpm(SC.scale, SC.shape) || 80;
    Object.assign(GP.S.trainer, { start: Math.max(30, best - 10), target: best + 10, step: 2, bars: 4, enabled: true });
    GP.save(); GP.syncUI(); setOpt({ npb: 4, view: 'shape', cycle: false });
  }],
];

// ---------- State ----------
const KEY = 'gp.scales.v1';
const DEF = { key: 9, scale: 'minPent', shape: 1, view: 'shape', label: 'int', npb: 2, pattern: 'updown', hear: false, cycle: false, dayOffset: 0, steps: {}, log: {} };
let SC = { ...DEF, ...load() };
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save() { localStorage.setItem(KEY, JSON.stringify(SC)); }
function setOpt(o) { Object.assign(SC, o); resetSeq(); save(); render(); }

const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const shapeCount = id => (SCALES[id].nps === 2 ? 5 : 7);
const wrap = (v, n) => ((v - 1) % n + n) % n + 1;
function todayShapes() {
  const n = shapeCount(SC.scale);
  const focus = wrap(dayNum() + SC.dayOffset + 1, n);
  return [focus, wrap(focus - 1, n), wrap(focus - 2, n)];
}
function intLabel(sc, semis) { return semis === 6 && sc.sharp4 ? '♯4' : INT[semis]; }

// ---------- Theory ----------
// A shape is built by walking up the scale from degree (shape-1) on the low E string,
// taking nps notes per string. 2 per string gives the 5 pentatonic boxes, 3 per string the 7 mode patterns.
function shapeNotes(scaleId, keyPc, shape) {
  const sc = SCALES[scaleId], iv = sc.iv, n = iv.length;
  let deg = (shape - 1) % n;
  let p = TUNING[0] + (((keyPc + iv[deg] - TUNING[0]) % 12) + 12) % 12;
  let notes = [];
  for (let s = 0; s < 6; s++) {
    for (let k = 0; k < sc.nps; k++) {
      notes.push({ s, f: p - TUNING[s], p, semis: iv[deg] });
      const nd = (deg + 1) % n;
      p += ((iv[nd] - iv[deg]) + 12) % 12 || 12; deg = nd;
    }
  }
  let min = Math.min(...notes.map(x => x.f));
  if (min < 0) notes.forEach(x => { x.f += 12; x.p += 12; });
  else if (min >= 12) notes.forEach(x => { x.f -= 12; x.p -= 12; });
  if (sc.blue) {
    const lo = Math.min(...notes.map(x => x.f)), hi = Math.max(...notes.map(x => x.f));
    const bluePc = (keyPc + sc.blue) % 12;
    for (let s = 0; s < 6; s++) for (let f = lo; f <= hi; f++)
      if ((TUNING[s] + f) % 12 === bluePc) notes.push({ s, f, p: TUNING[s] + f, semis: sc.blue, blue: true });
  }
  notes.sort((a, b) => a.p - b.p);
  notes.forEach(x => { x.id = `${x.s}-${x.f}`; });
  return notes;
}
// Move a shape up or down an octave so it sits next to `near` (a fret), staying on the neck.
function shifted(notes, k) { return notes.map(x => ({ ...x, f: x.f + k, p: x.p + k, id: `${x.s}-${x.f + k}` })); }
const center = notes => notes.reduce((t, x) => t + x.f, 0) / notes.length;
function placeNear(notes, near) {
  let best = notes;
  for (const k of [-12, 12]) {
    const c = shifted(notes, k);
    if (Math.min(...c.map(x => x.f)) >= 0 && Math.max(...c.map(x => x.f)) <= 22 && Math.abs(center(c) - near) < Math.abs(center(best) - near)) best = c;
  }
  return best;
}
// Today's 3 shapes laid out side by side so they connect: lowest shape first, the others stacked above it.
function todayGroup() {
  const ts = todayShapes(), g = {};
  g[ts[2]] = shapeNotes(SC.scale, SC.key, ts[2]);
  g[ts[1]] = placeNear(shapeNotes(SC.scale, SC.key, ts[1]), center(g[ts[2]]) + 3);
  g[ts[0]] = placeNear(shapeNotes(SC.scale, SC.key, ts[0]), center(g[ts[1]]) + 3);
  return g;
}
function notesFor(shape) {
  if ((SC.view === 'today' || SC.cycle) && todayShapes().includes(shape)) return todayGroup()[shape];
  return shapeNotes(SC.scale, SC.key, shape);
}
function scalePcs(scaleId, keyPc) {
  const sc = SCALES[scaleId];
  const pcs = new Map(sc.iv.map(i => [(keyPc + i) % 12, i]));
  if (sc.blue) pcs.set((keyPc + sc.blue) % 12, sc.blue);
  return pcs;
}
function sequence(notes, pattern) {
  const up = notes, n = up.length;
  const down = [...up].reverse();
  const groups = (arr, g) => { const out = []; for (let i = 0; i + g <= arr.length; i++) out.push(...arr.slice(i, i + g)); return out; };
  const thirds = arr => { const out = []; for (let i = 0; i + 2 < arr.length; i++) out.push(arr[i], arr[i + 2]); return out; };
  switch (pattern) {
    case 'g3': return [...groups(up, 3), ...groups(down, 3)];
    case 'g4': return [...groups(up, 4), ...groups(down, 4)];
    case 'thirds': return [...thirds(up), ...thirds(down)];
    default: return n > 1 ? [...up, ...down.slice(1, -1)] : up;
  }
}

// ---------- Play along (driven by the metronome scheduler) ----------
let seq = null, seqPos = 0, seqShape = 0, queue = [], activeId = null;
function resetSeq() { seq = null; }
function buildSeq(shape) {
  seqShape = shape; seqPos = 0;
  seq = sequence(notesFor(shape), SC.pattern);
}
GP.Hooks.beat = (t, beatDur) => {
  queue.push({ t, pulse: true });
  if (currentTab() !== 'scales') return;
  if (!seq) buildSeq(SC.shape);
  for (let i = 0; i < SC.npb; i++) {
    if (seqPos >= seq.length) {
      if (SC.cycle) { const ts = todayShapes(); buildSeq(ts[(ts.indexOf(seqShape) + 1) % ts.length]); }
      else seqPos = 0;
    }
    const note = seq[seqPos++];
    const at = t + i * beatDur / SC.npb;
    if (SC.hear) pluck(at, note.p);
    queue.push({ t: at, id: note.id, shape: seqShape });
  }
};
GP.Hooks.frame = now => {
  let item = null, pulse = false;
  while (queue.length && queue[0].t <= now) { const q = queue.shift(); if (q.pulse) pulse = true; else item = q; }
  if (pulse) { const p = $('miniPulse'); p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 90); }
  if (item) {
    if (item.shape !== SC.shape) { SC.shape = item.shape; save(); render(); }
    setActive(item.id);
  }
};
GP.Hooks.start = () => { $('miniPlay').textContent = '■ Stop'; $('miniPlay').classList.add('running'); queue = []; resetSeq(); };
GP.Hooks.stop = () => { $('miniPlay').textContent = '▶ Start'; $('miniPlay').classList.remove('running'); queue = []; resetSeq(); setActive(null); };
GP.Hooks.bpm = v => { $('miniBpm').textContent = v; renderLogBtn(); };

function setActive(id) {
  activeId = id;
  document.querySelectorAll('#boardWrap .note.hit').forEach(el => el.classList.remove('hit'));
  if (id) document.querySelector(`#boardWrap .note[data-id="${id}"]`)?.classList.add('hit');
}
function pluck(t, midi) {
  const ctx = GP.ctx;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), t);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.35);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(f); f.connect(g); g.connect(GP.master); o.start(t); o.stop(t + 0.75);
}

// ---------- Fretboard ----------
function boardSVG() {
  const sc = SCALES[SC.scale];
  const notes = notesFor(SC.shape);
  const inShape = new Map(notes.map(x => [x.id, x]));
  const ts = todayShapes();
  const others = new Set();
  const group = SC.view === 'today' ? todayGroup() : null;
  if (group) ts.filter(n => n !== SC.shape).forEach(n => group[n].forEach(x => others.add(x.id)));
  const fs = (group ? Object.values(group).flat() : notes).map(x => x.f);
  let a, b;
  if (SC.view !== 'neck') {
    a = Math.max(0, Math.min(...fs) - 1); b = Math.min(22, Math.max(...fs) + 1);
    while (b - a < 5) a > 0 ? a-- : b++;
  } else {
    a = 0; b = Math.min(22, Math.max(15, Math.max(...fs) + 1));
  }
  const pcs = scalePcs(SC.scale, SC.key), dots = [];
  for (let s = 0; s < 6; s++) for (let f = a; f <= b; f++) {
    const pc = (TUNING[s] + f) % 12;
    if (!pcs.has(pc)) continue;
    const id = `${s}-${f}`, semis = pcs.get(pc), n = inShape.get(id);
    const cls = n ? (semis === 0 ? 'root' : n.blue ? 'blue' : 'in') : others.has(id) ? 'other' : 'ghost';
    const label = cls === 'ghost' ? '' : SC.label === 'int' ? intLabel(sc, semis) : SC.label === 'note' ? NOTES[pc] : '';
    dots.push({ s, f, cls, label });
  }
  return drawBoard(a, b, SC.view === 'neck' ? 'wide' : SC.view === 'today' ? 'mid' : '', `${sc.name} shape ${SC.shape} fretboard`, dots);
}
// Draws frets a..b with the given dots: [{s, f, cls, label}]. Each dot gets data-id "s-f" for highlighting.
function drawBoard(a, b, extraCls, aria, dots) {
  const fw = 58, gap = 30, left = 26, top = 22, cols = b - a + 1;
  const W = left + cols * fw + 8, H = top + gap * 5 + 40;
  const y = s => top + (5 - s) * gap;
  const x = f => left + (f - a + 0.5) * fw;
  const boardX = a === 0 ? left + fw : left;
  let o = `<svg data-a="${a}" viewBox="0 0 ${W} ${H}" class="board ${extraCls}" role="img" aria-label="${aria}">`;
  o += `<rect x="${boardX}" y="${top - 12}" width="${left + cols * fw - boardX}" height="${gap * 5 + 24}" class="wood" rx="3"/>`;
  for (let i = 0; i < cols; i++) {
    const f = a + i, cx = x(f);
    if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) o += `<circle cx="${cx}" cy="${top + gap * 2.5}" r="6" class="inlay"/>`;
    if (f === 12) o += `<circle cx="${cx}" cy="${top + gap * 1.5}" r="6" class="inlay"/><circle cx="${cx}" cy="${top + gap * 3.5}" r="6" class="inlay"/>`;
    const wx = left + (i + 1) * fw;
    o += `<line x1="${wx}" x2="${wx}" y1="${top - 12}" y2="${top + gap * 5 + 12}" class="${f === 0 ? 'nut' : 'fret'}"/>`;
    o += `<text x="${cx}" y="${H - 8}" class="fnum">${f}</text>`;
  }
  for (let s = 0; s < 6; s++) {
    o += `<line x1="${boardX}" x2="${left + cols * fw}" y1="${y(s)}" y2="${y(s)}" class="string" stroke-width="${2.4 - s * 0.3}"/>`;
    o += `<text x="10" y="${y(s) + 4}" class="sname">${STRING_NAMES[s]}</text>`;
  }
  for (const d of dots) {
    o += `<g class="note ${d.cls}" data-id="${d.s}-${d.f}"><circle cx="${x(d.f)}" cy="${y(d.s)}" r="${d.cls === 'ghost' ? 9 : 12.5}"/>`;
    if (d.label) o += `<text x="${x(d.f)}" y="${y(d.s) + 4}">${d.label}</text>`;
    o += `</g>`;
  }
  return o + '</svg>';
}

// ---------- Render ----------
function render() {
  const sc = SCALES[SC.scale], n = shapeCount(SC.scale);
  if (SC.shape > n) SC.shape = 1;
  const ts = todayShapes();
  $('scKey').value = SC.key; $('scScale').value = SC.scale;
  $('scNpb').value = SC.npb; $('scPattern').value = SC.pattern;
  $('scHear').checked = SC.hear; $('scCycle').checked = SC.cycle;
  const row = $('shapeRow'); row.innerHTML = '';
  for (let i = 1; i <= n; i++) {
    const btn = document.createElement('button');
    btn.textContent = sc.nps === 2 ? `Shape ${i}` : `Pattern ${i}`;
    btn.className = 'shape-btn' + (i === SC.shape ? ' sel' : '') + (ts.includes(i) ? ' today' : '');
    btn.title = ts.includes(i) ? 'In today\'s practice' : '';
    btn.onclick = () => { SC.shape = i; resetSeq(); save(); render(); };
    row.appendChild(btn);
  }
  $('scDesc').textContent = `${NOTES[SC.key]} ${sc.name}: ${sc.desc}`;
  $('boardWrap').innerHTML = boardSVG();
  if (SC.view !== 'shape') {
    const w = $('boardWrap'), svg = w.firstChild, vb = svg.viewBox.baseVal.width;
    const min = Math.min(...notesFor(SC.shape).map(x => x.f)), a0 = SC.view === 'neck' ? 0 : +svg.dataset.a;
    w.scrollLeft = Math.max(0, (26 + (min - 1 - a0) * 58) / vb * svg.clientWidth - 10);
  }
  if (activeId) setActive(activeId);
  const leg = [['root', 'Root'], ['in', `${sc.nps === 2 ? 'Shape' : 'Pattern'} ${SC.shape}`]];
  if (sc.blue) leg.push(['blue', 'Blue note (♭5)']);
  if (SC.view === 'today') leg.push(['other', 'Other shapes today']);
  leg.push(['ghost', 'Rest of the scale'], ['hit', 'Play now']);
  $('legend').innerHTML = leg.map(([c, t]) => `<span><i class="dot ${c}"></i>${t}</span>`).join('');
  document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('sel', b.dataset.v === SC.view));
  document.querySelectorAll('#labelSeg button').forEach(b => b.classList.toggle('sel', b.dataset.l === SC.label));
  renderToday(); renderSteps(); renderTech(); renderLog();
}

function renderToday() {
  const ts = todayShapes(), n = shapeCount(SC.scale), word = SCALES[SC.scale].nps === 2 ? 'shape' : 'pattern';
  const focusDay = wrap(dayNum() + SC.dayOffset + 1, n);
  const p = $('todayPanel'); p.innerHTML = '';
  const head = document.createElement('div'); head.className = 'today-head';
  const prev = document.createElement('button'); prev.className = 'icon-btn'; prev.textContent = '‹'; prev.title = 'Previous day';
  const next = document.createElement('button'); next.className = 'icon-btn'; next.textContent = '›'; next.title = 'Next day';
  prev.onclick = () => { SC.dayOffset--; SC.shape = wrap(focusDay - 1, n); resetSeq(); save(); render(); };
  next.onclick = () => { SC.dayOffset++; SC.shape = wrap(focusDay + 1, n); resetSeq(); save(); render(); };
  const mid = document.createElement('div');
  mid.innerHTML = `<div class="small">Today · day ${focusDay} of ${n}</div><div class="today-shapes">${ts.map((s, i) => `<b class="${i ? '' : 'focus'}">${s}</b>`).join('<span>→</span>')}</div><div class="small">Focus ${word} ${ts[0]}, then review ${ts[1]} and ${ts[2]}</div>`;
  mid.className = 'today-mid';
  mid.querySelectorAll('b').forEach((b, i) => { b.onclick = () => { SC.shape = ts[i]; resetSeq(); save(); render(); }; });
  head.append(prev, mid, next); p.appendChild(head);
}

function renderSteps() {
  const d = today();
  if (SC.steps.date !== d) SC.steps = { date: d, done: [] };
  const ol = $('steps'); ol.innerHTML = '';
  STEPS.forEach(([title, text, btnText, fn], i) => {
    const li = document.createElement('li');
    if (SC.steps.done.includes(i)) li.classList.add('done');
    const lab = document.createElement('label'); lab.className = 'check';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = SC.steps.done.includes(i);
    cb.onchange = () => { const s = new Set(SC.steps.done); cb.checked ? s.add(i) : s.delete(i); SC.steps.done = [...s]; save(); renderSteps(); };
    const t = document.createElement('b'); t.textContent = `${i + 1}. ${title}`;
    lab.append(cb, t);
    const p = document.createElement('p'); p.className = 'small'; p.textContent = text;
    const btn = document.createElement('button'); btn.className = 'link-btn'; btn.textContent = btnText;
    btn.onclick = () => fn();
    li.append(lab, p, btn); ol.appendChild(li);
  });
}

function renderTech() {
  const i = ((Math.floor((dayNum() + 3) / 7)) % TECHNIQUES.length + TECHNIQUES.length) % TECHNIQUES.length;
  const [name, tip] = TECHNIQUES[i];
  $('techPanel').innerHTML = '';
  const h = document.createElement('h2'); h.textContent = `This week's technique: ${name}`;
  const p = document.createElement('p'); p.className = 'small'; p.textContent = `${tip} Use it for everything you play from today's shapes this week.`;
  const next = document.createElement('p'); next.className = 'small';
  next.textContent = 'Rotation: ' + TECHNIQUES.map(t => t[0]).join(' → ');
  $('techPanel').append(h, p, next);
}

// ---------- Clean tempo log ----------
const logKey = (scale, shape) => `${scale}:${shape}`;
function bestEntry(scale, shape) {
  const l = SC.log[logKey(scale, shape)] || [];
  return l.reduce((b, e) => (!b || e.bpm * e.npb > b.bpm * b.npb ? e : b), null);
}
function bestBpm(scale, shape) {
  const e = bestEntry(scale, shape);
  return e ? Math.round(e.bpm * e.npb / SC.npb) : 0;
}
const NPB_NAME = { 1: 'quarters', 2: '8ths', 3: 'triplets', 4: '16ths' };
function renderLogBtn() {
  const word = SCALES[SC.scale].nps === 2 ? 'shape' : 'pattern';
  $('logBtn').textContent = `✓ Played ${word} ${SC.shape} clean at ${GP.S.bpm} BPM (${NPB_NAME[SC.npb]})`;
}
function renderLog() {
  renderLogBtn();
  const n = shapeCount(SC.scale), word = SCALES[SC.scale].nps === 2 ? 'Shape' : 'Pattern';
  let h = `<tr><th>${word}</th><th>Best clean</th><th>Last logged</th><th></th></tr>`;
  for (let i = 1; i <= n; i++) {
    const l = SC.log[logKey(SC.scale, i)] || [];
    const best = bestEntry(SC.scale, i), last = l[l.length - 1];
    h += `<tr class="${i === SC.shape ? 'sel' : ''}"><td>${i}</td><td>${best ? `${best.bpm} BPM ${NPB_NAME[best.npb]}` : '–'}</td><td>${last ? `${last.bpm} ${NPB_NAME[last.npb]}, ${last.d.slice(5)}` : '–'}</td><td>${last ? `<button class="undo" data-i="${i}" title="Remove last entry">↶</button>` : ''}</td></tr>`;
  }
  $('logTable').innerHTML = h;
  $('logTable').querySelectorAll('.undo').forEach(b => (b.onclick = () => { SC.log[logKey(SC.scale, +b.dataset.i)].pop(); save(); renderLog(); }));
}
function logClean() {
  const k = logKey(SC.scale, SC.shape);
  (SC.log[k] ||= []).push({ d: today(), bpm: GP.S.bpm, npb: SC.npb });
  save(); renderLog();
  const b = $('logBtn'); b.classList.add('flashok'); setTimeout(() => b.classList.remove('flashok'), 600);
}

// ---------- Tabs ----------
const TAB_KEY = 'gp.tab';
function currentTab() { return localStorage.getItem(TAB_KEY) || 'metronome'; }
function showTab(t) {
  localStorage.setItem(TAB_KEY, t);
  document.querySelectorAll('.tab').forEach(b => { b.classList.toggle('sel', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
  document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== `view-${t}`; });
  $('miniTransport').hidden = t === 'metronome';
  GP.onTab?.(t);
  queue = []; resetSeq(); setActive(null);
}

function init() {
  NOTES.forEach((n, i) => $('scKey').add(new Option(n, i)));
  const grpP = document.createElement('optgroup'); grpP.label = 'Pentatonic & blues (5 shapes)';
  const grpM = document.createElement('optgroup'); grpM.label = 'The 7 modes (3 notes per string)';
  Object.entries(SCALES).forEach(([id, s]) => (s.nps === 2 ? grpP : grpM).appendChild(new Option(s.name, id)));
  $('scScale').append(grpP, grpM);
  $('scKey').onchange = e => setOpt({ key: +e.target.value });
  $('scScale').onchange = e => setOpt({ scale: e.target.value, shape: todayShapesFor(e.target.value)[0] });
  $('scNpb').onchange = e => setOpt({ npb: +e.target.value });
  $('scPattern').onchange = e => setOpt({ pattern: e.target.value });
  $('scHear').onchange = e => { SC.hear = e.target.checked; save(); };
  $('scCycle').onchange = e => setOpt({ cycle: e.target.checked, shape: e.target.checked ? todayShapes()[0] : SC.shape });
  document.querySelectorAll('#viewSeg button').forEach(b => (b.onclick = () => setOpt({ view: b.dataset.v })));
  document.querySelectorAll('#labelSeg button').forEach(b => (b.onclick = () => setOpt({ label: b.dataset.l })));
  document.querySelectorAll('.mstep').forEach(b => (b.onclick = () => GP.setBpm(GP.S.bpm + +b.dataset.step)));
  $('miniPlay').onclick = GP.toggle;
  $('logBtn').onclick = logClean;
  document.querySelectorAll('.tab').forEach(b => (b.onclick = () => showTab(b.dataset.tab)));
  $('miniBpm').textContent = GP.S.bpm;
  if (SC.lastDay !== today()) { SC.lastDay = today(); SC.shape = todayShapes()[0]; save(); }
  showTab(currentTab());
  render();
}
function todayShapesFor(scale) { const prev = SC.scale; SC.scale = scale; const t = todayShapes(); SC.scale = prev; return t; }
Object.assign(GP, { drawBoard, pluck, NOTES, TUNING, currentTab, todayStr: today });
init();
})();
