// Twelve original compositions. Notation: see theory.js. A four-note "pressure" cell (1 2 5 4, in 3+3+2) recurs in
// title, ascend, story and ending; everything else has its own material.
// Track: bpm, root (tonic pitch class), gain (calibrated by tools/dev-audio.html), ch (channels), pat (drums), sec (sections), form.
// Channel: k notation kind, v voice, g level, lay intensity layer 0..2, rv/dl sends, pan, c/n voicing centre and size, lo lowest bass note.
const drum = (g = 1, x) => ({ k: 'drum', g, ...x });

export const TRACKS = {
  // D minor. Slow-burning synth-brass overture: a coast before the weather arrives.
  title: {
    bpm: 96, root: 2, gain: 0.283, verb: 'hall', delay: 3, pump: 0.35, wx: [{ t: 'wind', g: 0.22 }, { t: 'rain', g: 0.012 }],
    ch: {
      lead: { k: 'mel', v: 'brass', g: 0.95, rv: 0.35, dl: 0.15 }, low: { k: 'mel', v: 'brass', g: 0.6, rv: 0.3, br: 0.6, pan: -0.25 }, bell: { k: 'arp', v: 'glass', g: 0.48, rv: 0.5, dl: 0.35, c: 74, n: 4, pan: 0.3 },
      pad: { k: 'pad', v: 'pad', g: 0.75, rv: 0.5, c: 62, n: 4, lp: 1300, wob: [0.07, 500], chorus: 1 }, choir: { k: 'pad', v: 'choir', g: 0.42, rv: 0.6, c: 64, n: 3, vowel: 'ah' },
      bass: { k: 'bass', v: 'reese', g: 0.62, lo: 26 }, ep: { k: 'comp', v: 'ep', g: 0.5, rv: 0.25, dl: 0.2, c: 65, n: 4, lay: 1 }, dr: drum(0.85), pc: drum(0.8, { lay: 1 }), rise: { k: 'mel', v: 'riser', g: 0.35, rv: 0.4 },
    },
    pat: {
      a: { k: 'X.....x.x.......', s: '....X.......X...', h: 'x.o.x.o.x.o.x.oo' }, b: { k: 'X..x..x...x.....', s: '....X..o.o..X...', r: 'x.o.x.o.x.o.x.o.' }, i: { T: 'X.........o.x...' },
      c: { c: 'X...............', k: 'X.....x.x.......', s: '....X.......X...', h: '..o.x.o.x.o.x.oo' }, f: { k: 'X.....x.........', s: '....X...x.oxX.xX', t: '........xx......', m: '..........xx....', f: '............xxX.' },
      p: { n: 'o.x.o.x.o.x.o.xo', U: '......o.......o.' }, q: { T: 'X..x..x...x.x...', n: 'o.x.o.x.o.x.o.xo' },
    },
    sec: {
      I: { bars: 4, chords: 'Dm9 | Dm9 | Bbmaj7#11 | A7sus', pad: 1, bell: '0..2..3.1..2..4. | 0..2..3.1..4..5.', dr: 'i i i i', rise: '- | - | - | c5' },
      A: {
        bars: 8, chords: 'Dm9 | Bbmaj9 | Gm9 | A7sus A7 | Dm9 | Fmaj9/C | Bbmaj7#11 | A7b9', pad: 1, dr: 'c a a a a a b f', pc: 'p',
        lead: 'd4:3 e4:3 a4:10 | g4:3 f4:3 d4:10 | bb4:3 a4:3 g4:6 f4:2 g4:2 | e4:12 -:4 | d4:3 e4:3 a4:6 c5:4 | c5:3 a4:3 g4:2 a4:8 | f4:3 e4:3 f4:2 a4:4 d5:4 | c#5:8 e4:4 g4:4',
        bass: '1:6 1:2 8:2 5:2 7:4 | 1:6 1:2 5:2 3:2 5:4', bell: '0..2..3.1..2..4.', ep: '....x==.....x==.',
      },
      B: {
        bars: 8, chords: 'Bbmaj7 | C6 | Am7 | Dm9 | Gm9 | Am7 | Bbmaj9 | A7sus A7', pad: 1, choir: 1, dr: 'c b b b b b b f', pc: 'q',
        lead: 'f5:6 d5:2 a4:4 d5:4 | e5:3 g5:3 e5:2 c5:8 | c5:3 b4:1 a4:4 g4:2 e4:6 | f4:3 a4:3 e5:10 | d5:6 bb4:2 f5:4 d5:4 | e5:3 c5:3 a4:2 g4:8 | d5:3 c5:3 d5:2 f5:4 a5:4 | g5:8 e5:4 c#5:4',
        low: 'bb3:8 d4:8 | c4:8 g3:8 | a3:8 c4:8 | d4:8 a3:8 | g3:8 bb3:8 | a3:8 e4:8 | bb3:8 a3:8 | a3:16', bass: '1:3 1:3 5:2 8:4 5:2 n:2', ep: 'x==...x=..x==...',
      },
      C: { bars: 8, vel: 0.85, chords: 'Gm9 | Gm9 | Fmaj9 | Fmaj9 | Ebmaj7#11 | Ebmaj7#11 | A7sus | A7b9', pad: 1, choir: 1, bell: '0.2.4.3.1.2.5.4. | 0.2.4.6.5.3.2.1.', bass: '1:12 5:4 | 1:8 8:4 n:4', pc: 'p', dr: 'i i i i i i i f', lead: '- | -:8 a4:3 bb4:3 d5:2 | c5:10 a4:6 | - | -:8 g4:3 a4:3 d5:2 | bb4:10 g4:6 | d5:8 e5:8 | c#5:16', rise: '- | - | - | - | - | - | - | c5' },
    },
    form: ['I', 'A', 'B', 'C', 'A', 'B'],
  },

  // E dorian. Character select: slinky fusion funk, slap bass and tine piano.
  select: {
    bpm: 114, root: 4, gain: 0.258, verb: 'room', delay: 3, sw: 0.22, pump: 0.25, wx: [{ t: 'crackle', g: 0.03 }],
    ch: {
      mel: { k: 'mel', v: 'flute', g: 0.83, rv: 0.4, dl: 0.25, pan: 0.1 }, brs: { k: 'comp', v: 'brass', g: 0.6, rv: 0.3, c: 66, n: 3, lay: 1, r: 0.04 }, lead: { k: 'mel', v: 'brass', g: 0.7, rv: 0.3, dl: 0.2, br: 0.8 },
      ep: { k: 'comp', v: 'ep', g: 0.85, rv: 0.2, c: 62, n: 4, chorus: 1, pan: -0.15 }, bass: { k: 'bass', v: 'bass', g: 0.8, lo: 28, gate: 0.75, br: 1.2 }, gtr: { k: 'arp', v: 'steel', g: 0.63, c: 68, n: 4, pan: 0.45, len: 0.6, lay: 1, hp: 400 },
      dr: drum(0.9), pc: drum(0.8, { lay: 1 }),
    },
    pat: {
      a: { k: 'X..x..x...x..o..', s: '....X..o.o..X..o', h: 'x.xxx.x.x.xxx.xo' }, b: { k: 'X..x..x...x..x..', s: '....X..o.o..X..o', h: 'x.xxx.x.x.xxx...', o: '..............x.' },
      f: { k: 'X..x..x...x.....', s: '....X..oxoxxX.xx', h: 'x.xxx.x.........', c: '................', m: '.........x...x..' }, c: { c: 'X...............', k: 'X..x..x...x..o..', s: '....X..o.o..X..o', h: '..xxx.x.x.xxx.xo' },
      d: { k: 'X.........x.....', a: '....x.......x...', n: 'o.xoo.xoo.xoo.xo' }, g: { g: '..x..x....x..xx.', G: '......x.......o.', w: 'x.......x.......' },
    },
    sec: {
      A: {
        bars: 8, chords: 'Em9 | A13 | Em9 | A13 | Cmaj9 | Bm7 | Am9 | B7#9', dr: 'c a a b a a a f', pc: 'g',
        mel: 'e5:3 g5:1 f#5:2 e5:2 b4:6 -:2 | c#5:3 e5:3 f#5:2 g5:4 e5:4 | ~:2 b4:2 d5:2 e5:2 g5:3 f#5:3 d5:2 | c#5:8 -:4 a4:2 b4:2 | e5:3 d5:3 b4:2 g4:6 b4:2 | a4:3 d5:3 f#5:2 e5:4 d5:4 | c5:3 b4:3 a4:2 e5:5 c5:3 | d#5:4 f#5:4 g5:2 f#5:2 d#5:4',
        ep: 'x=..x.....x==... | ..x=..x.x=......', bass: '1!:3 8:1 -:2 7:2 8:2 5:2 -:1 5:1 7:2 | 1!:2 1:1 8:1 -:2 5:2 7:1 8:1 -:2 5:2 n:2', gtr: '..3.0..2..3.1...',
      },
      B: {
        bars: 8, chords: 'Gmaj9 | F#m7b5 B7b9 | Em9 | Dm9 G13 | Cmaj9 | C#m7b5 F#7b9 | Bm9 | B7sus B7', dr: 'c b a b a b a f', pc: 'g',
        lead: 'b4:4 a4:2 g4:2 d4:6 -:2 | c4:3 e4:3 a4:2 c5:2 b4:2 a4:4 | g4:6 f#4:2 e4:2 b3:6 | f4:4 e4:2 d4:2 e4:6 -:2 | e4:3 g4:3 b4:2 d5:6 b4:2 | b4:4 g4:4 a#4:4 c#5:4 | d5:6 c#5:2 b4:2 f#4:6 | e4:4 f#4:4 a4:4 f#4:4',
        ep: 'x===..x=x===..x.', bass: '1!:3 1:1 5:2 8:2 1:3 1:1 5:2 n:2', brs: '......x.......X.',
      },
      C: { bars: 8, vel: 0.9, chords: 'Em9 | Em9 | F#m7 | G6 | Em9 | Em9 | Am9 | B7#9', dr: 'd d d d a a a f', pc: 'g', bass: '1!:2 1:1 8:1 -:1 7:1 5:2 3:2 -:1 5:1 7:1 8:1 n:2', ep: 'x=======........', gtr: '0..3..2.0.3..12.', brs: '................ | ..........X.X...', mel: '- | -:8 b4:2 d5:2 e5:2 g5:2 | a5:6 f#5:2 e5:2 c#5:6 | d5:12 -:4 | - | -:6 e5:2 g5:2 a5:2 b5:4 | c6:3 b5:3 g5:2 e5:8 | f#5:4 d#5:4 a5:8' },
    },
    form: ['A', 'B', 'C', 'A', 'B'],
  },

  // G minor. Night market between stranded trawlers: plucked strings, hand drums, warm brass.
  harbor: {
    bpm: 108, root: 7, gain: 0.278, verb: 'room', delay: 3, sw: 0.1, pump: 0.3, wx: [{ t: 'surf', g: 0.05 }, { t: 'wind', g: 0.05 }],
    ch: {
      str: { k: 'mel', v: 'steel', g: 1.47, rv: 0.3, dl: 0.25, pan: 0.12 }, lead: { k: 'mel', v: 'brass', g: 0.9, rv: 0.3, dl: 0.12, br: 0.75 }, arp: { k: 'arp', v: 'nylon', g: 1.05, c: 66, n: 4, pan: -0.4, rv: 0.2 },
      ep: { k: 'comp', v: 'ep', g: 0.6, rv: 0.2, c: 62, n: 4, chorus: 1 }, pad: { k: 'pad', v: 'pad', g: 0.5, c: 58, n: 3, lp: 1000, rv: 0.4 }, bass: { k: 'bass', v: 'bass', g: 0.78, lo: 28, br: 0.8 },
      brs: { k: 'comp', v: 'brass', g: 0.65, c: 65, n: 3, lay: 2, rv: 0.3 }, dr: drum(0.85), pc: drum(1, { lay: 0 }), hi: drum(0.84, { lay: 2 }),
    },
    pat: {
      a: { k: 'X..x....X..x....', p: '......x.....x...', s: '............x...', n: 'x.oxx.oxx.oxx.ox' }, b: { k: 'X..x..x.X..x....', s: '....X.......X..o', h: 'x.xox.xox.xox.xo' },
      c: { c: 'X...............', k: 'X..x..x.X..x....', s: '....X.......X..o', h: '..xox.xox.xox.xo' }, f: { k: 'X..x..x.X.......', s: '....X...x.xxX.xx', t: '..........x.....', f: '...............x' },
      g: { g: 'x..x..x...x.x...', G: '....o..x......xo' }, u: { g: 'x..x..x..xx.x.xx', G: '....o..x....x..o' }, h: { w: 'x..x..x...x.x...', o: '..x...x...x...x.' },
    },
    sec: {
      I: { bars: 4, chords: 'Gm9 | Gm9 | Ebmaj9 | D7b9', arp: '0..2..3.1..2..3.', pad: 1, pc: 'g g g u', bass: '- | - | 1:12 5:4 | 1:8 n:8' },
      A: {
        bars: 8, chords: 'Gm9 | Bb/F | Ebmaj9 | D7b9 | Gm9 | Cm9 | Am7b5 | D7b9', dr: 'a a a a a a a f', pc: 'g g g u', hi: 'h', pad: 1,
        str: 'g4:3 bb4:3 d5:2 c5:1 d5:1 c5:2 bb4:4 | f4:3 bb4:3 d5:2 f5:6 -:2 | g5:3 f5:3 d5:2 bb4:3 c5:3 d5:2 | f#4:3 a4:3 c5:2 d5:8 | d5:3 g5:3 a5:2 bb5:2 a5:2 g5:4 | eb5:3 d5:3 c5:2 g4:6 c5:2 | eb5:3 c5:3 a4:2 g4:3 a4:3 c5:2 | bb4:2 a4:2 f#4:4 -:8',
        bass: '1!:3 5:3 8:2 5:3 5:3 7:2', arp: '0..2..3.1..2..3.', ep: '......x=....x=..',
      },
      B: {
        bars: 8, chords: 'Cm9 | F13 | Bbmaj9 | Ebmaj9 | Am7b5 | D7b9 | Gm9 | G7b9', dr: 'c b b b b b b f', pc: 'u', hi: 'h',
        lead: 'g4:6 eb5:2 d5:4 c5:4 | a4:3 c5:3 d5:2 c5:8 | d5:6 c5:2 bb4:4 f4:4 | g4:3 bb4:3 d5:2 g5:8 | eb5:6 d5:2 c5:4 a4:4 | c5:3 a4:3 f#4:2 a4:8 | bb4:3 a4:3 g4:2 d5:4 bb4:4 | b4:6 d5:2 f5:8',
        bass: '1!:3 1:1 5:2 8:2 -:2 7:2 5:2 n:2', ep: 'x==...x==...x=..', arp: '3.2.1.3.2.1.3.2.', brs: '..........X.x...',
      },
      C: { bars: 8, vel: 0.9, chords: 'Ebmaj9 | F6 | Gm9 | Gm9 | Ebmaj9 | F6 | D7sus | D7b9', dr: 'a a a a b b b f', pc: 'g', pad: 1, bass: '1!:6 8:2 5:4 1:4', arp: '0123.123.123.123 | 0.2.3.4.3.2.1.2.', str: '-:8 bb5:3 a5:3 g5:2 | a5:8 f5:8 | -:4 d5:4 g5:3 f5:3 d5:2 | bb4:16 | -:8 g5:3 f5:3 d5:2 | c5:6 d5:2 f5:8 | g5:3 a5:3 g5:2 e5:4 d5:4 | c5:4 a4:4 f#4:8', lead: '- | - | - | - | bb3:16 | c4:16 | d4:16 | eb4:8 c4:8' },
    },
    form: ['I', 'A', 'B', 'A', 'C', 'B'],
  },

  // B minor. Storm front at four in the morning: drum'n'bass with a rotating-beam arpeggio.
  lighthouse: {
    bpm: 170, root: 11, gain: 0.268, verb: 'hall', delay: 6, pump: 0.4, wx: [{ t: 'rain', g: 0.03 }, { t: 'wind', g: 0.14 }],
    ch: {
      lead: { k: 'mel', v: 'brass', g: 0.95, rv: 0.4, dl: 0.2 }, beam: { k: 'arp', v: 'lead', g: 0.71, r: 0.03, c: 71, n: 4, len: 0.8, lp: 2400, wob: [0.18, 1500], rv: 0.25, dl: 0.35, pan: 0.2, vib: 0 }, pad: { k: 'pad', v: 'pad', g: 0.7, c: 62, n: 4, lp: 1500, wob: [0.09, 700], chorus: 1, rv: 0.4 },
      bass: { k: 'bass', v: 'reese', g: 0.72, lo: 28 }, ep: { k: 'comp', v: 'ep', g: 0.55, c: 66, n: 4, rv: 0.3, dl: 0.25 }, choir: { k: 'pad', v: 'choir', g: 0.4, c: 66, n: 3, vowel: 'oh', rv: 0.6, lay: 2 }, dr: drum(0.85), hi: drum(0.96, { lay: 1 }), rise: { k: 'mel', v: 'riser', g: 0.35, rv: 0.3 },
    },
    kit: { s: ['snareb', 0.84, 0, 1, 0.14] },
    pat: {
      a: { k: 'X.........x.....', s: '....X..o.o..X..o', h: 'x.x.x.x.x.x.x.x.' }, b: { k: 'X..x......x..x..', s: '....X..o.o..X.oo', h: 'x.x.x.x.x.x.x.x.' }, c: { c: 'X...............', k: 'X.........x.....', s: '....X..o.o..X..o', h: '..x.x.x.x.x.x.x.' },
      f: { k: 'X.x.......x.....', s: '....X.xX.oxxX.zz', o: '..............x.' }, i: { h: 'x.o.x.o.x.o.x.oo', p: '....x.......x...' }, e: { k: 'X.........x.....', s: '....X..o.x.oX.xx', o: '......x.......x.' }, r: { r: 'x.x.x.xox.x.x.xo', n: 'oxoooxoooxoooxoo' },
    },
    sec: {
      I: { bars: 8, chords: 'Bm9 | % | % | % | Gmaj9 | % | F#7sus | F#7b9', pad: 1, beam: '0.2.3.1.4.2.3.1.', dr: '- - - - i i i f', rise: '- | - | - | - | - | - | c5 | ~' },
      A: {
        bars: 16, chords: 'Bm9 | % | Gmaj9 | % | Em9 | % | F#7sus | F#7b9', beam: '0.2.3.1.4.2.3.1.', pad: 1, choir: 1, dr: 'c a a b a a a e a a a b a a a f', hi: 'r',
        lead: '- | -:8 f#4:3 b4:3 c#5:2 | d5:12 b4:4 | a4:6 f#4:10 | -:8 g4:3 b4:3 d5:2 | f#5:10 e5:6 | c#5:6 b4:2 e5:8 | c#5:4 a#4:12 | - | -:8 b4:3 c#5:3 d5:2 | f#5:12 d5:4 | e5:3 d5:3 b4:10 | -:4 e5:4 g5:4 f#5:4 | e5:6 d5:2 b4:8 | b4:6 c#5:2 e5:8 | g5:4 e5:4 c#5:8',
        bass: '1:10 1:4 5:2 | 1:6 8:4 7:2 n:4',
      },
      B: {
        bars: 16, chords: 'D | A/C# | Em9 | Gmaj9 | D/F# | Gmaj9 | A7sus | F#7#9', pad: 1, choir: 1, dr: 'c b a b a b a e a b a b a b a f', hi: 'r', ep: 'x==...x==...x=..',
        lead: 'f#5:6 e5:2 d5:4 a4:4 | c#5:3 e5:3 a5:2 e5:8 | g5:6 f#5:2 e5:4 b4:4 | d5:3 b4:3 a4:2 b4:8 | a4:3 d5:3 f#5:2 a5:8 | b5:6 a5:2 f#5:4 d5:4 | e5:3 d5:3 e5:2 g5:8 | e5:4 c#5:4 a#4:8 | f#5:6 e5:2 d5:4 a5:4 | a5:3 e5:3 c#5:2 e5:8 | b5:6 a5:2 g5:4 e5:4 | f#5:3 d5:3 b4:2 a4:8 | f#4:3 a4:3 d5:2 f#5:8 | g5:6 f#5:2 d5:4 b4:4 | d5:3 e5:3 g5:2 a5:8 | a#5:8 c#5:8',
        bass: '1:3 1:3 1:4 8:2 5:2 7:2', beam: '................ | ........4.3.2.1.',
      },
      C: { bars: 8, vel: 0.85, chords: 'Em9 | % | F#m7 | % | Gmaj7#11 | % | F#7sus | F#7b9', pad: 1, beam: '0.1.2.3.4.5.6.7. | 6.5.4.3.2.1.0.2.', bass: '1:16 | -', dr: 'i i i i i i e f', ep: 'x=======x======= | ................', rise: '- | - | - | - | - | - | c5 | ~' },
    },
    form: ['I', 'A', 'B', 'C', 'A', 'B'],
  },

  // C phrygian. The Cut: machinery that nobody switches off.
  dredge: {
    bpm: 98, root: 0, gain: 0.274, verb: 'room', delay: 3, pump: 0.45, fb: 0.28, wx: [{ t: 'dust', g: 0.14 }, { t: 'wind', g: 0.05 }],
    ch: {
      bass: { k: 'bass', v: 'growl', g: 0.62, lo: 24, drive: 2 }, sub: { k: 'bass', v: 'reese', g: 0.4, lo: 24 }, stab: { k: 'comp', v: 'brass', g: 0.55, c: 60, n: 4, rv: 0.25, r: 0.04 }, lead: { k: 'mel', v: 'brass', g: 0.85, rv: 0.3, br: 0.9, det: [-17, 0, 16] },
      org: { k: 'comp', v: 'organ', g: 0.5, c: 65, n: 3, rv: 0.3, drive: 3, lay: 1 }, seq: { k: 'arp', v: 'bass', g: 0.47, c: 55, n: 4, len: 0.6, lay: 1, pan: 0.35, dl: 0.2, br: 1.6 }, dr: drum(0.85), mt: drum(1.14), hi: drum(1.12, { lay: 2 }),
    },
    kit: { k: ['kickd', 0.9, 0, 1, 0.03], s: ['snared', 0.62, 0, 1, 0.12] },
    pat: {
      a: { k: 'X..x..x.....x...', s: '....X.......X...' }, b: { k: 'X..x..x..x..x.x.', s: '....X.......X..o' }, h: { k: 'X.......x.x.....', s: '........X.......' }, f: { k: 'X..x..x.........', s: '....X...x.x.xxXX', f: '..........x..x..', T: '........X.......' },
      m: { L: 'x.....x...x.....', P: '..x..x.....x..x.', K: '............x...' }, n: { L: 'X..x..x..x..x...', P: '..x..x..x..x..xo', S: '....x.......x...' }, o: { S: 'X.......x.......', K: '......x.......x.', A: '....o.......o...' },
      g: { h: 'x.oxx.oxx.oxx.ox', A: '..o...o...o...o.' }, i: { S: 'X.......X.......', T: 'X.....x...x.....' },
    },
    sec: {
      I: { bars: 4, chords: 'Cm', mt: 'o o m n', dr: 'i i i f', sub: '1:16' },
      A: {
        bars: 8, chords: 'Cm | Cm | Db | Cm | Cm | Bbm | Abmaj7 | G7b9', dr: 'a a a b a a a f', mt: 'm m m n', hi: 'g', bass: 'c2!:3 c2:1 -:2 eb2:2 c2:2 db2:2 -:2 bb1:2 | c2!:3 c2:1 -:2 g2:2 f#2:2 f2:2 eb2:2 db2:2 | db2!:3 db2:1 -:2 ab2:2 f2:2 eb2:2 -:2 db2:2 | c2!:3 c2:1 -:2 eb2:2 g2:4 f2:2 eb2:2 | c2!:3 c2:1 -:2 eb2:2 c2:2 db2:2 -:2 bb1:2 | bb1!:3 bb1:1 -:2 db2:2 f2:2 eb2:2 db2:2 bb1:2 | ab1!:3 ab1:1 -:2 eb2:2 ab2:2 g2:2 eb2:2 c2:2 | g1!:3 g1:1 -:2 d2:2 f2:2 ab2:2 g2:2 b1:2',
        stab: '................ | ..........X.x... | X=...........x.. | ................', seq: '0.1.0.2.0.1.3.1.',
      },
      B: {
        bars: 8, chords: 'Fm | Db | Ab/C | Cm | Fm | Db | Bbm7 | G7#9', dr: 'b b b b b b b f', mt: 'n', hi: 'g', sub: '1:6 1:2 1:4 5:4', bass: '1!:3 1:1 -:4 1:3 1:1 -:4',
        lead: 'c4:6 ab3:2 f3:4 ab3:4 | f4:6 eb4:2 db4:8 | eb4:3 c4:3 ab3:2 eb4:8 | g4:4 f4:2 eb4:2 c4:8 | f4:6 g4:2 ab4:4 c5:4 | db5:6 c5:2 ab4:8 | f4:3 ab4:3 bb4:2 db5:4 bb4:4 | b4:8 g4:8', org: 'x==...x==...x=..',
      },
      C: { bars: 8, chords: 'Cm | Db | Cm | Db | Cm | Db | Ebm | G7b9', dr: 'h h h h h h h f', mt: 'o o o m', sub: '1:10 1:6', seq: '0.0.3.0.2.0.1.0. | 0.0.3.0.2.0.4.3.', stab: 'X=====.......... | ............x=x.', lead: '- | - | g3:3 ab3:3 g3:2 eb3:8 | f3:8 ab3:8 | c4:3 db4:3 c4:2 g3:8 | ab3:8 f3:8 | gb3:6 bb3:2 eb4:8 | d4:8 f4:8' },
      D: { bars: 8, chords: 'Cm | Cm | Abmaj7 | Abmaj7 | Fm9 | Fm9 | Db | G7b9', dr: 'a a a b a a a f', mt: 'n n n n', hi: 'g', bass: '1!:3 1:3 1:2 8:3 7:3 5:2', org: 'x=x=..x=x=..x===', lead: 'eb4:3 d4:3 c4:2 g4:8 | g4:3 eb4:3 d4:2 c4:8 | c5:3 bb4:3 g4:2 eb4:8 | g4:6 ab4:2 g4:8 | ab4:3 g4:3 f4:2 c5:8 | eb5:3 c5:3 ab4:2 g4:8 | f4:6 ab4:2 db5:8 | d5:4 b4:4 g4:8' },
    },
    form: ['I', 'A', 'B', 'C', 'A', 'D', 'B'],
  },

  // F# minor. The frozen trench: mostly air. Glass, low brass like a far-off horn, brushed half-time.
  iceroad: {
    bpm: 80, root: 6, gain: 0.240, verb: 'sea', delay: 6, fb: 0.45, pump: 0.2, wx: [{ t: 'hiss', g: 0.012 }, { t: 'wind', g: 0.1, f: 900, q: 4 }],
    ch: {
      gl: { k: 'arp', v: 'glass', g: 0.75, c: 78, n: 4, rv: 0.45, dl: 0.35, pan: 0.2, dec: 0.7 }, mel: { k: 'mel', v: 'glass', g: 1.25, rv: 0.45, dl: 0.4, dec: 0.95 }, horn: { k: 'mel', v: 'brass', g: 0.75, br: 0.35, a: 0.12, r: 0.3, rv: 0.5 }, choir: { k: 'pad', v: 'choir', g: 0.5, c: 66, n: 3, vowel: 'oo', rv: 0.5, a: 1 },
      pad: { k: 'pad', v: 'pad', g: 0.6, c: 61, n: 4, lp: 900, wob: [0.05, 400], rv: 0.4, a: 0.9 }, bass: { k: 'bass', v: 'reese', g: 0.72, lo: 28, br: 0.7 }, dr: drum(0.95), tk: drum(1.2, { lay: 1 }), sq: { k: 'arp', v: 'bell', g: 0.56, c: 66, n: 4, rv: 0.3, dl: 0.3, pan: -0.4, dec: 0.18, lay: 2 },
    },
    kit: { k: ['kickd', 0.9, 0, 1, 0.1], s: ['snared', 0.52, 0, 1.12, 0.35] },
    pat: {
      a: { k: 'X.........x.....', s: '........X.......' }, b: { k: 'X.....x...x.....', s: '........X......o', b: 'o...x...o...x...' }, f: { k: 'X.....x.........', s: '........X..o.oxx', A: '............x...' }, i: { q: 'X...............', A: '..........o.....' },
      t: { h: 'x.oox.o.x.oox.oo', p: '...o..x....o..x.' }, u: { n: 'o.x.o.x.o.x.o.x.', p: '......x.......x.' },
    },
    sec: {
      I: { bars: 4, chords: 'F#m9 | Dmaj7#11 | F#m9 | Dmaj7#11', gl: '0.....2...3..... | ..1.....4.......', pad: 1, dr: 'i - i -' },
      A: {
        bars: 8, chords: 'F#m9 | Dmaj9 | Amaj9 | E6 | F#m9 | Dmaj7#11 | Bm9 | C#7sus', pad: 1, choir: 1, dr: 'a a a b a a a f', tk: 'u', sq: '0..1..2..3..1.2.',
        mel: 'c#6:6 a5:2 g#5:8 | -:4 f#5:4 e5:2 f#5:6 | -:4 e5:3 g#5:3 b5:6 | c#6:4 b5:4 g#5:8 | a5:6 g#5:2 c#5:8 | -:4 g#5:4 f#5:2 a5:6 | -:4 d5:3 f#5:3 a5:2 c#6:4 | b5:8 f#5:8', bass: '1:12 5:4 | 1:16', gl: '0.........3..... | ......2.......4.',
      },
      B: {
        bars: 8, chords: 'Dmaj9 | E6 | C#m7 | F#m9 | Bm9 | C#m7 | Dmaj9 | E6 C#7', pad: 1, choir: 1, dr: 'b b b b b b b f', tk: 't', sq: '0.2.3.1.0.2.3.4.',
        horn: 'f#4:6 e4:2 c#4:8 | b3:3 e4:3 g#4:10 | g#4:6 f#4:2 e4:8 | c#4:3 e4:3 a4:10 | b4:6 a4:2 f#4:8 | e4:3 g#4:3 b4:10 | c#5:6 b4:2 a4:8 | g#4:8 f4:8', bass: '1:6 1:4 5:4 n:2', gl: '..3...1...2.....',
      },
      C: { bars: 8, vel: 0.85, chords: 'Gmaj7#11 | Gmaj7#11 | F#m9 | F#m9 | Gmaj7#11 | Gmaj7#11 | Bm9 | C#7b9', pad: 1, choir: 1, dr: 'i - i - i a a f', bass: '1:16 | -', gl: '0.1.2.3...4..... | ....3.2.1.0.....', mel: 'f#5:8 c#6:8 | b5:16 | -:4 a5:4 g#5:8 | e5:16 | d5:8 c#6:8 | b5:6 a5:2 f#5:8 | d6:6 c#6:2 a5:8 | g#5:8 f5:8', horn: '- | - | - | - | d4:16 | b3:16 | f#4:16 | f4:16' },
    },
    form: ['I', 'A', 'B', 'C', 'A', 'B'],
  },

  // A minor. Radio Free Floor: a chopped break, rave stabs and somebody leaning on the tuning dial.
  rooftop: {
    bpm: 138, root: 9, gain: 0.242, verb: 'room', delay: 3, sw: 0.14, pump: 0.35, wx: [{ t: 'crackle', g: 0.09 }, { t: 'drops', g: 0.05 }],
    ch: {
      stab: { k: 'comp', v: 'brass', g: 0.62, c: 64, n: 4, r: 0.03, a: 0.004, fd: 0.09, br: 1.3, rv: 0.2, dl: 0.4, det: [-16, 3, 14] }, lead: { k: 'mel', v: 'lead', g: 1.02, rv: 0.2, dl: 0.3, vib: 24 }, ep: { k: 'comp', v: 'ep', g: 0.7, c: 64, n: 4, chorus: 1.4, rv: 0.2, pan: -0.2 },
      bass: { k: 'bass', v: 'bass', g: 0.85, lo: 28, br: 0.7, q: 7 }, sub: { k: 'bass', v: 'reese', g: 0.35, lo: 28, lay: 1 }, whis: { k: 'mel', v: 'flute', g: 0.49, air: 0.4, vib: 45, rv: 0.4, dl: 0.4, pan: 0.4, reed: 0 }, arp: { k: 'arp', v: 'lead', g: 0.56, r: 0.03, c: 76, n: 4, len: 0.5, pan: 0.4, dl: 0.3, lay: 2 },
      dr: drum(0.95), pc: drum(0.98, { lay: 1 }),
    },
    kit: { k: ['kickb', 0.9, 0, 1, 0.03], s: ['snareb', 0.84, 0, 1, 0.1], z: ['snareb', 0.5, 0.2, 1.4, 0.2] },
    pat: {
      a: { k: 'X.x.......xx....', s: '....X..o.o..X..o', h: 'x.x.x.x.x.x.x.x.' }, b: { k: 'X.x.......x.....', s: '....X..o.o....X.', h: 'x.x.x.x.x.x.x.x.' }, c: { c: 'X...............', k: 'X.x.......xx....', s: '....X..o.o..X..o', r: 'x.x.x.x.x.x.x.x.' },
      d: { k: 'X..x..x...x..x..', s: '..o.X..x.o.xX.o.', o: '..x...x...x...x.' }, f: { k: 'X.x...x...x.....', s: '....X.xx.xz.X.zz', h: 'x.x.x...........' }, p: { n: 'xoxoxoxoxoxoxoxo', a: '....x.......x...', w: '..x..x....x..x..' }, i: { h: 'x.o.x.o.x.o.x.o.', p: '...x..x....x..x.' },
    },
    sec: {
      I: { bars: 4, chords: 'Am9 | Am9 | Fmaj9 | E7#9', ep: 'x=====..x==.....', dr: 'i i i f', whis: 'a5:6 e6:4 d6:6 | - | c6:6 g5:4 e6:6 | -' },
      A: {
        bars: 8, chords: 'Am9 | Am9 | Fmaj9 | G6 | Am9 | Am9 | Dm9 | E7#9', dr: 'c a a b a a b f', pc: 'p', bass: '1!:2 -:1 1:1 -:2 8:2 -:2 7:1 8:1 5:2 n:2', sub: '1:10 1:6', stab: 'X..x..x......... | ..........x..X..',
        lead: '- | -:4 e5:2 g5:2 a5:3 g5:3 e5:2 | c5:6 a4:2 g4:2 a4:6 | -:4 b4:2 d5:2 e5:3 d5:3 b4:2 | c5:2 a4:6 -:8 | -:4 e5:2 g5:2 a5:3 b5:3 c6:2 | a5:6 f5:2 e5:2 d5:6 | b4:4 d5:4 g#4:8', arp: '0.3.1.2.0.3.1.4.',
      },
      B: {
        bars: 8, chords: 'Fmaj9 | G13 | Em7 | Am9 | Dm9 | Em7 | Fmaj9 | E7sus E7', dr: 'd d d d d d d f', pc: 'p', ep: 'x==x==x=..x==...', bass: '1!:3 1:3 8:2 -:2 5:2 7:2 n:2', sub: '1:16',
        lead: 'a5:3 g5:3 e5:2 c5:4 e5:4 | d5:3 e5:3 g5:2 b5:8 | b5:3 a5:3 g5:2 d5:4 e5:4 | c5:3 b4:3 a4:10 | f5:3 e5:3 d5:2 a5:4 f5:4 | g5:3 e5:3 d5:2 b4:8 | c5:3 e5:3 g5:2 a5:4 c6:4 | b5:4 a5:4 g#5:8', stab: '................ | ............x.X.',
      },
      C: { bars: 8, vel: 0.9, chords: 'Dm9 | Dm9 | Bbmaj9 | Bbmaj9 | Dm9 | Dm9 | Bm7b5 | E7b9', dr: 'i i i i b b b f', pc: 'p', ep: 'x=======x==..... | ....x==.........', sub: '1:16', bass: '- | -:8 1:2 8:2 7:2 5:2', whis: 'f6:4 e6:4 a5:8 | - | d6:4 c6:4 f5:8 | - | a6:4 f6:4 e6:8 | - | - | -', stab: '................ | ................ | ................ | ................ | X..x..x......... | X..x..x......... | X..x..x......... | X..X..X..X..X.X.' },
    },
    form: ['I', 'A', 'B', 'C', 'A', 'B'],
  },

  // F major. Studio Nine: a delighted little bossa for the weather segment. Then the smile stays on too long.
  studio: {
    bpm: 134, root: 5, gain: 0.253, verb: 'room', delay: 6, pump: 0.12, wx: [{ t: 'hiss', g: 0.004 }],
    ch: {
      gtr: { k: 'comp', v: 'nylon', g: 0.8, c: 62, n: 4, str: 0.012, pan: -0.3, rv: 0.15 }, vib: { k: 'mel', v: 'vibes', g: 1.35, rv: 0.25, dl: 0.12, pan: 0.15 }, wh: { k: 'mel', v: 'flute', g: 0.84, rv: 0.3, vib: 30, reed: 0.05, pan: -0.1 }, org: { k: 'comp', v: 'organ', g: 0.85, c: 67, n: 3, rv: 0.2, pan: 0.35 },
      bass: { k: 'bass', v: 'bass', g: 0.85, lo: 29, br: 0.45, q: 1.5 }, bell: { k: 'arp', v: 'glass', g: 0.6, c: 84, n: 3, rv: 0.4 }, choir: { k: 'pad', v: 'choir', g: 0.55, c: 66, n: 4, vowel: 'ah', rv: 0.5, lay: 1 }, brs: { k: 'comp', v: 'brass', g: 0.42, c: 66, n: 4, rv: 0.2, lay: 1, br: 0.8, r: 0.04 },
      dr: drum(0.9), pc: drum(1.12, { lay: 1 }), kd: drum(0.7, { lay: 2 }),
    },
    kit: { k: ['kick', 0.6, 0, 1, 0.03] },
    pat: {
      a: { k: 'X..xx..xx..xx..x', p: 'x..x..x...x..x..', b: 'o.x.o.x.o.x.o.x.' }, f: { k: 'X..xx..x........', b: 'x.xxx.xxx.xxx.xx', s: '........o.oxx.xx', p: 'x..x..x.........' }, j: { c: 'x...............', k: 'X.......x.......', s: '....x.......x.oo', h: 'x.x.x.x.x.x.x.x.' },
      s: { n: 'xoxoxoxoxoxoxoxo', w: '....o.......o...' }, d: { q: 'X...............', b: '....x.......x...' }, w: { k: 'X...x...X...x...', s: '....X.......X...', T: 'X.......x.......' },
    },
    sec: {
      J: { bars: 4, chords: 'Fmaj9 D7b9 | Gm9 C13 | Fmaj9 D7b9 | Gm9 C7b9', dr: 'j j j f', pc: 's', brs: 'X.x...X.....x.x.', bass: '1:4 5:4 1:4 5:4', bell: '0.1.2.4.5....... | ........2.1.0...', vib: 'a5:2 c6:2 a5:2 g5:2 f#5:4 a5:4 | bb5:2 d6:2 bb5:2 a5:2 e5:4 g5:4 | a5:2 c6:2 a5:2 g5:2 f#5:4 a5:4 | bb5:4 a5:4 g5:4 e5:4' },
      A: {
        bars: 8, chords: 'Fmaj9 | Fmaj9 | Gm9 | C13 | Am7 | D7b9 | Gm9 | C7b9', dr: 'a a a a a a a f', pc: 's', gtr: 'x..x==..x..x==..', bass: '1:6 5:2 5-:6 1:2',
        vib: 'c5:3 e5:3 g5:2 a5:6 g5:2 | e5:3 g5:3 e5:2 c5:8 | bb4:3 d5:3 f5:2 a5:6 g5:2 | e5:12 -:4 | g5:3 e5:3 c5:2 e5:6 g5:2 | f#5:3 a5:3 f#5:2 eb5:8 | d5:3 f5:3 a5:2 bb5:4 a5:4 | g5:6 e5:2 db5:8',
      },
      B: {
        bars: 8, chords: 'Bbmaj9 | Bbm6 | Am7 | D7b9 | Gm9 | Bbm6 | Fmaj9 | C7sus C7', dr: 'a a a a a a a f', pc: 's', gtr: 'x..x==..x..x==..', org: '................ | ..x=..x=........', bass: '1:6 5:2 8:6 5:2',
        wh: 'd5:6 f5:2 a5:4 c6:4 | db6:6 bb5:2 g5:8 | c6:3 b5:1 c6:4 g5:4 e5:4 | f#5:6 a5:2 c6:8 | bb5:3 a5:1 bb5:4 f5:4 d5:4 | db5:6 f5:2 g5:8 | a5:3 g5:3 e5:2 c5:8 | f5:4 g5:4 bb5:4 e5:4', bell: '................ | ........0.1.2.3.',
      },
      // the same tune, a quarter-tone seasick, over chords that keep slipping
      X: {
        bars: 8, warp: 24, chords: 'Fmaj9 | Gb/F | Em7b5 | Ebm6 | Dbmaj9 | Dm7b5 | Gbmaj7#11 | C7b9', dr: 'a a a a d d d f', pc: 's', kd: 'w', choir: 1, gtr: 'x..x==..x..x==..', bass: '1:6 5:2 5-:6 1:2',
        vib: 'c5:3 e5:3 g5:2 a5:6 g5:2 | f5:3 gb5:3 f5:2 db5:8 | bb4:3 d5:3 e5:2 g5:6 e5:2 | c5:12 -:4 | c5:3 eb5:3 f5:2 ab5:6 f5:2 | d5:3 f5:3 ab5:2 c6:8 | bb5:3 c6:3 bb5:2 f5:8 | g5:6 e5:2 db5:8', wh: '- | - | - | - | f6:16 | ~ | ~ | e6:12 -:4', bell: '0............... | ................',
      },
      // cheerful again, instantly, as if nothing happened
      Y: { bars: 4, chords: 'Fmaj9 | Gm9 C13 | Fmaj9 | Gm9 C7b9', dr: 'a a a f', pc: 's', gtr: 'x..x==..x..x==..', bass: '1:6 5:2 5-:6 1:2', org: 'x=..x=....x=....', wh: 'a5:3 g5:3 e5:2 c5:8 | d5:3 f5:3 a5:2 g5:8 | a5:3 c6:3 a5:2 e5:8 | bb5:4 a5:4 g5:4 db5:4' },
    },
    form: ['J', 'A', 'B', 'A', 'X', 'Y', 'B', 'X'],
  },

  // C minor. A four-mile wall of water: slow choir swells over a driving battery.
  standingsea: {
    bpm: 148, root: 0, gain: 0.189, verb: 'sea', delay: 6, pump: 0.4, wx: [{ t: 'surf', g: 0.17 }],
    ch: {
      choir: { k: 'pad', v: 'choir', g: 0.95, c: 63, n: 4, vowel: 'ah', rv: 0.55, a: 1.1, r: 0.8 }, choirL: { k: 'pad', v: 'choir', g: 0.6, c: 50, n: 2, vowel: 'oh', rv: 0.4, a: 0.9, r: 0.7 }, top: { k: 'mel', v: 'choir', g: 0.75, vowel: 'ah', rv: 0.6, a: 0.16, r: 0.35 }, horn: { k: 'mel', v: 'brass', g: 0.98, rv: 0.4, a: 0.05, r: 0.15 },
      bass: { k: 'bass', v: 'reese', g: 0.7, lo: 24 }, ost: { k: 'arp', v: 'pad', g: 2, a: 0.012, r: 0.05, len: 0.7, c: 60, n: 4, lp: 2400, lay: 1, rv: 0.2 }, gl: { k: 'arp', v: 'glass', g: 0.4, c: 79, n: 4, rv: 0.5, dl: 0.4, lay: 1 }, dr: drum(0.85), tk: drum(0.8), hi: drum(0.96, { lay: 2 }), rise: { k: 'mel', v: 'riser', g: 0.45, rv: 0.4 },
    },
    pat: {
      a: { k: 'X...x...X...x...', s: '....X.......X...', h: '..x...x...x...x.' }, b: { k: 'X..x..x.X..x..x.', s: '....X.......X..o', h: '..x...x...x...x.' }, c: { c: 'X...............', k: 'X...x...X...x...', s: '....X.......X...', h: '..x...x...x...x.' }, f: { k: 'X...x...X.......', s: '....X...x.x.xxXX', f: '........x..x..x.' },
      t: { T: 'X..x..x...x.x...', U: '..x..x..x..x..xx' }, u: { T: 'X.....x...x.....', U: '........x....x..' }, h: { r: 'x.x.x.x.x.x.x.x.', n: 'oxooxoxooxooxoxo' }, i: { T: 'X...............', U: '..........o..x..' },
    },
    sec: {
      I: { bars: 8, chords: 'Cmadd9 | % | % | % | Abmaj7 | % | G7sus | %', choir: 1, choirL: 1, tk: 'i i i i u u u t', rise: '- | - | - | - | - | - | c5 | ~', gl: '0.....2.....3... | ....1.......4...' },
      A: {
        bars: 16, chords: 'Cmadd9 | % | Abmaj7 | % | Fm9 | % | G7sus | % | Cmadd9 | % | Ebmaj9 | % | Dbmaj7#11 | % | G7sus | G7', choir: 1, choirL: 1, dr: 'c a a b a a a b a a a b a a a f', tk: 'u u u t', hi: 'h', ost: '0.1.2.1.3.1.2.1.',
        horn: 'c4:12 d4:4 | g4:16 | eb4:12 c4:4 | g4:8 eb4:8 | ab4:12 g4:4 | eb4:8 c4:8 | d4:12 f4:4 | d4:16 | g4:12 c5:4 | d5:16 | bb4:12 g4:4 | f4:8 d4:8 | f4:12 g4:4 | c5:8 ab4:8 | c5:12 d5:4 | b4:16', bass: '1:3 1:3 1:2 1:3 1:3 5:2',
      },
      B: {
        bars: 16, chords: 'Abmaj7 | Bb6 | Cm7 | Eb/G | Abmaj7 | Bb6 | Gm7 | Cm9 | Abmaj7 | Bb6 | Eb/G | Cm7 | Fm9 | Dbmaj7#11 | G7sus | G7b9', choir: 1, choirL: 1, dr: 'c b b b b b b f c b b b b b b f', tk: 't', hi: 'h', ost: '0.2.1.3.2.4.3.2.',
        top: 'eb5:10 c5:6 | d5:6 f5:10 | g5:10 eb5:6 | bb4:16 | c5:10 eb5:6 | f5:6 g5:10 | f5:6 d5:10 | eb5:16 | g5:10 eb5:6 | f5:6 d5:10 | bb5:10 g5:6 | eb5:16 | ab5:10 g5:6 | f5:6 c5:10 | d5:10 c5:6 | b4:16', bass: '1:3 1:3 8:2 1:3 1:3 7:2',
      },
      C: { bars: 8, vel: 0.9, chords: 'Fm9 | % | Cmadd9 | % | Dbmaj7#11 | % | G7sus | G7b9', choir: 1, choirL: 1, tk: 'i i i i u u t t', dr: '- - - - - - - f', gl: '0.2.3.4.5.4.3.2.', top: 'ab4:16 | g4:8 c5:8 | eb5:16 | d5:8 g4:8 | f5:16 | g5:8 ab5:8 | f5:16 | f5:8 d5:8', rise: '- | - | - | - | - | - | c5 | ~', bass: '1:16 | -' },
    },
    form: ['I', 'A', 'B', 'C', 'B'],
  },

  // D minor (transposed to the interrupted stage's key). A storm with its coat off.
  ascend: {
    bpm: 176, root: 2, gain: 0.250, verb: 'hall', delay: 3, pump: 0.4, wx: [{ t: 'rain', g: 0.03 }, { t: 'wind', g: 0.1 }],
    ch: {
      lead: { k: 'mel', v: 'brass', g: 1, rv: 0.3, dl: 0.2, br: 1.2 }, har: { k: 'mel', v: 'lead', g: 0.66, rv: 0.25, pan: 0.25, dl: 0.15 }, stab: { k: 'comp', v: 'brass', g: 0.55, c: 62, n: 4, r: 0.04, a: 0.006, rv: 0.25, pan: -0.15 }, choir: { k: 'pad', v: 'choir', g: 0.7, c: 65, n: 4, vowel: 'ah', rv: 0.45, a: 0.15, r: 0.3 },
      bass: { k: 'bass', v: 'growl', g: 0.42, lo: 26, drive: 1.6 }, sub: { k: 'bass', v: 'reese', g: 0.5, lo: 26 }, arp: { k: 'arp', v: 'lead', g: 0.63, r: 0.03, c: 74, n: 4, len: 0.6, pan: 0.35, dl: 0.25, lay: 1, vib: 0 }, dr: drum(0.9), hi: drum(0.9, { lay: 1 }), rise: { k: 'mel', v: 'riser', g: 0.35, rv: 0.3 },
    },
    kit: { s: ['snare', 0.7, 0, 1.08, 0.14] },
    pat: {
      a: { k: 'X.........x.....', s: '....X..o.o..X..o', h: 'x.x.x.x.x.x.x.x.' }, b: { k: 'X.x.......x..x..', s: '....X..o.o..X.oo', h: 'x.x.x.x.x.x.x.x.' }, c: { c: 'X...............', k: 'X.x.......x.....', s: '....X..o.o..X..o', h: '..x.x.x.x.x.x.x.' }, d: { k: 'X...X...X...X...', s: '....X.......X..o', o: '..x...x...x...x.' },
      f: { k: 'X.x...X...X.....', s: '....X.xx.xxXX.zz', t: '......x.........', f: '........x..x....' }, r: { r: 'x.xox.xox.xox.xo', n: 'oxoooxoooxoooxoo' }, t: { T: 'X..x..x..x..x.x.', r: 'x.x.x.x.x.x.x.x.' },
    },
    sec: {
      A: {
        bars: 16, chords: 'Dm9 | % | Bbmaj7 | C6 | Dm9 | % | Gm9 | A7b9 | Dm9 | % | Bbmaj7 | C6 | F/A | Gm9 | Em7b5 | A7#9', choir: 1, dr: 'c a a b a a b f c a a b a a b f', hi: 'r', stab: 'X.....x......... | ..........x.x...',
        lead: 'd4:3 e4:3 a4:10 | -:4 c5:4 a4:4 g4:4 | f4:3 a4:3 d5:10 | e5:3 d5:3 c5:2 g4:8 | a4:3 d5:3 e5:10 | -:4 f5:4 e5:4 c5:4 | d5:3 bb4:3 a4:2 g4:8 | c#5:3 e5:3 g5:2 e5:8 | d5:3 e5:3 a5:10 | -:4 c6:4 a5:4 g5:4 | f5:6 d5:2 a5:8 | g5:3 e5:3 c5:2 e5:8 | c5:3 f5:3 a5:10 | bb5:6 a5:2 g5:4 d5:4 | e5:3 g5:3 bb5:2 a5:4 g5:4 | e5:8 c#5:8',
        bass: '1!:2 1:1 1:1 -:2 1:2 8:2 1:1 1:1 7:2 5:2', sub: '1:10 1:6', arp: '0123012301230123 | 3210321032104321',
      },
      B: {
        bars: 16, chords: 'Gm9 | A7sus | Bbmaj9 | C6 | Am7 | Dm9 | Ebmaj7#11 | A7b9', choir: 1, dr: 'c b a b a b a f c b a b a b a f', hi: 'r', sub: '1:3 1:3 1:4 1:3 1:3', stab: '................ | ............X.X.',
        lead: 'd5:6 bb4:2 g4:4 bb4:4 | e5:6 d5:2 a4:8 | f5:6 d5:2 bb4:4 d5:4 | g5:6 e5:2 c5:8 | c6:6 b5:2 a5:4 e5:4 | f5:3 e5:3 d5:2 a4:8 | bb4:3 d5:3 g5:2 a5:8 | g5:4 e5:4 c#5:8 | d5:3 g5:3 bb5:2 a5:4 g5:4 | a5:6 g5:2 e5:8 | d6:6 c6:2 bb5:4 a5:4 | g5:3 a5:3 g5:2 e5:8 | g5:3 e5:3 c5:2 e5:4 g5:4 | a5:3 f5:3 e5:2 d5:8 | d5:3 g5:3 a5:2 d6:8 | c#6:8 a5:8',
        har: 'bb4:6 g4:2 d4:8 | a4:6 g4:2 e4:8 | d5:6 bb4:2 f4:8 | e5:6 c5:2 g4:8 | e5:8 c5:8 | a4:3 c5:3 a4:2 f4:8 | g4:3 bb4:3 d5:2 eb5:8 | e5:4 c#5:4 a4:8', bass: '1!:3 1:3 1:2 8:3 7:3 5:2',
      },
      C: { bars: 8, chords: 'Bbmaj7 | % | C6 | % | Dm9 | % | A7sus | A7b9', choir: 1, dr: 'd d d d d d d f', hi: 't', bass: '1!:2 1:2 1:2 1:2 1:2 1:2 5:2 7:2', arp: '0.1.2.3.4.5.4.3.', stab: 'X==...X==...X=..', har: '- | -:8 a5:4 f5:4 | g5:16 | - | - | -:8 e5:4 a5:4 | d6:16 | c#6:16', rise: '- | - | - | - | - | - | c5 | ~' },
    },
    form: ['A', 'B', 'C', 'A', 'B'],
  },

  // G minor drifting to B flat. Conversations: tine piano, a held breath, rain a long way off.
  story: {
    bpm: 74, root: 7, gain: 0.252, verb: 'hall', delay: 3, sw: 0.12, pump: 0.12, wx: [{ t: 'rain', g: 0.014 }, { t: 'surf', g: 0.06 }],
    ch: {
      ep: { k: 'comp', v: 'ep', g: 1, c: 62, n: 4, chorus: 1.2, rv: 0.3, dl: 0.12, str: 0.018 }, mel: { k: 'mel', v: 'ep', g: 1.1, rv: 0.4, dl: 0.3, pan: 0.1, dec: 1.2 }, fl: { k: 'mel', v: 'flute', g: 0.75, rv: 0.5, dl: 0.2, a: 0.08 }, pad: { k: 'pad', v: 'pad', g: 0.7, c: 60, n: 4, lp: 900, wob: [0.06, 350], rv: 0.4, a: 0.8 },
      bass: { k: 'bass', v: 'bass', g: 0.62, lo: 28, br: 0.35, q: 1.2, dec: 1 }, gl: { k: 'arp', v: 'glass', g: 0.56, c: 79, n: 4, rv: 0.5, dl: 0.3, pan: -0.3 }, dr: drum(0.91, { lay: 1 }),
    },
    kit: { k: ['kickd', 0.6, 0, 1.1, 0.05] },
    pat: { a: { k: 'X.........x.....', b: '....x.......x...', n: 'o.x.o.x.o.x.o.x.' }, b: { k: 'X......x..x.....', b: '....x..o....x..o', r: 'o...o...o...o...' }, f: { k: 'X.........x.....', b: '....x...o.oxx.xx', r: 'o...o...........' } },
    sec: {
      A: { bars: 8, chords: 'Gm9 | Ebmaj9 | Bbmaj9 | F6 | Gm9 | Cm9 | Ebmaj9 | D7sus D7', ep: 'x=======..x===== | x=====..x=======', pad: 1, bass: '1:10 5:6 | 1:12 n:4', mel: '-:4 g4:3 a4:3 d5:6 | c5:3 bb4:3 g4:10 | -:4 d5:3 f5:3 a5:6 | g5:4 f5:2 d5:2 c5:8 | -:4 bb4:3 d5:3 a5:6 | g5:4 eb5:4 d5:8 | f5:3 d5:3 bb4:2 g4:8 | a4:8 f#4:8' },
      B: { bars: 8, chords: 'Ebmaj9 | F6 | Dm7 | Gm9 | Cm9 | Dm7 | Ebmaj9 | F7sus F7', ep: 'x====.x==.x=====', pad: 1, dr: 'a a a a b b b f', bass: '1:6 1:4 5:4 n:2', gl: '0.....2...3..... | ....1.....4.....', fl: 'g5:6 f5:2 d5:8 | c5:3 d5:3 f5:2 a5:8 | f5:6 d5:2 a4:8 | bb4:3 d5:3 a5:10 | g5:6 eb5:2 d5:4 g4:4 | a4:3 c5:3 f5:2 d5:8 | bb4:6 d5:2 g5:8 | f5:8 eb5:8' },
      C: { bars: 8, vel: 0.88, chords: 'Bbmaj9 | Am7b5 D7b9 | Gm9 | Fm9 Bb13 | Ebmaj9 | Ebm6 | Bbmaj9/D | F7sus', ep: 'x=======x=======', pad: 1, bass: '1:8 1:8', gl: '3.....1.....2... | ................', dr: 'a a a a a a a f', mel: 'd5:6 c5:2 f5:8 | eb5:4 c5:4 a4:4 f#4:4 | bb4:6 a4:2 d5:8 | c5:4 ab4:4 d5:8 | bb4:3 d5:3 g5:10 | gb5:6 eb5:2 c5:8 | d5:6 f5:2 a5:8 | g5:8 eb5:8' },
    },
    form: ['A', 'B', 'C', 'A', 'B'],
  },

  // D major. The tide comes in. The title's cell, finally in the light.
  ending: {
    bpm: 88, root: 2, gain: 0.242, verb: 'hall', delay: 3, sw: 0.08, pump: 0.25, wx: [{ t: 'surf', g: 0.14 }],
    ch: {
      ep: { k: 'comp', v: 'ep', g: 0.85, c: 64, n: 4, chorus: 1, rv: 0.25, str: 0.014 }, gtr: { k: 'arp', v: 'nylon', g: 1.05, c: 66, n: 4, pan: -0.35, rv: 0.25 }, mel: { k: 'mel', v: 'flute', g: 0.8, rv: 0.45, dl: 0.25 }, lead: { k: 'mel', v: 'brass', g: 0.85, rv: 0.4, dl: 0.2, br: 0.75 }, low: { k: 'mel', v: 'brass', g: 0.5, br: 0.5, rv: 0.3, pan: -0.25 },
      choir: { k: 'pad', v: 'choir', g: 0.6, c: 66, n: 4, vowel: 'ah', rv: 0.6 }, pad: { k: 'pad', v: 'pad', g: 0.6, c: 62, n: 4, lp: 1200, rv: 0.4, a: 0.6 }, bass: { k: 'bass', v: 'bass', g: 0.7, lo: 28, br: 0.5, q: 1.5, dec: 0.9 }, bell: { k: 'arp', v: 'glass', g: 0.45, c: 81, n: 4, rv: 0.5, dl: 0.3, pan: 0.35 }, dr: drum(0.85), rise: { k: 'mel', v: 'riser', g: 0.3, rv: 0.4 },
    },
    pat: { a: { k: 'X.....x...x.....', b: '....x.......x...', n: 'o.x.o.x.o.x.o.x.' }, b: { k: 'X.....x.x.x.....', s: '....X..o....X..o', h: 'x.o.x.o.x.o.x.oo' }, c: { c: 'X...............', k: 'X.....x.x.x.....', s: '....X..o....X..o', r: 'x.o.x.o.x.o.x.o.' }, f: { k: 'X.....x.........', s: '....X..ox.x.X.xx', t: '........x.......', f: '..........x...x.' } },
    sec: {
      I: { bars: 4, chords: 'Dadd9 | Gmaj9 | Dadd9 | A7sus', pad: 1, gtr: '0..1..2.3..2..1.', bell: '................ | 0..1..3.........' },
      A: { bars: 8, chords: 'Dadd9 | Gmaj9 | Bm7 | A7sus A7 | Dmaj9/F# | Gmaj9 | Em9 | A7sus A7', pad: 1, dr: 'a a a a a a a f', gtr: '0..1..2.3..2..1.', ep: '......x==.......', bass: '1:6 5:2 8:4 5:4', mel: 'd5:3 e5:3 a5:10 | b5:3 a5:3 f#5:10 | d5:3 e5:3 f#5:6 a5:4 | e5:12 -:4 | f#5:3 a5:3 c#6:10 | b5:3 a5:3 f#5:2 d5:8 | g5:3 f#5:3 e5:2 b4:8 | d5:8 c#5:8' },
      B: { bars: 8, chords: 'Gmaj9 | A6 | F#m7 | Bm9 | Em9 | F#m7 | Gmaj9 | A7sus A7', choir: 1, pad: 1, dr: 'c b b b b b b f', ep: 'x==...x=..x==...', bass: '1:3 1:3 5:2 8:4 5:2 n:2', bell: '0.2.3.1.0.2.3.4.', lead: 'd5:6 b4:2 f#4:4 a4:4 | c#5:3 e5:3 c#5:2 a4:8 | a4:3 c#5:3 e5:2 c#5:8 | d5:3 c#5:3 b4:2 f#4:8 | g4:3 b4:3 d5:2 f#5:8 | e5:6 c#5:2 a4:8 | b4:3 d5:3 f#5:2 a5:8 | g5:4 e5:4 c#5:8', low: 'g3:8 b3:8 | a3:16 | f#3:8 a3:8 | b3:16 | e3:8 g3:8 | a3:16 | g3:8 b3:8 | a3:16', rise: '- | - | - | - | - | - | - | c5' },
      C: { bars: 8, chords: 'Dadd9 | Gm6 | Dadd9 | Gm6 | Bbmaj9 | C6 | Dadd9 | A7sus', choir: 1, pad: 1, dr: 'c b b b b b b f', gtr: '0.2.1.3.2.4.3.2.', bass: '1:3 1:3 5:2 8:8', lead: 'd4:3 e4:3 a4:10 | g4:3 e4:3 d4:10 | f#4:3 a4:3 d5:10 | bb4:3 a4:3 g4:10 | d5:3 c5:3 a4:2 f4:8 | g4:3 a4:3 c5:2 e5:8 | f#5:12 e5:4 | d5:8 e5:8', mel: '- | - | - | - | f5:16 | g5:16 | a5:16 | b5:8 g5:8' },
    },
    form: ['I', 'A', 'B', 'A', 'C', 'B'],
  },
};
export const TRACK_NAMES = Object.keys(TRACKS);
