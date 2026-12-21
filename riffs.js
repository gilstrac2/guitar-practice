'use strict';
// Riffs: original practice riffs shown on a fretboard and as tab, lit up in time with the metronome.
(() => {
const $ = id => document.getElementById(id);
// Each event is [length in 16ths, ...positions], position "string:fret" with string 0 = low E. No positions = rest.
const gallop = p => [[2, p], [1, p], [1, p]];
const RIFFS = [
  { id: 'chug', name: 'Open E chug', style: 'Rock', level: 'Beginner', bpm: 90,
    tip: 'Rest the side of your picking hand on the strings by the bridge (palm mute) for the low chugs, and lift it for the power chords.',
    ev: [[2, '0:0', '1:2'], [2, '0:0', '1:2'], [2, '0:0'], [2, '0:0'], [2, '0:3', '1:5'], [2, '0:3', '1:5'], [4, '0:5', '1:7'],
         [2, '0:0', '1:2'], [2, '0:0', '1:2'], [2, '0:0'], [2, '0:0'], [2, '0:3', '1:5'], [2, '0:2', '1:4'], [4, '0:0', '1:2']] },
  { id: 'boogie', name: 'A boogie shuffle', style: 'Blues', level: 'Beginner', bpm: 100,
    tip: 'Set the metronome subdivision to Swing 8ths for the shuffle feel. Keep the open string ringing under each pair.',
    ev: [[2, '1:0', '2:2'], [2, '1:0', '2:2'], [2, '1:0', '2:4'], [2, '1:0', '2:4'], [2, '1:0', '2:5'], [2, '1:0', '2:5'], [2, '1:0', '2:4'], [2, '1:0', '2:4'],
         [2, '2:0', '3:2'], [2, '2:0', '3:2'], [2, '2:0', '3:4'], [2, '2:0', '3:4'], [2, '2:0', '3:5'], [2, '2:0', '3:5'], [2, '2:0', '3:4'], [2, '2:0', '3:4']] },
  { id: 'box', name: 'Pentatonic box lick', style: 'Blues rock', level: 'Beginner', bpm: 80,
    tip: 'All in A minor pentatonic shape 1. Use your first finger for fret 5 and your ring or pinky for frets 7 and 8.',
    ev: [[2, '3:7'], [2, '4:5'], [2, '4:8'], [2, '5:5'], [2, '5:8'], [2, '5:5'], [2, '4:8'], [2, '4:5'],
         [2, '3:7'], [2, '3:5'], [2, '2:7'], [2, '2:5'], [4, '1:7'], [4, '0:5']] },
  { id: 'gallop', name: 'Low E gallop', style: 'Metal', level: 'Intermediate', bpm: 110,
    tip: 'Down-down-up on every gallop, palm muted. Keep the picking motion tiny and the timing tight on the two fast notes.',
    ev: [...gallop('0:0'), ...gallop('0:0'), ...gallop('0:3'), ...gallop('0:5'), ...gallop('0:0'), ...gallop('0:0'), ...gallop('0:6'), ...gallop('0:5')] },
  { id: 'funk', name: 'E funk sixteenths', style: 'Funk', level: 'Intermediate', bpm: 90,
    tip: 'Keep your picking hand moving down-up in 16ths the whole time, even on the rests. Mute the rests by relaxing your fretting hand.',
    ev: [[1, '0:0'], [1, '0:12'], [2], [2, '1:2'], [1, '0:0'], [1, '0:3'], [1], [1, '1:0'], [2, '1:2'], [2, '2:0'], [2, '2:2']] },
  { id: 'pedal', name: 'Pedal tone run', style: 'Alternate picking', level: 'Intermediate', bpm: 90,
    tip: 'Strict alternate picking: the open A string is always a down stroke, the fretted note always an up stroke.',
    ev: ['2:2', '2:3', '2:5', '2:3', '2:7', '2:5', '2:3', '2:2'].flatMap(p => [[1, '1:0'], [1, p]]) },
  { id: 'country', name: 'Country hybrid walk', style: 'Country', level: 'Intermediate', bpm: 100,
    tip: 'Bar 2: play the bass notes with the pick and pluck the two high notes together with your middle and ring fingers.',
    ev: [[2, '0:3'], [2, '1:2'], [2, '2:0'], [2, '2:2'], [2, '3:0'], [2, '2:2'], [2, '2:0'], [2, '1:2'],
         [2, '0:3'], [2, '3:0', '4:3'], [2, '1:2'], [2, '3:0', '4:3'], [2, '2:0'], [2, '3:0', '4:3'], [2, '1:2'], [2, '3:0', '4:3']] },
  { id: 'legato', name: 'Legato trills', style: 'Legato', level: 'Intermediate', bpm: 80,
    tip: 'Pick only the first note of each group of 4, then hammer on and pull off the rest. Aim for every note at the same volume.',
    ev: ['3:5', '3:7', '3:5', '3:7', '3:5', '3:7', '3:9', '3:7', '2:5', '2:7', '2:5', '2:7', '2:5', '2:7', '2:9', '2:7'].map(p => [1, p]) },
  { id: 'arps', name: 'Open chord arpeggios', style: 'Arpeggios', level: 'Beginner', bpm: 70,
    tip: 'Hold each chord shape (Am, C, G, E) for the whole bar and let the notes ring into each other.',
    ev: [['1:0', '2:2', '3:2', '4:1', '5:0', '4:1', '3:2', '2:2'], ['1:3', '2:2', '3:0', '4:1', '5:0', '4:1', '3:0', '2:2'],
         ['0:3', '1:2', '2:0', '3:0', '4:0', '5:3', '4:0', '3:0'], ['0:0', '1:2', '2:2', '3:1', '4:0', '5:0', '4:0', '3:1']].flat().map(p => [2, p]) },
  { id: 'octaves', name: 'Octave groove', style: 'Rock', level: 'Beginner', bpm: 95,
    tip: 'First finger on the low note, ring finger two strings over. Let your first finger lightly touch the A string to mute it.',
    ev: [['0:5', '2:7'], ['0:5', '2:7'], ['0:8', '2:10'], ['0:10', '2:12'], ['0:5', '2:7'], ['0:5', '2:7'], ['0:3', '2:5'], ['0:0', '2:2']].map(p => [2, ...p]) },
];
RIFFS.forEach(r => {
  let t = 0;
  r.events = r.ev.map(([d, ...pos]) => { const e = { start: t, d, pos: pos.map(p => { const [s, f] = p.split(':').map(Number); return { s, f }; }) }; t += d; return e; });
  r.len = Math.ceil(t / 16) * 16;
  r.at = new Map(r.events.map((e, i) => [e.start, i]));
});

// ---------- State ----------
const KEY = 'gp.riffs.v1';
let R = { riff: 'chug', label: 'fret', hear: true, log: {} };
try { R = { ...R, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => localStorage.setItem(KEY, JSON.stringify(R));
const riff = () => RIFFS.find(r => r.id === R.riff) || RIFFS[0];

// ---------- Play along ----------
let pos16 = 0, waitBar = false, queue = [], activeIdx = -1;
const prev = { ...GP.Hooks };
GP.Hooks.beat = (t, beatDur, beatIdx) => {
  prev.beat(t, beatDur, beatIdx);
  if (GP.currentTab() !== 'riffs') return;
  if (waitBar) { if (beatIdx !== 0) return; waitBar = false; pos16 = 0; }
  const r = riff(), swing = GP.S.subdiv === 'swing';
  for (let u = 0; u < 4; u++) {
    const i = r.at.get(pos16 % r.len);
    pos16++;
    if (i === undefined) continue;
    const at = t + beatDur * (swing ? [0, 1 / 3, 2 / 3, 5 / 6][u] : u / 4);
    const e = r.events[i];
    if (R.hear) e.pos.forEach(p => GP.pluck(at, GP.TUNING[p.s] + p.f));
    queue.push({ t: at, i, riff: r.id });
  }
};
GP.Hooks.frame = now => {
  prev.frame(now);
  let item = null;
  while (queue.length && queue[0].t <= now) item = queue.shift();
  if (item && item.riff === R.riff) setActive(item.i);
};
GP.Hooks.start = () => { prev.start(); queue = []; pos16 = 0; waitBar = false; };
GP.Hooks.stop = () => { prev.stop(); queue = []; setActive(-1); };
GP.Hooks.bpm = v => { prev.bpm(v); renderLogBtn(); };
const prevTab = GP.onTab;
GP.onTab = t => { prevTab?.(t); queue = []; waitBar = GP.running; setActive(-1); };

function setActive(i) {
  activeIdx = i;
  document.querySelectorAll('#riffBoard .note.hit, #riffTab .hit').forEach(el => el.classList.remove('hit'));
  if (i < 0) return;
  riff().events[i].pos.forEach(p => document.querySelector(`#riffBoard .note[data-id="${p.s}-${p.f}"]`)?.classList.add('hit'));
  const col = document.querySelector(`#riffTab .col[data-i="${i}"]`);
  if (col) {
    col.classList.add('hit');
    const w = $('riffTab'), box = col.getBoundingClientRect(), wb = w.getBoundingClientRect();
    if (box.left < wb.left || box.right > wb.right) w.scrollLeft += box.left - wb.left - 40;
  }
}

// ---------- Render ----------
function label(p) {
  return R.label === 'fret' ? String(p.f) : R.label === 'note' ? GP.NOTES[(GP.TUNING[p.s] + p.f) % 12] : '';
}
function tabSVG(r) {
  const cw = 20, left = 22, top = 16, gap = 16, W = left + r.len * cw + 10, H = top + gap * 5 + 30;
  const y = s => top + (5 - s) * gap;
  let o = `<svg class="tab-svg" viewBox="0 0 ${W} ${H}" style="min-width:${W}px" role="img" aria-label="Tab for ${r.name}">`;
  r.events.forEach((e, i) => {
    if (e.pos.length) o += `<rect class="col" data-i="${i}" x="${left + e.start * cw}" y="${top - 9}" width="${cw}" height="${gap * 5 + 18}" rx="4"/>`;
  });
  for (let s = 0; s < 6; s++) o += `<line class="tline" x1="${left}" x2="${left + r.len * cw}" y1="${y(s)}" y2="${y(s)}"/><text class="tname" x="8" y="${y(s) + 4}">${'EADGBe'[s]}</text>`;
  for (let b = 0; b <= r.len; b += 16) o += `<line class="tbar" x1="${left + b * cw}" x2="${left + b * cw}" y1="${top}" y2="${top + gap * 5}"/>`;
  for (let q = 0; q < r.len; q += 4) o += `<text class="tcount" x="${left + q * cw + cw / 2}" y="${H - 6}">${(q / 4) % 4 + 1}</text>`;
  r.events.forEach(e => e.pos.forEach(p => {
    const x = left + e.start * cw + cw / 2;
    o += `<rect class="tbg" x="${x - 8}" y="${y(p.s) - 7}" width="16" height="14"/><text class="tfret" x="${x}" y="${y(p.s) + 4}">${p.f}</text>`;
  }));
  return o + '</svg>';
}
function render() {
  const r = riff();
  $('riffList').innerHTML = '';
  RIFFS.forEach(x => {
    const b = document.createElement('button');
    b.className = 'riff-btn' + (x.id === r.id ? ' sel' : '');
    const n = document.createElement('b'); n.textContent = x.name;
    const m = document.createElement('small'); m.textContent = `${x.style} · ${x.level}`;
    b.append(n, m);
    b.onclick = () => { R.riff = x.id; save(); queue = []; waitBar = GP.running; render(); };
    $('riffList').appendChild(b);
  });
  $('riffName').textContent = r.name;
  $('riffMeta').textContent = `${r.style} · ${r.level} · ${r.len / 16} bar${r.len > 16 ? 's' : ''} of 4/4 · suggested ${r.bpm} BPM`;
  $('riffTip').textContent = r.tip;
  $('riffTempo').textContent = `Set ${r.bpm} BPM`;
  const all = new Map();
  r.events.forEach(e => e.pos.forEach(p => all.set(`${p.s}-${p.f}`, p)));
  const fs = [...all.values()].map(p => p.f);
  let a = Math.max(0, Math.min(...fs) - 1), b = Math.min(22, Math.max(...fs) + 1);
  while (b - a < 5) a > 0 ? a-- : b++;
  const dots = [...all.values()].map(p => ({ ...p, cls: 'in', label: label(p) }));
  $('riffBoard').innerHTML = GP.drawBoard(a, b, '', `${r.name} fretboard`, dots);
  $('riffTab').innerHTML = tabSVG(r);
  $('riffHear').checked = R.hear;
  document.querySelectorAll('#riffLabelSeg button').forEach(x => x.classList.toggle('sel', x.dataset.l === R.label));
  if (activeIdx >= 0) setActive(activeIdx);
  renderLog();
}

// ---------- Clean tempo log ----------
function renderLogBtn() { $('riffLogBtn').textContent = `✓ Played "${riff().name}" clean at ${GP.S.bpm} BPM`; }
function renderLog() {
  renderLogBtn();
  let h = '<tr><th>Riff</th><th>Best clean</th><th>Last logged</th></tr>';
  RIFFS.forEach(x => {
    const l = R.log[x.id] || [];
    if (!l.length && x.id !== R.riff) return;
    const best = l.reduce((m, e) => Math.max(m, e.bpm), 0), last = l[l.length - 1];
    h += `<tr class="${x.id === R.riff ? 'sel' : ''}"><td>${x.name}</td><td>${best ? best + ' BPM' : '–'}</td><td>${last ? `${last.bpm}, ${last.d.slice(5)}` : '–'}</td></tr>`;
  });
  $('riffLogTable').innerHTML = h;
}

function init() {
  $('riffTempo').onclick = () => GP.setBpm(riff().bpm);
  $('riffHear').onchange = e => { R.hear = e.target.checked; save(); };
  document.querySelectorAll('#riffLabelSeg button').forEach(b => (b.onclick = () => { R.label = b.dataset.l; save(); render(); }));
  $('riffLogBtn').onclick = () => {
    (R.log[R.riff] ||= []).push({ d: GP.todayStr(), bpm: GP.S.bpm });
    save(); renderLog();
    const b = $('riffLogBtn'); b.classList.add('flashok'); setTimeout(() => b.classList.remove('flashok'), 600);
  };
  render();
}
init();
})();
