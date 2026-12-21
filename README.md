# Guitar Practice

A web app for practicing guitar, on computer and phone. Install it from the browser ("Add to Home Screen" / "Install app") and it works offline.

## Phase 1: Metronome
- Tempo 20–300 BPM: slider, ±1 / ±5 buttons, typed value, tap tempo
- 1–12 beats per bar; tap any beat to set accent / normal / mute
- Subdivisions: 8ths, triplets, 16ths, swing 8ths, with their own volume
- Sounds: click, woodblock, beep, hi-hat; volume
- One-bar count-in, speed trainer (start → target BPM, +N every N bars), stop timer
- Saved presets, light/dark, fullscreen, keeps the phone screen awake
- Keys: Space start/stop, ↑/↓ tempo (Shift = ±5), T tap, F fullscreen

Timing uses Web Audio lookahead scheduling, so it stays steady.

## Scales (play along with the metronome)
- Fretboard diagrams for any key: minor and major pentatonic and blues (5 shapes each), and the 7 modes (7 three-notes-per-string patterns each)
- Views: one shape, today's 3 shapes joined up, or the full neck; labels as intervals, note names or plain dots
- Play along: press Start and the note to play lights up in time (1–4 notes per click; up and down, groups of 3, groups of 4, thirds), optionally with sound, optionally moving through today's 3 shapes
- Daily rotation: day N practices focus shape N plus the two below it (1 5 4, 2 1 5, 3 2 1, 4 3 2, 5 4 3)
- Four daily steps: understanding, accuracy, connecting shapes, speed (one tap sets up the metronome for each)
- Weekly technique focus: alternate, legato, economy, hybrid, tapping, sweep
- Clean tempo log: your best clean BPM per shape, saved on the device

## Riffs
- 10 original practice riffs: rock chugs, blues shuffle, pentatonic lick, metal gallop, funk 16ths, pedal tone picking, country hybrid picking, legato trills, open chord arpeggios, octaves
- Shown on the fretboard and as tab with beat counts; the notes light up in time with the metronome and the riff loops (swing 8ths supported)
- Optional sound, suggested tempo, clean tempo log per riff

## Roadmap
2. Guided session (warm-up, technique, song work, review blocks)
3. Song work: songs with target tempo, links, hard-section tempo ladder
4. Progress log and charts
5. Chords library
