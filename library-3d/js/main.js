/* ============================================================================
   THE LIBRARY — a 3D recreation of the Hell of "A Short Stay in Hell"
   (Steven L. Peck, after Jorge Luis Borges' "The Library of Babel")

   Canonical details from the book that this scene tries to honor:
   - A long corridor about twelve feet wide, gray institutional carpet.
   - A thick metal pipe-like railing about four feet high, painted a soft
     brownish red, zoo-fence style, along one side of the corridor.
   - A hundred-foot bottomless chasm on the other side, across which stand
     matching floors, up and down as far as the eye can see — a prison block
     with books on shelves instead of jail cells.
   - Breaks in the shelves with: a round clock ~2 m across with large black
     hands and a digital readout ("Year 0000000, Day 1"), a food kiosk near
     the railing, a rules sign ("Welcome to Hell..."), and an open entrance
     to a small room with seven metal-framed beds, a drinking fountain and
     a bathroom with a full-length mirror.
   - Every book identical: light brown calfskin, gilded edges, thick white
     pages, solid blocks of gibberish text.
   - Lights out at night; the only light is a faint greenish glow from the
     dim exit sign facing into the room with the beds.
   ==========================================================================*/

import * as THREE from '../vendor/three.module.js';

/* ---------------------------------------------------------------- constants */

// Book-faithful dimensions (feet converted to meters).
// Long enough that the periodic zone (breaks + stairwells + shelf bays) covers
// the whole fog-visible range around the wraparound seam (±WRAP_X), so nothing
// far away changes visibility when the player is shifted across it.
const CORRIDOR_LEN = 1600;
const CORRIDOR_W   = 3.6;         // nominal corridor width (book faces to slab edge)
// seven bed positions per chamber, every one of them separate: two down the
// left wall, one by the right wall (set forward so its head clears the
// bathroom doorway), two in the middle, two across the back —
// and none of them in the doorway's path. Shared by the geometry and the
// collision boxes so the two can never drift apart.
// The middle column leaves a walking lane from the entrance to the bathroom
// doorway: down the east wall, west through the gap behind the middle beds
// (their south faces stop 1.27 m clear of the back beds' north faces), then
// south through the gap between the two back beds.
const BED_SPOTS = (rx, mir) => [
  [rx - 2.6, mir(-5.2), 0], [rx - 2.6, mir(-7.9), 0],
  [rx + 1.5, mir(-7.0), 0],
  [rx, mir(-5.0), 0], [rx, mir(-7.2), 0],
  // the two back beds hug the corners: the gap between them is the only
  // approach to the bathroom doorway in the back wall (middle-west), so the
  // east bed sits hard against the east wall instead of the middle
  [rx - 2.4, mir(-9.95), Math.PI / 2], [rx + 2.3, mir(-9.95), Math.PI / 2],
];
const RAIL_H       = 1.22;        // ~4 ft high railing
const CHASM_W      = 30;          // ~100 ft span across the chasm
const WING_DEPTH   = 24;          // depth of each floor slab (corridor + stacks)
const FLOOR_H      = 4.1576;      // floor-to-floor height: 12 ft clear (the
                                  // 4-ft rail plus the "eight-foot space
                                  // between the railing and the ceiling of
                                  // the floor above") + the 0.5 m slab
const SHELF_H      = 2.2352;      // bookshelf height: 7' 4" — 8 shelves (the story's
                                  //   count) x (10" volume + 1" board)
const DETAIL_MIN   = -11;         // lowest storeys with chambers and chamber detail
const DETAIL_MAX   = 11;          // highest storeys with full detail
// Extension storeys beyond the player's wrap window: the stack of matching
// floors seen across the chasm keeps going until the fog swallows its ends,
// so the chasm has no top and no bottom, as in the story. The extension
// reaches ±360 m so the build ends sit ≥300 m from either vertical wrap
// seam — beyond the FogExp2(0.006) visibility line — exactly like the hall's
// periodic zone covers the fog-visible range around its seam, so nothing far
// away changes visibility when the player is shifted across it.
const LEVEL_MIN    = DETAIL_MIN - 61;
const LEVEL_MAX    = DETAIL_MAX + 61;
const LEVELS       = [];          // floor indices (player floor = 0)
for (let i = LEVEL_MIN; i <= LEVEL_MAX; i++) LEVELS.push(i);
const DETAIL_LEVELS = [];         // storeys that get chambers and chamber detail
for (let i = DETAIL_MIN; i <= DETAIL_MAX; i++) DETAIL_LEVELS.push(i);
// Step 3b (wrap-seam fix): chamber detail on EVERY storey, not just the band.
// The vertical wrap shifts the player one WRAP_Y_PERIOD up or down; for the
// swap to be invisible, content at y and y ± period must be identical
// everywhere the player can stand. A single 23-storey band cannot map onto
// itself under a 23-storey shift (band floor +11 lands on facade floor -12),
// so the band edges always popped when flying across WRAP_Y_TOP/BOT. With
// detail on every storey the content is FLOOR_H-periodic and any multiple of
// FLOOR_H — including WRAP_Y_PERIOD — preserves it. Measured cost: about
// +200 k instances (~15 % of the total) and a few thousand colliders.
const DETAIL_ALL = true;
const hasDetail = (L) => DETAIL_ALL || (L >= DETAIL_MIN && L <= DETAIL_MAX);
const DETAIL_BUILD_LEVELS = DETAIL_ALL ? LEVELS : DETAIL_LEVELS;
// stairwell pocket wall boxes, recorded during stairwell build and
// registered as colliders once COLLIDERS exists (BoxBatch is visual-only)
const POCKET_WALL_BOXES = [];
const ROOF_Y       = (LEVEL_MAX + 1) * FLOOR_H;    // top slab height
// Vertical shift for the wraparound: with detail on every storey the content
// is FLOOR_H-periodic, so any multiple of FLOOR_H leaves the view identical
// under the shift; 23 storeys is kept because the dust field is sized off it.
// The roof/pit caps sit far beyond the fog line.
const WRAP_Y_PERIOD = DETAIL_LEVELS.length * FLOOR_H;
const WRAP_Y_TOP   = 59.5;        // fly above this and the world shifts down
const WRAP_Y_BOT   = -56.5;       // sink below this and the world shifts up

const BAY_W = 1.8288;                               // book face: 48 x 1.5" = 6' 0"
const BAY_PITCH = BAY_W + 0.09;                     // bay center-to-center: the
                                                    //   2-inch divider straddles
                                                    //   the boundary, never a spine
const N_BAYS = Math.floor(CORRIDOR_LEN / BAY_PITCH);
// Bookcase unit: each case carries its own 1-inch side panel (so two
// case touching reads as 2 inches), a bottom shelf on the floor and a top
// shelf resting on the topmost books — every unit whole, no board ever
// cutting into a book.
const SHELF_T = 0.05;                 // top and bottom shelf-board thickness
const DIV_W = 0.0254;                 // 1" side panel per bookcase face
const BOOK_W = BAY_PITCH - 2 * DIV_W; // books span between the dividers
const BOOK_H = SHELF_H - 2 * SHELF_T; // books rest on the bottom board and
                                      // the top board rests on the books

// The hall is grown outward from the spawn bedroom, in the order the book
// reads: spawn the bedroom, grow a run of shelves ~150 yards east and west,
// drop a stairwell at each end of the run, grow another ~150 yards from each
// stairwell, and the next bedroom lands at the far end — repeat until the
// corridor is filled. The book puts the breaks "about every three hundred
// yards or so": bedroom centre to stairwell centre is 138 m (≈150 yd),
// bedroom to bedroom one full period is 276 m (≈302 yd). The period is a
// multiple of the 6 m ceiling-light lattice, so the fixture row keeps its
// phase across the wraparound seam (see fixtures below).
const STAIR_OFF = 138;                    // bedroom centre → stairwell centre
const BED_PERIOD = 2 * STAIR_OFF;         // bedroom centre → next bedroom centre
const BREAKS = [0];                       // the spawn bedroom comes first
const STAIR_XS = [];
for (const s of [1, -1]) {
  let prev = 0;                           // last bedroom placed in this direction
  for (;;) {
    const b = prev + s * BED_PERIOD;      // next bedroom
    if (Math.abs(b) > CORRIDOR_LEN / 2) break;
    BREAKS.push(b);
    STAIR_XS.push(prev + s * STAIR_OFF);  // stairwell at the run's far end
    prev = b;
  }
  // the run leaving the last bedroom gets its stairwell too when the corridor
  // has room; the run beyond it is then cut short by the corridor end
  const tail = prev + s * STAIR_OFF;
  if (Math.abs(tail) <= CORRIDOR_LEN / 2) STAIR_XS.push(tail);
}
BREAKS.sort((a, b) => a - b);
STAIR_XS.sort((a, b) => a - b);
// Wraparound seam: the hall's contents repeat exactly every BED_PERIOD
// (bedrooms on multiples of it, stairwells at the half-offsets between), so
// shifting the player back one period when crossing ±WRAP_X leaves the view
// identical on both sides of the jump — the stacks read as endless, as in
// the novel, without building (or rendering) more world. The corridor ends
// (±800 m) sit 320 m from the seam, beyond the fog line.
const WRAP_X = 480, WRAP_PERIOD = BED_PERIOD;
const BREAK_W = 3.6;                               // width of the gap
// each break is a solid panel flush with the shelf wall: fixtures (clock,
// readout, sign, slot) mount on it and the chamber entrance is an opening
// at its right end
const PANEL_HALF = 3.4;
// The break panel must STOP at the inner book bays, not reach into them: a
// panel front stacked on a book front z-fights into a pale shimmering band
// over half of each innermost bookcase. The two inner faces are not mirror
// images (the east row is buried one BURY past the chamber wall, the west
// row's end falls on its own bay grid), so the panel edges are derived from
// the run placement in BREAK_EDGE_W / BREAK_EDGE_E below, next to BURY.
const DOOR_IN0 = 1.7;                              // entrance opening offsets
const DOOR_IN1 = 3.4;
const FOOT = 0.3048;                               // one foot, for head raises
const DOOR_HEAD = 2.2 + 2 * FOOT;                  // chamber entrance head height
const STAIR_HEAD = SHELF_H + 2 * FOOT;             // stairwell entrance head height

// Wing geometry. Wing A (the player's) occupies z in [-24, front] with the
// chasm edge at `front`; wing B (the opposite block) mirrors about CHASM_W/2.
// The chasm edge overhangs the nominal wing front by HALL_OVERHANG so the
// clear floor from the bookcase bottom edge (shelf + 0.28) to the edge
// measures a full 12 feet.
// The rail is anchored into the hall floor RAIL_INSET (~6 in) inside the
// floor edge, so every post stands fully on the carpeted slab instead of
// perched on the edge line.
const HALL_CLEAR = 12 * FOOT;     // spec: bookcase bottom to chasm edge
const HALL_OVERHANG = HALL_CLEAR - CORRIDOR_W + 0.04;
const RAIL_INSET = 0.15;
const WING_A = { back: -WING_DEPTH, front: HALL_OVERHANG, rail: HALL_OVERHANG - RAIL_INSET, shelf: -(CORRIDOR_W + 0.24), lightZ: -CORRIDOR_W / 2 };
const WING_B = { back: CHASM_W + WING_DEPTH, front: CHASM_W - HALL_OVERHANG, rail: CHASM_W - HALL_OVERHANG + RAIL_INSET, shelf: CHASM_W + CORRIDOR_W + 0.24, lightZ: CHASM_W + CORRIDOR_W / 2 };
// Slab span per wing: 0.6 m buried past the back wall, front face flush with
// the hall edge. The carpet carries to the edge (inset only a centimetre so
// the carpet and slab box faces never end up coplanar), so the floor reads as
// one continuous carpet surface — no lip, no seam, no colour change near the
// railing.
const slabSpan = (w) => {
  const back = w.back + (w === WING_A ? -0.6 : 0.6);
  const front = w.front;
  return { zc: (back + front) / 2, dep: Math.abs(front - back) };
};

// Bed-chamber footprints, one per break per side: the rooms are only 3.3 m
// tall with their ceiling plane at +3.28, so the vertical clamp has to drop
// to them inside the room instead of the 4.5 m storey ceiling. Same bounds
// the build loop uses (rx = break x, z from the shelf wall to -12.9, the
// bathroom room's back wall, mirrored).
const CHAMBER_RECTS = [];
for (const bx of BREAKS) {
  for (const side of [1, -1]) {
    const mir = (zz) => (side > 0 ? zz : CHASM_W - zz);
    // The front bound reaches past the panel/wall band (-4.08..-3.60) into a
    // sliver of hall air: at the old -4.08 the rejection let motes spawn
    // inside the solid band, where their point sprites poke through the inner
    // face and read as stray specks hanging in the bedroom.
    // The back and side bounds get the same margin treatment: a mote centred
    // in the wall slab still renders half of its ~5.5 cm sprite past the inner
    // face, which reads as stray specks inside the chamber (the old flush -12.9
    // back bound left exactly those). The rejection is footprint-only with no
    // height test: the whole field drifts (dust.position.y = -dustFall), so a
    // mote parked in the slab band above or below the chamber sweeps through
    // the room's height window on every wrap cycle and speckles the air inside.
    // Slab-band motes are invisible at rest, so dropping them costs no dust.
    // Front bound clears the panel/wall band (-4.08..-3.60), the inner face
    // and the doorway threshold sliver: at +0.44 motes parked at z ~ -3.3
    // (threshold air) survived rejection and, under the field drift, speckled
    // the room's height window at the doorway.
    const zFront = mir(WING_A.shelf + 1.2), zBack = mir(-13.25);
    CHAMBER_RECTS.push({ x0: bx - 3.75, x1: bx + 3.75,
                         z0: Math.min(zFront, zBack), z1: Math.max(zFront, zBack) });
  }
}

const SPAWN = new THREE.Vector3(0, 1.65, -1.8);    // where the protagonist awoke
const SPAWN_YAW = -Math.PI / 2;                    // facing down the corridor (+x)

// Deterministic RNG so the library is the same on every visit.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261215);
const rr = (a, b) => a + rand() * (b - a);

/* ---------------------------------------------------------------- renderer */

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.getElementById('app').appendChild(renderer.domElement);
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 900);
camera.rotation.order = 'YXZ';

/* ------------------------------------------------------------ canvas textures */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function toTexture(canvas, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = MAX_ANISO;
  return t;
}

// Drab gray, highly functional public-building carpet.
function texCarpet() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#67645c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = 88 + Math.floor(rand() * 30);
    g.fillStyle = `rgba(${v},${v - 2},${v - 8},0.5)`;
    g.fillRect(rand() * 256, rand() * 256, 1.6, 1.6);
  }
  // plain, seamless: the story calls it "drab, gray, highly functional"
  return toTexture(c, 300, 12);
}

// Poured concrete for slabs, walls and ceilings.
function texConcrete() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#7b766c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i++) {
    const v = 100 + Math.floor(rand() * 40);
    g.fillStyle = `rgba(${v},${v - 3},${v - 10},0.35)`;
    g.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  // no stain ellipses here: box faces span the whole texture, so on small
  // horizontal faces (treads, landings) they read as round dirty spots
  return toTexture(c);
}

// Walls of identical volumes, as the novel describes it: "Each volume appeared
// to be identical on the outside. They were bound in light brown high-quality
// calfskin. The edges were gilded in bright gold." So every spine gets the same
// light brown calfskin and the same bright gilt edges — one uniform edition.
// One texture = one 6' 0" x 7' 4" bay face.
function texBooks() {
  // 8 rows over the 7' 4" shelf: 10" volumes on 1" boards (11" pitch);
  // 48 spines over the 6' 0" bay = 1.5" thick (the story's 1,600 books
  // per 200' shelf)
  const [c, g] = makeCanvas(1024, 1024);
  const rows = 8, rowH = 1024 / rows;                      // rowH = 11"
  g.fillStyle = '#150e07'; g.fillRect(0, 0, 1024, 1024);
  const n = 48, w = 1024 / n;
  for (let row = 0; row < rows; row++) {
    const top = row * rowH;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      // Mid-brown calfskin, not light brown: under the ceiling fixtures the
      // nearby bays take enough light that a #b28d66 albedo clips to a flat
      // pale tan and the whole run reads as a washed board instead of books.
      g.fillStyle = '#7d5f41';                               // brown calfskin
      g.fillRect(x + 2, top, w - 4, rowH - 12);              // 10" tall
      g.fillStyle = 'rgba(28,17,8,0.55)';                    // seam between volumes
      g.fillRect(x + w - 5, top, 3, rowH - 12);
      g.fillStyle = 'rgba(205,165,80,0.5)';                  // gilt edges, muted
      g.fillRect(x + 4, top + 6, w - 8, 3);
      g.fillRect(x + 4, top + rowH - 20, w - 8, 3);
    }
    // baked-in shelf board between rows: 1" of the 11" pitch
    g.fillStyle = '#241a10'; g.fillRect(0, top + rowH - 12, 1024, 12);
    g.fillStyle = 'rgba(120,95,60,0.35)'; g.fillRect(0, top + rowH - 12, 1024, 3);
  }
  return toTexture(c);
}

// The big round wall clock: cream face, large black hands. `hourA` is the
// hour-hand angle, clockwise from 12 (Math.PI = six o'clock, -PI/3 = ten).
// The day clock stops at six, the night one at ten; setLights swaps the map.
function texClock(hourA) {
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = '#0f0c09'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#ece3cd';
  g.beginPath(); g.arc(256, 256, 236, 0, 7); g.fill();
  g.lineWidth = 10; g.strokeStyle = '#191713';
  g.beginPath(); g.arc(256, 256, 231, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) {                             // tick marks
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const r0 = major ? 196 : 210, r1 = 222;
    g.strokeStyle = '#191713'; g.lineWidth = major ? 9 : 3;
    g.beginPath();
    g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0);
    g.lineTo(256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1);
    g.stroke();
  }
  g.strokeStyle = '#141210'; g.lineCap = 'round';
  g.lineWidth = 15;                                          // hour hand
  g.beginPath(); g.moveTo(256, 256);
  g.lineTo(256 + Math.sin(hourA) * 116, 256 - Math.cos(hourA) * 116);
  g.stroke();
  g.lineWidth = 9;                                           // minute at 12
  g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 78); g.stroke();
  g.fillStyle = '#141210';
  g.beginPath(); g.arc(256, 256, 13, 0, 7); g.fill();
  return toTexture(c);
}

// the digital readout hangs UNDER the clock, not on its face
function texReadout() {
  const [c, g] = makeCanvas(256, 96);
  g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 92);
  g.fillStyle = '#ff4136';
  g.shadowColor = '#ff4136'; g.shadowBlur = 8;
  g.font = 'bold 30px "Courier New", monospace';
  g.textAlign = 'center';
  g.fillText('YEAR 0000000', 128, 40);
  g.fillText('DAY 1', 128, 76);
  return toTexture(c);
}

function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y); line = w; y += lh;
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y + lh;
}

// The reflective rules sign, large black letters.
const SIGN_WELCOME =
  'Welcome to Hell. This Hell is based upon a short story by Jorge Luis Borges from your world called \u201CThe Library of Babel.\u201D Here you will find all the books that can possibly be written. When you are ready to leave, find the book describing your earthly life story (without errors, e.g., in spelling, grammar, etc.) and submit the story through the slot below this sign. If the story is accepted, you will be admitted into a glorious heaven filled with wonders and joys beyond your imagination. During your stay you may be interested in reading a book on Zoroastrianism. By special arrangement, there is one on every floor. The other books are randomized. The food kiosk will provide whatever you would like to eat. Just ask for it. We would ask that you please follow a few simple rules during your stay in Hell:';
const SIGN_RULES = [
  '1. Please be kind. Treat others as you would like to be treated. Failure to do this will bring unhappiness and misery to you and your fellow citizens.',
  '2. Do not get discouraged. Remember nothing lasts forever. Someday this will be a distant memory.',
  '3. Please leave towels on the floor if you wish them to be cleaned. Hang up those you wish to use again.',
  '4. Books not in your possession will be returned to their original place on the stacks every night. A book will be considered in your possession if you are touching it.',
  '5. If you are killed you will be restored to life on the following day. Please try to avoid death as much as possible.',
  '6. All contracts, bonds, commitments, covenants, pledges, and promises entered into prior to your entering Hell are null and void. This includes, but is not limited to: debt, marriage, natural births and adoptions, requirements of citizenship, military obligations, student loans, etc.',
  '7. Remember you are never really alone. Although it may feel like it for very long stretches of time.',
  '8. Please don\u2019t write on, mark, or mar library materials. Although repairs are made nightly, we would like to keep repairs to a minimum.',
  '9. Lastly, you are here to learn something. Don\u2019t try to figure out what it is. This can be frustrating and unproductive.',
];
// One reflective sign per break, single-sided like the novel describes: the
// welcome text and all nine rules on the one face that faces the hallway,
// large black letters, the slot below the sign.
function texSign() {
  const [c, g] = makeCanvas(1280, 1440);
  g.fillStyle = '#d9ded1'; g.fillRect(0, 0, 1280, 1440);    // reflective bg
  g.strokeStyle = '#1c1c1c'; g.lineWidth = 16; g.strokeRect(8, 8, 1264, 1424);
  g.fillStyle = '#141414'; g.textAlign = 'center';
  g.font = 'bold 78px Georgia, serif';
  g.fillText('WELCOME TO HELL', 640, 100);
  g.textAlign = 'left';
  let y = 170;
  g.font = '26px Georgia, serif';
  y = wrapText(g, SIGN_WELCOME, 56, y, 1168, 32);
  y += 18;
  for (const rule of SIGN_RULES) y = wrapText(g, rule, 56, y, 1168, 32) + 10;
  g.textAlign = 'center'; g.font = 'italic 34px Georgia, serif';
  g.fillStyle = '#3a3a3a';
  g.fillText('We hope you enjoy your stay here.', 640, 1392);
  return toTexture(c);
}

function texKioskSign(letters) {
  const [c, g] = makeCanvas(256, 96);
  g.fillStyle = '#14161a'; g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#3c4247'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 92);
  if (letters) {
    g.fillStyle = '#7dff9c'; g.textAlign = 'center';
    g.shadowColor = '#7dff9c'; g.shadowBlur = 8;
    g.font = 'bold 27px "Courier New", monospace';
    g.fillText('FOOD KIOSK', 128, 42);
    g.font = '15px "Courier New", monospace';
    g.fillText('JUST ASK', 128, 70);
  }
  return toTexture(c);
}

function texExit() {
  const [c, g] = makeCanvas(128, 48);
  g.fillStyle = '#03140a'; g.fillRect(0, 0, 128, 48);
  g.fillStyle = '#6dffaa'; g.textAlign = 'center';
  g.shadowColor = '#6dffaa'; g.shadowBlur = 7;
  g.font = 'bold 30px "Courier New", monospace';
  g.fillText('EXIT', 64, 34);
  return toTexture(c);
}

/* ---------------------------------------------------------------- materials */

const carpetTex = texCarpet();
const concreteTex = texConcrete();
const bookTex = texBooks();

const matCarpet   = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.96, dithering: true });
const matConcrete = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.92 });
const matPlaster  = new THREE.MeshStandardMaterial({ color: 0x8d887c, roughness: 0.95, dithering: true });
const matWoodDark = new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 0.7, metalness: 0.25 });
const matRail     = new THREE.MeshStandardMaterial({ color: 0x77402e, roughness: 0.58, metalness: 0.45 });
// Twin for the chamber fittings (bed frames, bath arms, curtain rods): the
// hall copy gets the glow-leak mask below so the railing posts stop catching
// the exit-sign glow through the wall; the room copy keeps it, because a
// bed frame indoors is supposed to sit in the sign's green pool.
const matRailRoom = matRail.clone();
const matFixture  = new THREE.MeshStandardMaterial({ color: 0xb8b2a4, emissive: 0xfff3da, emissiveIntensity: 1.5, roughness: 0.4 });
const texClockDay   = texClock(Math.PI);
const texClockNight = texClock(-Math.PI / 3);
const matClock    = new THREE.MeshStandardMaterial({ map: texClockDay, roughness: 0.55 });
// radium-style: with the lights out the face glows faintly so the hands
// (and their swing to ten o'clock) stay readable in the dark corridor
matClock.emissive = new THREE.Color(0xffffff);
matClock.emissiveMap = texClockDay;
matClock.emissiveIntensity = 0;
const matReadout  = new THREE.MeshStandardMaterial({ map: texReadout(), emissive: 0xff4136, emissiveIntensity: 0.55, emissiveMap: texReadout(), roughness: 0.5 });
const matSlotInk  = new THREE.MeshLambertMaterial({ color: 0x070707 });
// signs read like speed-limit signage: a reflective sheeting background
// that catches the fluorescents and glows faintly
const matSign = new THREE.MeshStandardMaterial({ map: texSign(), roughness: 0.3, metalness: 0.15, emissive: 0x3c3a34, emissiveIntensity: 0.55 });
const matKiosk    = new THREE.MeshStandardMaterial({ color: 0x6d7278, roughness: 0.45, metalness: 0.5 });
// two plate textures: with letters (day) and blank (lights out, when the
// kiosk is unstaffed and its sign goes dark)
const texKioskLetters = texKioskSign(true);
const texKioskBlank = texKioskSign(false);
const matKioskSign = new THREE.MeshStandardMaterial({ map: texKioskLetters, emissive: 0x7dff9c, emissiveIntensity: 0.35, emissiveMap: texKioskLetters, roughness: 0.5 });
// blank housing colour for the kiosk sign's back and edges: matches the
// sign face's dark background so the slab reads as one dark board
const matKioskSignBack = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.5 });
const matExit     = new THREE.MeshStandardMaterial({ color: 0x04180c, emissive: 0x53ff9c, emissiveIntensity: 0.9, emissiveMap: texExit(), roughness: 0.6 });
// plain housing for the sides that are not looking into the room
const matExitBlank = new THREE.MeshStandardMaterial({ color: 0x04180c, roughness: 0.6 });
const matMattress = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.92 });
const matPaper = new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.95 });
const matSoap = new THREE.MeshStandardMaterial({ color: 0xcfe0da, roughness: 0.4 });
const matCurtain = new THREE.MeshStandardMaterial({ color: 0xd8e4e6, roughness: 0.9, side: THREE.DoubleSide });
const matPillow   = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.95 });
// The old narrow lobe (roughness 0.25 / metalness 0.6) turned each point light
// into a tiny high-contrast highlight that stretched into warm combing streaks
// along the glass at grazing angles and boiled while strafing; a matte A/B
// stand-in confirmed the material was the cause. A wide, near-dielectric lobe
// keeps a soft sheen without the undersampled sparkle.
const matMirror   = new THREE.MeshStandardMaterial({ color: 0xa8b8c4, roughness: 0.5, metalness: 0.1, emissive: 0x1a2228, emissiveIntensity: 0.7 });
// chamber ceiling: reads as dimly lit plaster while the lights are on,
// goes dark at night like the rest of the chamber
const matRoomCeil = new THREE.MeshStandardMaterial({ color: 0x8d887c, roughness: 0.95, emissive: 0x7a746a, emissiveIntensity: 0.55 });

// --- chamber-interior light mask ------------------------------------------
// The hall fixture and stairwell point lights carry no shadow maps, so their
// light passes straight through solid plaster and lands on chamber walls as
// oblong pools — the "halo" artifact — whose smooth gradients then quantise
// into visible moire bands on 8-bit output.  Chambers are sealed interiors:
// hall lighting must not contribute to them.  The greenish exit-sign glow
// (g > r) has to keep spilling in, so instead of dropping every point light
// on these materials we zero warm-dominant point lights per fragment by
// inlining a patched lights_fragment_begin chunk (the fixture/stairwell lamp
// colour 0xfff3da is warm-dominant; the exit glow 0x44ff88 is not).  These
// surfaces also get dithering so any residual gradient quantisation dithers
// out instead of banding.
const HALL_LEAK_MARK = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
const HALL_LEAK_KILL = HALL_LEAK_MARK +
    '\n\t\tif ( pointLight.color.r > pointLight.color.g ) directLight.color = vec3( 0.0 );';
function noHallLeak(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace(HALL_LEAK_MARK, HALL_LEAK_KILL)
    );
  };
  mat.dithering = true;
  return mat;
}
const matPlasterIn = noHallLeak(matPlaster.clone());  // chamber walls / soffits
const matCarpetIn  = noHallLeak(matCarpet.clone());   // chamber floors
noHallLeak(matRoomCeil);                              // chamber ceilings (chamber-only material)

// The mirror-image leak. The exit glow rides a point light 0.4 m behind the
// chamber front wall, so with no shadow maps it shines straight through the
// solid panel and slab and paints a green wash on the corridor-side ceiling
// and carpet above and in front of each doorway — surfaces the sign cannot
// possibly light. The chamber clones above keep the glow (the pool around the
// doorway from inside is the point of it); every large corridor-side surface
// zeroes green-dominant point lights per fragment instead.
const GLOW_LEAK_KILL = HALL_LEAK_MARK +
    '\n\t\tif ( pointLight.color.g > pointLight.color.r ) directLight.color = vec3( 0.0 );';
function noGlowLeak(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace(HALL_LEAK_MARK, GLOW_LEAK_KILL)
    );
  };
  return mat;
}
noGlowLeak(matPlaster);
noGlowLeak(matCarpet);
// The hall ceiling underside is the slab above (concrete): the carpet layer
// only covers floor tops, so without this the glow pool painted straight onto
// concrete over each doorway. Chambers use their own plaster/carpet/ceiling
// clones, never bare concrete.
noGlowLeak(matConcrete);
// door-lintel soffit: plaster colour like matRoomCeil but a gentler emissive
// floor, so the lintel's unlit underside doesn't read as a black wedge above
// the doorway (setLights keeps it in step with the room ceilings)
const matSmock    = new THREE.MeshStandardMaterial({ color: 0xe9e5da, roughness: 0.94 });
// the laid-flat smock's top piece: a rectangle with a half-circle neck notch
// cut out of the head edge (the story's "hole cut out at the top"), extruded
// to a 3 cm slab so it reads like cloth laid on the blanket, not a panel
const smockTopGeo = (() => {
  const W = 0.17, L = 0.15, R = 0.08;   // half-width, half-length, neck radius
  const s = new THREE.Shape();
  s.moveTo(-W, -L);
  s.lineTo(W, -L);
  s.lineTo(W, L);
  s.lineTo(R, L);
  s.absarc(0, L, R, 0, Math.PI, true);  // half-circle notch bulging into the cloth
  s.lineTo(-W, L);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);              // shape plane lies flat, extrusion becomes thickness
  g.translate(0, -0.015, 0);            // centre the slab on the instance origin
  return g;
})();
// slippers: a flattened half-ellipsoid reads as a soft shoe at bed scale
// where a box reads as a brick; instanced per bed and scaled per pair
const slipperGeo = new THREE.SphereGeometry(0.5, 12, 8);
const matBlanket  = new THREE.MeshStandardMaterial({ color: 0x6d6a5e, roughness: 0.95 });
const matShelfBack = new THREE.MeshStandardMaterial({ color: 0x2b251f, roughness: 0.92 });

// Book-faced boxes: front face material differs per wing.
function booksMat(frontIndex) {
  // fully matte: at 0.82 the fixture pools put a broad grazing specular sheen
  // on the spines that washes whole bays to flat pale tan down the run
  const mk = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  const tex = [mk(bookTex), mk(bookTex)];
  return tex.map((bookMat) => [
    matWoodDark, matWoodDark, matWoodDark, matWoodDark,
    frontIndex === 4 ? bookMat : matWoodDark,
    frontIndex === 5 ? bookMat : matWoodDark,
  ]);
}
const booksMatsA = booksMat(4);   // wing A shelves face +z (corridor side)
const booksMatsB = booksMat(5);   // wing B shelves face -z
// Hall-side hardware next to a break takes the same leak as the hall ceiling:
// the glow light sits in the chamber, and the clock, its rim, the shelf run
// (uprights, box backs, book fronts) and the railing all stand on the hall
// side of the same solid band. None of them appear inside a chamber except
// one bathroom shelf (matWoodDark), so masking these costs almost nothing
// indoors; the chamber's rail fittings ride matRailRoom instead.
noGlowLeak(matRail);
noGlowLeak(matClock);
noGlowLeak(matWoodDark);
noGlowLeak(matShelfBack);
for (const m of new Set(booksMatsA.concat(booksMatsB).flat())) {
  if (m.map) noGlowLeak(m);
}

/* ------------------------------------------------------------ instancing kit */

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const dummy = new THREE.Object3D();

class BoxBatch {
  constructor(material, capacity) {
    this.mesh = new THREE.InstancedMesh(unitBox, material, capacity);
    this.mesh.count = 0;
    this.capacity = capacity;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  add(x, y, z, sx, sy, sz, ry = 0, color = null) {
    if (this.mesh.count >= this.capacity) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    this.mesh.setMatrixAt(this.mesh.count, dummy.matrix);
    if (color) this.mesh.setColorAt(this.mesh.count, color);
    this.mesh.count++;
  }
  finish() {
    const src = this.mesh;
    scene.remove(src);
    this.mesh = chunkify(src);
    scene.add(this.mesh);   // the constructor added the raw mesh; swap in the group
  }
}

/* ------------------------------------------------- step 3: spatial chunking */

// Every giant instanced mesh is split, once at build time, into static x/z
// cells so three.js can frustum-cull each cell on its own, and whole cells
// beyond the fog line can be hidden outright. Cells are keyed on true world
// position, not modulo the wraps: the built range already covers every wrap
// position, so the visible chunk set is identical at either side of a seam
// and wrapping never pops. A cell whose nearest point sits past the cull
// distance is fully fog-covered, so hiding it is invisible by construction.

const CHUNK_CX = 96;          // cell size in x, m
const CHUNK_CZ = 96;          // cell size in z, m
const CHUNK_CULL_DIST = 430;  // hide cells entirely beyond this, m
const CHUNKS = [];            // every chunk mesh, for the per-frame distance cull

const _chunkM = new THREE.Matrix4();
const _chunkP = new THREE.Vector3();
const _chunkC = new THREE.Color();

// Split one filled InstancedMesh into per-cell InstancedMeshes. The group
// and every child share the source's userData object, so look tags assigned
// after the split still reach the raycaster.
function chunkify(src) {
  const group = new THREE.Group();
  group.userData = src.userData;
  const buckets = new Map();
  for (let i = 0; i < src.count; i++) {
    src.getMatrixAt(i, _chunkM);
    _chunkP.setFromMatrixPosition(_chunkM);
    const key = Math.floor(_chunkP.x / CHUNK_CX) + '|' + Math.floor(_chunkP.z / CHUNK_CZ);
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { m: [], c: [] }));
    b.m.push(_chunkM.clone());
    if (src.instanceColor) b.c.push(src.getColorAt(i, _chunkC).clone());
  }
  for (const b of buckets.values()) {
    const im = new THREE.InstancedMesh(src.geometry, src.material, b.m.length);
    b.m.forEach((mx, i) => im.setMatrixAt(i, mx));
    if (b.c.length) b.c.forEach((c, i) => im.setColorAt(i, c));
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.userData = src.userData;
    group.add(im);
    CHUNKS.push(im);
  }
  src.dispose();
  return group;
}

function updateChunkCulling() {
  for (const im of CHUNKS) {
    const s = im.boundingSphere;
    im.visible = camera.position.distanceTo(s.center) - s.radius < CHUNK_CULL_DIST;
  }
}

/* ------------------------------------------------------------------- geometry */

// A floor/ceiling slab (or carpet layer) split into boxes around every
// stairwell opening, so the stair flights pass through instead of vanishing
// into solid concrete. The stairwells stand in the shelf walls between the
// bed chambers — two bays wide, midway between the chamber breaks — so each
// opening is the rectangle where a stairwell pocket cuts into the wall.
const STAIR_HW = BAY_W;   // opening half-width: two bays = 3.6 m

// Segment-driven layout. The shelf wall is generated as alternating ZONES
// (chamber breaks, stairwell pockets — the landing points of the growth
// loop above) and book RUNS that fill exactly the span between two zones:
// chamber, ~150 yards of books, stairwell, more books, next chamber, and so
// on down the hall. Each run places whole bays
// from its own west edge and owns its end trim — closing pier, cap pier or
// upright — so no bay is ever clipped to a zone and no dark void strip can
// appear at a boundary by construction. stairCapXs holds the two planes
// where the rows meet each stairwell pocket (run tail west of it, run head
// east of it); the full-height flush plaster piers straddle those planes.
const BURY = 0.07;                                  // run-end bury into trim
// Break-panel inner edges, taken from where the shelf runs actually place
// their bays so the panel butts the books instead of stacking a coplanar
// front on them. East: the run beside a break always starts buried one BURY
// past the chamber wall (westZone 'chamber'), so its first book face lands
// at PANEL_HALF + 2*BURY + DIV_W and the panel edge stops exactly there.
// West: the run's rowEnd never passes r.re = -PANEL_HALF, so its last book
// face is at most PANEL_HALF + DIV_W inboard; the edge stops a centimetre
// short of that worst case so a row ending exactly on the chamber wall can
// never stack its divider face on the panel edge. The run-end carpentry and
// the closing pier carry the shallow reveal between edge and books.
const BREAK_EDGE_E = PANEL_HALF + 2 * BURY + DIV_W;
const BREAK_EDGE_W = PANEL_HALF + DIV_W - 0.01;
const ZONE_CH = PANEL_HALF;                         // chamber half-span
const ZONE_ST = STAIR_HW + 0.2;                     // stairwell pocket half-span
const SHELF_RUNS = (() => {
  const half = CORRIDOR_LEN / 2;
  const zones = [];
  for (const bx of BREAKS) zones.push({ a: bx - ZONE_CH, b: bx + ZONE_CH, kind: 'chamber' });
  for (const m of STAIR_XS) zones.push({ a: m - ZONE_ST, b: m + ZONE_ST, kind: 'stair' });
  zones.sort((p, q) => p.a - q.a);
  const runs = [];
  let x0 = -half, wz = null;
  for (const z of zones) {
    if (z.a > x0 + 1e-6) runs.push({ xs: x0, re: z.a, westZone: wz ? wz.kind : 'end' });
    x0 = Math.max(x0, z.b);
    wz = z;
  }
  if (half > x0 + 1e-6) runs.push({ xs: x0, re: half, westZone: wz.kind });
  for (const r of runs) {
    const east = zones.find((z) => Math.abs(z.a - r.re) < 1e-6);
    r.eastZone = east ? east.kind : 'end';
    // A chamber face on the west end gets the bays buried so the bay end
    // face never sits coplanar with it. The bury goes EAST, away from the
    // zone edge: the west boundary of such a run is the chamber doorway
    // opening, and burying west (as this did) put the run's dark head trim
    // inside the opening, standing proud of the wall and reading as an
    // obstruction at the door. Two buries leave 7 cm of plaster sliver in
    // front of the first bay, so the boards still carry their usual slight
    // overhang past the head divider (as every run end does) while stopping
    // short of the jamb reveal plane at the zone edge.
    r.start = r.xs + (r.westZone === 'chamber' ? 2 * BURY : 0);
    r.n = Math.floor((r.re - r.start) / BAY_PITCH);
    r.rowEnd = r.start + r.n * BAY_PITCH;           // where the whole bays stop
  }
  return runs;
})();
const stairCapXs = STAIR_XS.map((m) => {
  let west = -Infinity, east = Infinity;
  for (const r of SHELF_RUNS) {
    if (Math.abs(r.re - (m - ZONE_ST)) < 1e-6) west = r.rowEnd;
    if (Math.abs(r.start - (m + ZONE_ST)) < 1e-6) east = r.start;
  }
  return [west, east];
});

// Each pocket is a U-shaped stair in plan: a hall-level landing between the
// doorway and the steps, then two straight parallel flights abutting each
// other and running away from the hall — the left bay diving a half storey,
// the right bay climbing a half storey — meeting at a landing set back at
// mid-height between the floors, with an up flight and a down flight leaving
// it. The flights are thin treads on a smooth sloping soffit, open
// underneath like the reference sketch, so the slab carries one wide opening
// from the hall landing to the mid landing and no floor under either flight.
function stairZ(w) {
  return w === WING_A ? (z) => z : (z) => CHASM_W - z;
}
function holedSlab(batch, yC, zc, sx, sy, sz, w) {
  const mz = stairZ(w);
  const ha = mz(-10.45), hb = mz(-3.6);
  const hz0 = Math.min(ha, hb), hz1 = Math.max(ha, hb);
  const xh = sx / 2, z0 = zc - sz / 2, z1 = zc + sz / 2;
  const xb = [-xh];
  // cut the opening 0.1 m wider than the pocket walls' inner faces so the
  // slab edges bury inside the wall thickness: cut flush at +/-1.8 left the
  // slab sides coplanar with the plaster and z-fought into stripe bands at
  // every floor level (they read as "hallway floor" extensions)
  for (const m of STAIR_XS) xb.push(m - STAIR_HW - 0.1, m + STAIR_HW + 0.1);
  xb.push(xh);
  for (let i = 0; i < xb.length - 1; i++) {
    const a = xb[i], b = xb[i + 1];
    if (b - a <= 0) continue;
    const mid = (a + b) / 2;
    const hole = STAIR_XS.some((m) => Math.abs(mid - m) < STAIR_HW);
    if (hole) {
      // leave the stairwell band open: slab only behind it (the pocket's
      // entry landing supplies the floor strip in front of the flights)
      if (hz0 - z0 > 0.01) batch.add((a + b) / 2, yC, (z0 + hz0) / 2, b - a, sy, hz0 - z0);
      batch.add((a + b) / 2, yC, (hz1 + z1) / 2, b - a, sy, z1 - hz1);
    } else {
      batch.add((a + b) / 2, yC, (z0 + z1) / 2, b - a, sy, sz);
    }
  }
}

// --- floor slabs, carpets, back walls, end walls, clerestory -------------
{
  const slabs = new BoxBatch(matConcrete, LEVELS.length * 60 + 8);
  const carpets = new BoxBatch(matCarpet, LEVELS.length * 52 + 8);
  const backs = new BoxBatch(matConcrete, 2 * LEVELS.length + 4);
  const ends = new BoxBatch(matConcrete, LEVELS.length * 4);
  const clefs = new BoxBatch(matPlaster,
    LEVELS.length * 2 * (STAIR_XS.length + BREAKS.length + 1) + 8);
  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    for (const w of [WING_A, WING_B]) {
      const sp = slabSpan(w);
      // slab: floor of this level AND ceiling of the one below. Both carry a
      // stairwell opening at each end of the wing (see the stair towers).
      holedSlab(slabs, y0 - 0.25, sp.zc, CORRIDOR_LEN + 1.2, 0.5, sp.dep, w);
      // carpets, back walls and clerestory on every storey: the wraparound
      // keeps the player within the detailed band, but a no-clip flight over
      // a facade corridor should still find a floored, walled hall
      holedSlab(carpets, y0 + 0.012, sp.zc, CORRIDOR_LEN, 0.02, sp.dep - 0.02, w);
      backs.add(0, y0 + 2.25, w.back - 0.3, CORRIDOR_LEN + 1.2, 4.5, 0.6);
      // clerestory band above the shelves (hides the space behind stacks),
      // broken at each stairwell so the shaft stays open. The gap edges sit
      // inside the flush pier hulls, so a band end is always buried in a
      // full-height pier: an end left exposed over the opening showed its
      // unlit underside as a dark sliver at the pocket top corner (the piers
      // hide the book-row ends; this hides the band ends the same way).
      const cz = w.shelf + (w === WING_A ? 0.07 : -0.07);
      const bandY = y0 + (SHELF_H + FLOOR_H) / 2;
      // Gaps at the stairwells and at the chamber doorways: the doorway gap
      // lets the raised head (DOOR_HEAD) through, since the band bottom
      // (SHELF_H) would otherwise cap the opening below it. The gap now spans
      // the whole break panel, not just the doorway: the panel front sits on
      // the band plane, so a band bottom edge at shelf height would stand
      // proud of the panel and read as a crisp horizontal line across it.
      // The gap ends bury in the panel jambs / pier hulls below y 3.3; above
      // the panel top a patch closes the band again over each break.
      const gaps = [];
      for (let s = 0; s < STAIR_XS.length; s++) {
        const m = STAIR_XS[s];
        const [capW, capE] = stairCapXs[s];
        gaps.push([Math.max(capW, m - STAIR_HW - 0.2) - 0.01,
          Math.min(capE, m + STAIR_HW + 0.2) + 0.01]);
      }
      for (const b of BREAKS) gaps.push([b - BREAK_EDGE_W, b + BREAK_EDGE_E]);
      gaps.sort((p, q) => p[0] - q[0]);
      let cx0 = -CORRIDOR_LEN / 2;
      for (const [g0, g1] of gaps) {
        if (g0 > cx0) clefs.add((cx0 + g0) / 2, bandY, cz, g0 - cx0, FLOOR_H - SHELF_H, 0.34);
        cx0 = g1;
      }
      if (CORRIDOR_LEN / 2 > cx0) clefs.add((cx0 + CORRIDOR_LEN / 2) / 2, bandY, cz, CORRIDOR_LEN / 2 - cx0, FLOOR_H - SHELF_H, 0.34);
      for (const b of BREAKS) {
        clefs.add(b + (BREAK_EDGE_E - BREAK_EDGE_W) / 2, y0 + (3.3 + FLOOR_H) / 2, cz,
          BREAK_EDGE_W + BREAK_EDGE_E, FLOOR_H - 3.3, 0.34);
      }
    }
  }
  // roof slab over the top level (far above the fog line: the facade storeys
  // below it carry the stack of floors across the chasm)
  for (const w of [WING_A, WING_B]) {
    const sp = slabSpan(w);
    slabs.add(0, ROOF_Y - 0.25, sp.zc, CORRIDOR_LEN + 1.2, 0.5, sp.dep);
  }
  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    for (const w of [WING_A, WING_B]) {
      const sp = slabSpan(w);
      ends.add(-CORRIDOR_LEN / 2 - 0.3, y0 + 2.25, sp.zc, 0.6, 4.5, sp.dep);
      ends.add(CORRIDOR_LEN / 2 + 0.3, y0 + 2.25, sp.zc, 0.6, 4.5, sp.dep);
    }
  }
  // --- stairwells in the shelf walls ---------------------------------------
  // The story moves its people between floors through stairwells, and the
  // hall never ends, so the stairs stand at regular intervals along it:
  // between two bed chambers the wall gives up two bays of books to a
  // pocket, entered through a doorway perpendicular to the hall like the
  // chambers'. In the pocket one flight climbs a full storey and one dives
  // a full storey, with a clear lane between them for travelling up and down.
  // The pocket wall boxes are recorded here and registered as colliders
  // below once COLLIDERS exists: BoxBatch is visual-only, so without this
  // the stairwell walls could be walked through with no-clip off.
  {
    const steps = new THREE.InstancedMesh(unitBox, matConcrete, LEVELS.length * STAIR_XS.length * 2 * (4 * 10));
    // soffits share the treads' concrete material so the underside and the
    // sloping flanks read as the same solid mass as the steps themselves.
    // The plate is narrower than the treads (1.70 vs 1.74) so its side
    // faces sit recessed inside the tread sides instead of lying coplanar
    // with them — coplanar faces z-flickered into hatched streak bands
    // across the flanks whenever the player moved. The tread sides
    // themselves form the stepped side mass: one box per step touching
    // the next at an edge, so no two side faces are ever coplanar.
    const soffits = new THREE.InstancedMesh(unitBox, matConcrete, LEVELS.length * STAIR_XS.length * 2 * 2);
    let fi = 0;
    const walls = new BoxBatch(matPlaster, LEVELS.length * STAIR_XS.length * 2 * 4);
    const landings = new BoxBatch(matConcrete, LEVELS.length * STAIR_XS.length * 4);
    let si = 0;
    // Shafts at EVERY storey, not just the detailed band: the hall is
    // infinite, so a climb must never dead-end. Every level carries the same
    // pocket geometry (the per-level body below has no storey-dependent
    // branches), which also keeps the vertical wrap invisible: shifting the
    // player one WRAP_Y_PERIOD maps every view onto an identical one.
    for (const L of LEVELS) {
      const y0 = L * FLOOR_H;
      for (const w of [WING_A, WING_B]) {
        const mz = stairZ(w);
        // Side walls run forward to the reveal plane (mz(-3.62)), 2 cm behind
        // the book face so nothing is coplanar with the book boxes' front
        // faces. They used to stop 0.42 m short (mz(-4.02)): the doorway
        // reveal then read off-centre, the cap pier standing proud of the
        // recessed wall edge on one side of the entrance and the bare wall
        // edge on the other. On one plane the entrance sides line up straight
        // with the stairwell walls from every angle; the cap piers and lintel
        // sit 2 cm behind this plane so their overlapping hulls never z-fight.
        const zLo = Math.min(mz(-10.4), mz(-3.62));
        const zHi = Math.max(mz(-10.4), mz(-3.62));
        const zc = (zLo + zHi) / 2, zd = zHi - zLo;
        for (const m of STAIR_XS) {
          // pocket sides and back, full floor height so stacked segments
          // butt flush (a 0.5 m seam slot read as a streaky band at grazing
          // angles)
          walls.add(m - 1.9, y0 + FLOOR_H / 2, zc, 0.2, FLOOR_H, zd);
          walls.add(m + 1.9, y0 + FLOOR_H / 2, zc, 0.2, FLOOR_H, zd);
          walls.add(m, y0 + FLOOR_H / 2, mz(-10.5), 4.0, FLOOR_H, 0.2);
          POCKET_WALL_BOXES.push(
            { minX: m - 2.0, minY: y0, minZ: zLo, maxX: m - 1.8, maxY: y0 + FLOOR_H, maxZ: zHi },
            { minX: m + 1.8, minY: y0, minZ: zLo, maxX: m + 2.0, maxY: y0 + FLOOR_H, maxZ: zHi },
            { minX: m - 2.0, minY: y0, minZ: Math.min(mz(-10.5) - 0.1, mz(-10.5) + 0.1), maxX: m + 2.0, maxY: y0 + FLOOR_H, maxZ: Math.max(mz(-10.5) - 0.1, mz(-10.5) + 0.1) });
          // down flight, left half: ten thin treads diving away from the hall.
          // Treads/soffits keep a 1 cm clearance from the pocket walls
          // (1.82 wide at +/-0.88 -> sides at 1.79): any contact with the
          // wall inner face leaves an intersection crease across the
          // plaster where the sloping mass exits the wall; a small gap
          // keeps the wall faces perfectly smooth.
          // Treads are 0.25 m boxes: the full riser height, so from above
          // each tread shows a real step face and a tread bottom lands
          // exactly on the next tread's top, leaving no open wedge under
          // any tread back and nothing to protrude below the soffit plate.
          // Each tread is a 0.25 m box with a matching fill box directly
          // beneath it, same width and depth: the fill continues each
          // tread end downward so the side of the flight is one
          // continuous stepped plane flush with the tread ends - the top
          // keeps a full unchipped rectangle (no recessed slot along its
          // ends), nothing pokes past the side plane (no tabs), and no
          // proud stringer wing sticks out either. The fill reaches 0.85
          // below the nosing, i.e. INTO the soffit plate (whose top edge
          // runs 0.55-0.80 below the nosing): it butts the plate slab and
          // is buried in it, so no see-through slit can open between the
          // stepped side and the plate along the whole run. Adjacent
          // boxes tile face-to-face without overlapping, so no z-fighting.
          // Both flights start 1.2 m behind the mouth plane: the doorway
          // opens onto a hall-level entry landing (below) instead of straight
          // onto the first tread, so the threshold reads as an open doorway
          // with a landing and a step up/down onto the flights rather than a
          // mass of steps and a dropped hole right at the entrance.
          for (let i = 0; i < 10; i++) {
            const top = y0 - (FLOOR_H / 2) * (i + 1) / 10;
            // 1.78 wide so the two lanes' tread ends overlap 2 cm at the
            // centreline: the old 1.74 left a see-through slot between the
            // flights that read as a dark blade from oblique and distant
            // vantages, and the overlap buries each inner end face inside
            // the other lane's mass (no coplanar faces, no tabs past the
            // tread sides)
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1.78, 0.25, 0.34);
            dummy.position.set(m - 0.88, top - 0.125, mz(-4.97 - i * 0.34));
            dummy.updateMatrix();
            steps.setMatrixAt(si++, dummy.matrix);
            dummy.position.set(m - 0.88, top - 0.675, mz(-4.97 - i * 0.34));
            dummy.scale.set(1.78, 0.85, 0.34);
            dummy.updateMatrix();
            steps.setMatrixAt(si++, dummy.matrix);
          }
          // up flight, right half: ten treads climbing away from the hall
          for (let i = 0; i < 10; i++) {
            const top = y0 + (FLOOR_H / 2) * (i + 1) / 10;
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1.78, 0.25, 0.34);
            dummy.position.set(m + 0.88, top - 0.125, mz(-4.97 - i * 0.34));
            dummy.updateMatrix();
            steps.setMatrixAt(si++, dummy.matrix);
            dummy.position.set(m + 0.88, top - 0.675, mz(-4.97 - i * 0.34));
            dummy.scale.set(1.78, 0.85, 0.34);
            dummy.updateMatrix();
            steps.setMatrixAt(si++, dummy.matrix);
          }
          // smooth sloping soffits under both flights, like the reference
          // sketch: one straight plate per flight instead of stepped masses.
          // Its underside is the flat soffit seen from below; its top sits
          // 0.55 under the nosing line so it clears the 0.5-deep stepped
          // tread ends. Both plates run from z=-4.78, buried in the entry
          // landing's far edge, to z=-8.22, where the tip hides inside the
          // mid landing.
          const dzRun = w === WING_A ? -3.4 : 3.4;
          for (const lane of [[m - 0.88, -FLOOR_H / 2], [m + 0.88, FLOOR_H / 2]]) {
            const down = lane[1] < 0;
            // Plate top dropped 0.55 below the nosing line: the stepped
            // tread ends reach 0.5 down, so the plate clears them by 5 cm
            // everywhere and its sides (recessed inside the tread ends)
            // never touch or poke past the stepped side face - no tabs,
            // no wings, no coplanar faces. Underside stays one flat plane.
            // Both lanes carry the plate top 0.575 under their own nosing
            // line (measured on the down lane: constant 0.575, parallel to
            // the nosing). The up lane's old -0.4695 put its plate top
            // ABOVE the nosing line, so the right flight's plate sat proud
            // of the left flight's and the two staircases read differently.
            dummy.position.set(lane[0], y0 + lane[1] / 2 + (down ? -1.006 : -0.7225), mz(-6.50));
            dummy.rotation.set(Math.atan2(-lane[1], dzRun), 0, 0);
            // 1.70 wide: recessed 2 cm inside the tread ends so no plate
            // edge can glint through the V-gap between the flights.
            dummy.scale.set(1.7, 0.465, 3.45);
            dummy.updateMatrix();
            soffits.setMatrixAt(fi++, dummy.matrix);
          }
          // mid-tier landing at the far end of the pocket, flush with the
          // down flight's last tread: the flights terminate onto it instead
          // of ending in mid-air, and it replaces the old hall-level strip
          // that used to sit behind the stair opening
          // Front edge at z=-8.14, exactly where the last treads of both
          // flights end, so each flight terminates flush onto it; deeper in
          // y so it also closes the shaft and hides the soffit tips.
          landings.add(m, y0 - FLOOR_H / 2 - 0.4, mz(-9.27), 3.64, 0.8, 2.26);
          // hall-level entry landing: fills the slab opening from the mouth
          // plane to the first tread at floor level, so the doorway opens
          // onto a landing strip and the flights begin 1.2 m inside the
          // pocket instead of flush at the threshold
          // Top flush with the carpet top (y0+0.022) and sides buried 6 cm
          // into the pocket walls: a top at the slab plane left a 2.2 cm
          // recessed plate with seam lines at the threshold, and 3.64-wide
          // sides left open slits beside the walls.
          landings.add(m, y0 - 0.239, mz(-4.20), 3.72, 0.522, 1.20);
        }
      }
    }
    // No black caps or liners: the shafts run at every storey up to the roof
    // slab and down to the pit slab, both far beyond the fog line, so a climb
    // never dead-ends and the vertical wrap has nothing black to hide in.
    steps.count = si;
    steps.instanceMatrix.needsUpdate = true;
    steps.userData.look = 'wall';
    soffits.count = fi;
    soffits.instanceMatrix.needsUpdate = true;
    soffits.userData.look = 'wall';
    scene.add(chunkify(soffits));
    walls.finish();
    walls.mesh.userData.look = 'wall';
    landings.finish();
    landings.mesh.userData.look = 'wall';
    scene.add(chunkify(steps));
    scene.add(landings.mesh);
  }
  // dark backing behind the shelf rows so the seams between bays read as a
  // solid wall instead of the void (the story describes only one row here)
  const shelfBacks = new BoxBatch(matShelfBack, 2 * LEVELS.length * (SHELF_RUNS.length + 2));
  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    for (const w of [WING_A, WING_B]) {
      const zb = w.shelf + (w === WING_A ? -0.31 : 0.31);
      const half = CORRIDOR_LEN / 2;
      // One backing segment per run, its ends buried in the chamber walls,
      // the cap piers or the pocket walls: the zones carry solid wall of
      // their own, so there is no hole-clamping math and no bare backing
      // strip can show at a boundary.
      for (const r of SHELF_RUNS) {
        // Chamber-doorway side: bury east (like the run start) so the dark
        // backing end never shows inside the doorway opening.
        const a = r.westZone === 'end' ? -half
          : (r.westZone === 'chamber' ? r.start : r.xs - BURY);
        const b = r.eastZone === 'end' ? half : r.re + BURY;
        shelfBacks.add((a + b) / 2, y0 + SHELF_H / 2, zb, b - a, SHELF_H, 0.08);
      }
    }
  }
  slabs.finish(); carpets.finish(); backs.finish(); ends.finish(); clefs.finish(); shelfBacks.finish();
  slabs.mesh.userData.look = 'slab';
  carpets.mesh.userData.look = 'floor';
  backs.mesh.userData.look = 'wall';
  ends.mesh.userData.look = 'wall';
  clefs.mesh.userData.look = 'wall';
  shelfBacks.mesh.userData.look = 'wall';
}

// --- walls of books --------------------------------------------------------
// Every volume identical: light brown calfskin with gilded edges.
{
  const capPerWing = N_BAYS * LEVELS.length + 64;
  const batchesA = [new BoxBatch(booksMatsA[0], capPerWing), new BoxBatch(booksMatsA[1], capPerWing)];
  const batchesB = [new BoxBatch(booksMatsB[0], capPerWing), new BoxBatch(booksMatsB[1], capPerWing)];
  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    let bi = 0;
    // Whole bays only, placed from each run's west edge: the runs already
    // stop short of the zones, so nothing here needs a blocked test
    for (const r of SHELF_RUNS) {
      for (let k = 0; k < r.n; k++) {
        const cx = r.start + (k + 0.5) * BAY_PITCH;
        const v = bi++ % 2;
        // whole volumes resting on the bottom board, stopped below the top
        // board so neither cuts into them
        batchesA[v].add(cx, y0 + SHELF_T + BOOK_H / 2, WING_A.shelf, BOOK_W, BOOK_H, 0.48, 0);
        batchesB[v].add(cx, y0 + SHELF_T + BOOK_H / 2, WING_B.shelf, BOOK_W, BOOK_H, 0.48, 0);
      }
    }
  }
  batchesA.forEach((b) => b.finish());
  batchesB.forEach((b) => b.finish());
  for (const b of batchesA.concat(batchesB)) b.mesh.userData.look = 'books';

  // Bookcase carpentry on EVERY floor, both wings: per run a bottom shelf
  // board on the floor and a top shelf board resting on the books, plus a
  // 2-inch divider (1 inch per bookcase face) at every bay boundary,
  // including both run ends, so each bookcase reads whole — bottom shelf,
  // top shelf and its own divider on each side. Book ends butt against the
  // divider sides, so no see-through slot into the dark backing remains.
  const uprights = new BoxBatch(matWoodDark,
    2 * LEVELS.length * SHELF_RUNS.reduce((s, r) => s + r.n + 3, 0));
  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    for (const r of SHELF_RUNS) {
      // boards stop a finger-width past the run-end dividers (BURY minus the
      // divider half-width, the same slight overhang both ends get where the
      // row starts flush against a zone) instead of running on past them to
      // the zone boundary: a stub of board half a bay long proud of the end
      // upright read as an over-long rail. The backing and the cap piers
      // still carry the reveal behind the dividers.
      const a = r.start - BURY, b = r.rowEnd + BURY;
      const yb = y0 + SHELF_T / 2, yt = y0 + SHELF_H - SHELF_T / 2;
      uprights.add((a + b) / 2, yb, WING_A.shelf, b - a, SHELF_T, 0.56);
      uprights.add((a + b) / 2, yb, WING_B.shelf, b - a, SHELF_T, 0.56);
      uprights.add((a + b) / 2, yt, WING_A.shelf, b - a, SHELF_T, 0.56);
      uprights.add((a + b) / 2, yt, WING_B.shelf, b - a, SHELF_T, 0.56);
      // dividers stand between the two boards, 1 cm shallower than them so
      // no face is coplanar with a board face
      const yd = y0 + SHELF_T + BOOK_H / 2;
      for (let k = 0; k <= r.n; k++) {
        const cx = r.start + k * BAY_PITCH;
        uprights.add(cx, yd, WING_A.shelf, 2 * DIV_W, BOOK_H, 0.54);
        uprights.add(cx, yd, WING_B.shelf, 2 * DIV_W, BOOK_H, 0.54);
      }
    }
  }
  uprights.finish();
  // boards and dividers are the bookcase carpentry, not volumes: tag them
  // so E on the brown shelf / side walls describes the bookcase itself
  uprights.mesh.userData.look = 'bookcase';
}

// --- the railing: soft brownish-red pipe, zoo-fence style -------------------
{
  const railGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  railGeo.rotateZ(Math.PI / 2);                    // lie along x
  // open-ended: the caps are buried in the rail and the slab, and dropping
  // them halves the post cost on 145 storeys
  const postGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  for (const w of [WING_A, WING_B]) {
    const rails = new THREE.InstancedMesh(railGeo, matRail, LEVELS.length * 2);
    const posts = new THREE.InstancedMesh(postGeo, matRail, LEVELS.length * (Math.floor(CORRIDOR_LEN / 2) + 1));
    let ri = 0, pi = 0;
    for (const L of LEVELS) {
      const y0 = L * FLOOR_H;
      // two rungs only (top + middle): the narrator dangles his legs over the
      // edge and rests his arms on the rail, so there must be open space below
      // the middle rung — hence no bottom rail
      for (const [h, r] of [[RAIL_H, 0.06], [0.7, 0.045]]) {
        dummy.position.set(0, y0 + h, w.rail);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(CORRIDOR_LEN, r, r);
        dummy.updateMatrix();
        rails.setMatrixAt(ri++, dummy.matrix);
      }
      // post spacing is uniform 2 m on every storey: the wrap shift must not
      // change anything the player sees, and facade floors are reachable by
      // no-clip, so they carry the same spacing as the detail band
      const sp = 2;
      const n = Math.floor(CORRIDOR_LEN / sp);
      for (let i = 0; i <= n; i++) {
        dummy.position.set(-CORRIDOR_LEN / 2 + i * sp, y0 + RAIL_H / 2, w.rail);
        // spin the hex section 30 deg so a flat facet, not a vertex, faces the
        // void: a vertex would touch the curb face plane and z-fight into a
        // hairline at every post base
        dummy.rotation.set(0, Math.PI / 6, 0);
        dummy.scale.set(0.05, RAIL_H, 0.05);
        dummy.updateMatrix();
        posts.setMatrixAt(pi++, dummy.matrix);
      }
    }
    rails.count = ri; posts.count = pi;
    rails.instanceMatrix.needsUpdate = true; posts.instanceMatrix.needsUpdate = true;
    rails.userData.look = 'railing'; posts.userData.look = 'railing';
  scene.add(chunkify(rails)); scene.add(chunkify(posts));
  }
}

// --- ceiling light fixtures (they go out at 10 p.m.) ------------------------
{
  const fixtures = new BoxBatch(matFixture, 2 * LEVELS.length * Math.ceil(CORRIDOR_LEN / 6) + 16);
  for (const w of [WING_A, WING_B]) {
    for (const L of LEVELS) {
      const y0 = L * FLOOR_H;
      // 6 m spacing divides the 276 m wraparound period, so the fixture line
      // keeps its phase across the seam (7 m would shift by 3 m at the jump)
      for (let x = -CORRIDOR_LEN / 2 + 3.5; x < CORRIDOR_LEN / 2; x += 6) {
        // hung just under the corridor ceiling (the slab underside)
        fixtures.add(x, y0 + FLOOR_H - 0.58, w.lightZ, 1.2, 0.06, 0.3);
      }
    }
  }
  fixtures.finish();
  fixtures.mesh.userData.look = 'light';
}

// --- the breaks: clocks, signs, kiosks, bed chambers ------------------------
// The story repeats the breaks on every floor, identical on each: a clock
// with digital readout, a rules sign with the story slot, a food kiosk by
// the railing, and an open chamber with seven beds, a fountain and a
// bathroom. Fixture geometry for all storeys is collected into per-material
// records and baked into instanced meshes / one plaster batch, so 17 floors
// of chambers stay cheap to draw.
// The exit signs' green spill as a pool of real point lights, re-homed each
// frame to the chamber doorways nearest the player: chambers exist on both
// sides of the chasm across 23 detailed storeys (414 of them) and one light
// each would melt the frame, so the pool carries the ones in view. Every
// sign still glows on its own — the emissive EXIT face is per-instance —
// this is only the light the glow throws on the walls and floor. With detail
// on every storey there are ~2600 spots; the pool still carries only 8.
const GLOW_SPOTS = [];
for (const L of DETAIL_BUILD_LEVELS) {
  for (const bx of BREAKS) {
    for (const side of [1, -1]) {
      const mir = (zz) => (side > 0 ? zz : CHASM_W - zz);
      GLOW_SPOTS.push(new THREE.Vector3(bx + 2.55, L * FLOOR_H + 2.8, mir(-4.5)));
    }
  }
}
const glowPool = [];
for (let i = 0; i < 8; i++) {
  const g = new THREE.PointLight(0x44ff88, 0, 8, 1.8);
  g.userData = { spot: -1, cur: 0 };
  scene.add(g);
  glowPool.push(g);
}
let glowLevel = 2.2;   // while the lights are out; a dim wash by day
{
  const zdA = Math.abs((WING_A.shelf - 0.24) - (-10.7));   // chamber depth, both sides
  const inst = new Map();
  function addIM(key, look, geo, mat, x, y, z, o = {}) {
    let e = inst.get(key);
    if (!e) inst.set(key, e = { look, geo, mat, list: [] });
    e.list.push([x, y, z, o.rx || 0, o.ry || 0, o.rz || 0,
      o.sx ?? 1, o.sy ?? 1, o.sz ?? 1]);
  }

  // panel + jamb per break per floor per side, plus two flush cap piers per
  // stairwell pocket per floor per side (planes from stairCapXs above) that
  // close the book-row ends beside each doorway
  const panels = new BoxBatch(matPlaster,
    LEVELS.length * (BREAKS.length * 4 + BREAKS.length * 2 + STAIR_XS.length * 6));
  const signGeo = new THREE.PlaneGeometry(2.2, 2.475);
  const rimGeo = new THREE.CylinderGeometry(1, 1, 0.09, 24);
  rimGeo.rotateX(Math.PI / 2);                       // axis along z
  const faceGeo = new THREE.CircleGeometry(0.98, 24);
  const readGeo = new THREE.PlaneGeometry(0.6, 0.22);
  // the kiosk sign is a solid slab, not a plane: a plane vanishes edge-on,
  // so from the side (or behind) the sign disappeared entirely
  const kioskSignGeo = new THREE.BoxGeometry(0.62, 0.24, 0.05);
  const exitFaceGeo = new THREE.PlaneGeometry(0.55, 0.2);
  const basinGeo = new THREE.CylinderGeometry(0.19, 0.15, 0.09, 14);
  const sinkGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.1, 14);
  const headGeo = new THREE.CylinderGeometry(0.09, 0.07, 0.05, 12);
  const tpGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.11, 12);
  const bottleGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12);
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8);
  // shower curtain: a pleated strip (6 folds across the width)
  const curtainGeo = new THREE.PlaneGeometry(1.2, 1.85, 24, 1);
  for (let i = 0; i < curtainGeo.attributes.position.count; i++) {
    const p = curtainGeo.attributes.position;
    p.setZ(i, Math.sin((p.getX(i) / 1.2) * Math.PI * 12) * 0.045);
  }
  curtainGeo.computeVertexNormals();
  const roomFloorGeo = new THREE.PlaneGeometry(7, zdA);
  const roomCeilGeo = new THREE.PlaneGeometry(7, zdA);
  // bathroom room behind the bedroom back wall: its own floor/ceiling patch
  const roomFloorGeoB = new THREE.PlaneGeometry(7, 2.2);
  const roomCeilGeoB = new THREE.PlaneGeometry(7, 2.2);

  for (const L of LEVELS) {
    const y0 = L * FLOOR_H;
    // closing pier: plaster filling the remainder between the last whole bay
    // of a run and the chamber wall it runs up to, so the wall reads
    // book-plaster-book with no dark void strip at the chamber jamb
    for (const w of [WING_A, WING_B]) {
      // Closing pier: front exactly on the panel plane (-3.60 wing A) and
      // butted against the panel's west edge in x, so run-end, pier and panel
      // read as one continuous plaster plane — no step, groove or seam line
      // (coplanar-butted like the panels against the book faces, never
      // overlapping). Starts at the head-divider centre so it never overlaps
      // the book spines, and stops at shelf height where the clerestory band
      // takes over the wall face above.
      const pzc = w.shelf + Math.sign(w.shelf) * 0.03;
      for (const r of SHELF_RUNS) {
        if (r.eastZone !== 'chamber') continue;
        const a = r.rowEnd;
        const b = r.re + (PANEL_HALF - BREAK_EDGE_W);
        panels.add((a + b) / 2, y0 + SHELF_H / 2, pzc, b - a, SHELF_H, 0.54);
      }
    }
    for (let s = 0; s < STAIR_XS.length; s++) {
      const m = STAIR_XS[s];
      const [capW, capE] = stairCapXs[s];
      // Each cap is a full-height FLUSH plaster pier running from the pocket
      // wall outer face out to the book row end (straddling it), so it hides
      // the row-end face, the bare backing strip and the unlit clef underside
      // over the opening in one reveal from every angle. The bay grid is not
      // aligned with the stairwell centres, so on some stairwells the row-end
      // plane falls inboard or outboard of the wall face: always span both.
      // Depth 0.54 with its front face ON the book plane (-3.60): proud
      // pilasters read as a column blocking the side of the bookcase, and the
      // proud fascia that used to close the shaft head framed the doorway
      // with a chunky protruding L of plaster.
      const wOut = m - STAIR_HW - 0.2, eOut = m + STAIR_HW + 0.2;
      for (const w of [WING_A, WING_B]) {
        // Span the hull of the row-end plane and the pocket wall outer face:
        // the bay grid is not aligned with the stairwell centres, so on some
        // stairwells the row end falls inboard of the wall and a hull that
        // only straddled the face left an open dark slot between cap and wall.
        // Front ON the reveal plane, flush with the pocket walls' front edge:
        // the pier hulls stop exactly at the wall outer face instead of
        // overlapping it, so coplanar faces never stack and z-fight. The hull
        // still spans the row-end plane and the wall face (the bay grid is
        // not aligned with the stairwell centres, so on some stairwells the
        // row end falls inboard of the wall and a hull that only straddled
        // the face left an open dark slot between cap and wall).
        // +sign(shelf) puts the centre 2 cm into the wall on both wings so
        // the front lands on -3.62 (wing B mirrored). A missing sign field
        // makes pzc NaN and the batch drops the instance silently.
        const pzc = w.shelf + Math.sign(w.shelf) * 0.05;
        const wx0 = Math.min(capW, wOut) - 0.07, wx1 = m - 2.0;
        panels.add((wx0 + wx1) / 2, y0 + FLOOR_H / 2, pzc, wx1 - wx0, FLOOR_H, 0.54);
        // Mirror image of the west hull: span the row-end plane and the
        // pocket wall outer face. The old third term (m + 1.79, the flight
        // side) pulled this hull inboard of the mouth and left the east jamb
        // 8 cm wider than the west one; with the side walls running to the
        // reveal plane the flight-side sliver is behind wall and divider
        // already, so the term is no longer needed.
        const ex0 = m + 2.0, ex1 = Math.max(capE, eOut) + 0.07;
        panels.add((ex0 + ex1) / 2, y0 + FLOOR_H / 2, pzc, ex1 - ex0, FLOOR_H, 0.54);
        // Lintel across the doorway head, recessed on the same plane as the
        // piers: the clerestory band breaks at each stairwell and the next
        // floor's descending flight crosses that opening, so an open head let
        // the hall see into the unlit pocket (the outer pocket-wall faces
        // beside the flights read as black rectangles at band height). The
        // old fascia stood 6 cm PROUD of the book face and read as a chunky
        // protruding L of plaster framing the doorway; this one keeps the
        // band plane and the upper flight simply dives into the wall above
        // the head, the way a stair enters a wall.
        // Exactly the mouth width: any wider and the lintel front would go
        // coplanar with the pocket walls' front edge over the overlap.
        const hg0 = m - 1.8, hg1 = m + 1.8;
        panels.add((hg0 + hg1) / 2, y0 + (STAIR_HEAD + FLOOR_H) / 2, pzc, hg1 - hg0,
          FLOOR_H - STAIR_HEAD, 0.54);
      }
    }
    for (const bx of BREAKS) {
      for (const side of [1, -1]) {
        const mir = (zz) => (side > 0 ? zz : CHASM_W - zz);
        const rym = (a) => (side > 0 ? a : Math.PI - a);
        const ryS = side > 0 ? 0 : Math.PI;

        // solid panel closing each break, flush with the shelf wall: the
        // fixtures mount on it and the chamber entrance is an opening at its
        // right end. The panel stops at the inner book bays (BREAK_EDGE_W/E)
        // on both sides and a matching jamb closes the strip between the
        // doorway and the first book bay, so the wall runs book-plaster-book
        // with no dark void strips
        const zPanel = side > 0 ? WING_A.shelf : WING_B.shelf;
        // 0.48 deep puts the front ON the clerestory band plane (-3.60) so
        // panel and band read as one continuous plaster surface. The band's
        // lower course is omitted over the panel span (see the clefs gaps),
        // so the two coplanar fronts butt instead of overlapping. The panel
        // butts the inner book faces instead of reaching into the bays: an
        // overlapping panel front sat coplanar with the spines and z-fought
        // into a pale shimmering band over half of each inner bookcase.
        panels.add(bx + (DOOR_IN0 - BREAK_EDGE_W) / 2, y0 + 1.65, zPanel,
          BREAK_EDGE_W + DOOR_IN0, 3.3, 0.48);
        panels.add(bx + (DOOR_IN1 + BREAK_EDGE_E) / 2, y0 + 1.65, zPanel,
          BREAK_EDGE_E - DOOR_IN1, 3.3, 0.48);

        // Plaster header over the entrance: without it the opening ran the
        // full panel height and the unlit chamber ceiling showed through its
        // top, so the doorway never read as plaster all around. The header
        // frames the opening at DOOR_HEAD (2.2 m raised one foot) and its
        // front stays coplanar-free with the panel faces (it butts them
        // above the opening, no overlap).
        panels.add(bx + (DOOR_IN0 + DOOR_IN1) / 2, y0 + (DOOR_HEAD + 3.3) / 2, zPanel,
          DOOR_IN1 - DOOR_IN0, 3.3 - DOOR_HEAD, 0.48);

        // clock: dark rim plus circular face toward the corridor, mirrored on
        // the opposite block. Side-gated: these four adds name a wing
        // literally, so running them on both passes of the side loop stacked
        // two identical rims and faces per wing — coplanar twins z-fighting
        // over the whole clock dial.
        if (side > 0) {
          addIM('rim', 'clock', rimGeo, matWoodDark, bx - 2.35, y0 + 2.3, WING_A.shelf + 0.28);
          addIM('face', 'clock', faceGeo, matClock, bx - 2.35, y0 + 2.3, WING_A.shelf + 0.33);
        } else {
          addIM('rim', 'clock', rimGeo, matWoodDark, bx - 2.35, y0 + 2.3, WING_B.shelf - 0.28, { ry: Math.PI });
          addIM('face', 'clock', faceGeo, matClock, bx - 2.35, y0 + 2.3, WING_B.shelf - 0.33, { ry: Math.PI });
        }

        // digital readout on a small dark plate under the clock face
        const zr = side > 0 ? WING_A.shelf + 0.27 : WING_B.shelf - 0.27;
        addIM('readbox', 'clock', unitBox, matWoodDark, bx - 2.35, y0 + 0.95, zr, { ry: ryS, sx: 0.66, sy: 0.26, sz: 0.06 });
        addIM('readface', 'clock', readGeo, matReadout, bx - 2.35, y0 + 0.95, zr + side * 0.035, { ry: ryS });

        // the rules sign next to the clock, identical on every break
        addIM('rules', 'rules', signGeo, matSign, bx + 0.35, y0 + 1.95,
          side > 0 ? WING_A.shelf + 0.25 : WING_B.shelf - 0.25, { ry: ryS });

        // the slot below each sign: dark opening in a small wooden frame
        addIM('slotframe', 'slot', unitBox, matWoodDark, bx + 0.35, y0 + 0.5, zr, { sx: 0.46, sy: 0.18, sz: 0.06 });
        addIM('slotink', 'slot', unitBox, matSlotInk, bx + 0.35, y0 + 0.5, zr + side * 0.012, { sx: 0.34, sy: 0.05, sz: 0.04 });

        // exit sign over each doorway, hung from the room ceiling on two rods;
        // only the face looking into the room carries the EXIT letters
        const ze = side > 0 ? WING_A.shelf - 0.35 : WING_B.shelf + 0.35;
        addIM('exit', 'exit', unitBox, matExitBlank, bx + 2.55, y0 + 3.05, ze, { sx: 0.55, sy: 0.2, sz: 0.07 });
        const zf = side > 0 ? ze - 0.04 : ze + 0.04;
        addIM('exitface', 'exit', exitFaceGeo, matExit, bx + 2.55, y0 + 3.05, zf, { ry: side > 0 ? Math.PI : 0 });
        for (const dx of [-0.2, 0.2])
          addIM('rod', 'exit', unitBox, matRail, bx + 2.55 + dx, y0 + 3.225, ze, { sx: 0.035, sy: 0.16, sz: 0.035 });

        // food kiosk near the railing, in front of the clock
        addIM('kiosk', 'kiosk', unitBox, matKiosk, bx - 2.35, y0 + 0.58, mir(-0.95), { sx: 0.8, sy: 1.16, sz: 0.5 });
        addIM('kiosk', 'kiosk', unitBox, matKiosk, bx - 2.35, y0 + 1.19, mir(-0.95), { sx: 0.9, sy: 0.06, sz: 0.6 });
        // Deeper than the gap between its front and the kiosk face: at 2 cm
        // the slot's back landed exactly on the kiosk front and stacked
        // coplanar patches. 6 cm buries the back in the body and stands the
        // plate 3 cm proud, so no two faces share a plane.
        addIM('kioskslot', 'kiosk', unitBox, matWoodDark, bx - 2.35, y0 + 0.82, mir(-1.21), { sx: 0.5, sy: 0.3, sz: 0.06 });
        addIM('kiosk', 'kiosk', unitBox, matKiosk, bx - 2.35, y0 + 1.31, mir(-1.1), { sx: 0.05, sy: 0.25, sz: 0.05 });
        // sign slab mounted on the post: its back face (the box's -z face,
        // plain like the edges) sits flush on the post's corridor-facing
        // face at mir(-1.125), so the sign touches the post instead of
        // floating in front of it; the letters live on the +z face only
        addIM('ksign', 'kiosk', kioskSignGeo,
          [matKioskSignBack, matKioskSignBack, matKioskSignBack, matKioskSignBack, matKioskSign, matKioskSignBack],
          bx - 2.35, y0 + 1.52, mir(-1.15), { ry: rym(Math.PI) });

        // --- the small chamber: seven neatly made beds, fountain, bathroom ---
        // On every storey: the wrap shift must land the player in a
        // content-identical neighbourhood (see DETAIL_ALL above).
        if (hasDetail(L)) {
          // Side walls stop 2 cm inside the panel band: flush with the panel
          // back plane the chamber wall front and the panel back face stacked
          // coplanar and z-fought into a vertical sliver at the corner, so the
          // wall front must bury into the panel solid, not land on its face.
          // The west inner face sits at -3.3 so the bookcase run-end caps
          // (which stop 7 cm proud) bury inside the wall solid instead of
          // standing as a z-fighting fin in the room corner. The east inner
          // face sits at +3.42, two cm behind the doorway's right jamb plane:
          // at the old 3.3 the room wall stood 10 cm inboard of the doorway,
          // so past the jamb it read as a bump-out ridge in the reveal; flush
          // at 3.4 it put this face coplanar with the panel segment's west
          // jamb face over their 4 cm overlap and z-fought a full-height
          // stipple band in the corner. Buried 2 cm inside the jamb solid,
          // neither face wins.
          const rx = bx, zFront = mir(WING_A.shelf - 0.20), zBack = mir(-10.7);
          const zd = Math.abs(zFront - zBack), zc = (zFront + zBack) / 2;
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx - 3.4, y0 + 1.65, zc, { sx: 0.2, sy: 3.3, sz: zd });
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx + 3.52, y0 + 1.65, zc, { sx: 0.2, sy: 3.3, sz: zd });
          addIM('rfloor', 'chamber', roomFloorGeo, matCarpetIn, rx, y0 + 0.02, zc, { rx: -Math.PI / 2 });
          addIM('rceil', 'chamber', roomCeilGeo, matRoomCeil, rx, y0 + 3.28, zc, { rx: Math.PI / 2 });

          // seven beds: metal frames like the railing, white mattresses
          for (const [px, pz, ry0] of BED_SPOTS(rx, mir)) {
            const ry = rym(ry0);
            addIM('bedframe', 'bed', unitBox, matRailRoom, px, y0 + 0.2, pz, { ry, sx: 0.95, sy: 0.4, sz: 2.0 });
            addIM('matt', 'bed', unitBox, matMattress, px, y0 + 0.48, pz, { ry, sx: 0.88, sy: 0.16, sz: 1.92 });
            const hx = px + Math.sin(ry) * -0.7, hz = pz + Math.cos(ry) * -0.7;
            addIM('pillow', 'bed', unitBox, matPillow, hx, y0 + 0.6, hz, { ry, sx: 0.55, sy: 0.1, sz: 0.32 });
            addIM('blanket', 'bed', unitBox, matBlanket, px + Math.sin(ry) * 0.35, y0 + 0.6, pz + Math.cos(ry) * 0.35, { ry, sx: 0.92, sy: 0.05, sz: 1.3 });
            // side drapes hang from the blanket top's edges, so they share
            // its foot-side offset — centring them on the bed left them
            // sticking out past the top into the exposed mattress
            const ox = Math.cos(ry) * 0.47, oz = -Math.sin(ry) * 0.47;
            const bx = px + Math.sin(ry) * 0.35, bz = pz + Math.cos(ry) * 0.35;
            // sz stops short of the frame's foot face: reaching it left the
            // drape's end face coplanar with the frame face (z-fight at the
            // corner seen from the foot of the bed)
            for (const s of [1, -1])
              addIM('blanket', 'bed', unitBox, matBlanket, bx + ox * s, y0 + 0.44, bz + oz * s, { ry, sx: 0.04, sy: 0.32, sz: 1.24 });
            // the blanket also hangs over the foot face: without it the slit
            // between mattress top and blanket underside read as clipping at
            // the foot of the bed. Its inner face (0.98) stays off the frame's
            // foot face (1.0) so nothing goes coplanar
            addIM('blanket', 'bed', unitBox, matBlanket,
                  px + Math.sin(ry), y0 + 0.44, pz + Math.cos(ry),
                  { ry, sx: 0.94, sy: 0.32, sz: 0.04 });
            // the smock lies out flat on the blanket, the way a garment would
            // be laid on a bed: a top piece with a half-circle neck notch cut
            // out of the head edge (the story's "hole cut out at the top"),
            // flared skirt and two sleeves; the story never says it was
            // folded, and a bundle read as white blocks. Offsets run along
            // the bed (du) and across it (dw)
            const smYaw = ry;
            const smu = Math.sin(ry), smc = Math.cos(ry);
            const smx = px + smu * 0.35, smz = pz + smc * 0.35;   // blanket centre
            const smAt = (du, dw) => [smx + smu * du + smc * dw,
                                      smz + smc * du - smu * dw];
            let sp = smAt(-0.04, 0);
            addIM('smockTop', 'bed', smockTopGeo, matSmock, sp[0], y0 + 0.64, sp[1], { ry: smYaw });
            sp = smAt(0.26, 0);
            addIM('smock', 'bed', unitBox, matSmock, sp[0], y0 + 0.64, sp[1], { ry: smYaw, sx: 0.44, sy: 0.03, sz: 0.3 });
            // sleeves splayed out past the skirt's width so the silhouette
            // reads as a garment laid flat, not a tier of panels
            for (const s of [1, -1]) {
              sp = smAt(-0.06, s * 0.27);
              addIM('smock', 'bed', unitBox, matSmock, sp[0], y0 + 0.638, sp[1], { ry: smYaw - s * 0.3, sx: 0.11, sy: 0.03, sz: 0.34 });
            }
            // a pair of slippers on the open floor lane beside each bed: the
            // foot strip is pinched between the frame and the chamber wall,
            // so the pair sits alongside (side chosen away from the nearest
            // wall, interior side for the corner beds), toes along the bed
            // axis; offsets run from the bed centre and the domes sink 1 cm
            // into the carpet so nothing floats or z-fights the floor plane
            // the far half of the chasm mirrors z (rym), so the safe side
            // flips with it: without the sign flip the corner beds' pairs
            // land in the back wall and the west column's in the west wall
            const slipSide = (ry0 === Math.PI / 2 ? -0.65 : 0.65) * (side > 0 ? 1 : -1);
            for (const s of [1, -1]) {
              // side by side like feet stood together: the pair splits across
              // the bed axis, both toes pointing down the lane
              const dW = slipSide + s * 0.07;
              const lx = px + smu * 0.8 + smc * dW;
              const lz = pz + smc * 0.8 - smu * dW;
              addIM('slipper', 'bed', slipperGeo, matSmock, lx, y0 + 0.045, lz, { ry, sx: 0.1, sy: 0.07, sz: 0.26 });
            }
          }

          // drinking fountain near the entrance
          addIM('fountainped', 'fountain', unitBox, matKiosk, rx + 1.3, y0 + 0.5, mir(WING_A.shelf - 0.74), { sx: 0.3, sy: 1.0, sz: 0.3 });
          addIM('fountainbasin', 'fountain', basinGeo, matKiosk, rx + 1.3, y0 + 1.04, mir(WING_A.shelf - 0.74));

          // --- the attached bathroom sits BEHIND the bedroom back wall (z
          // -10.8 to -12.9), reached through a doorway in that wall at the
          // middle-west.  From the hall the entrance opening's sight cone only
          // ever reaches the solid part of the back wall, so the bathroom stays
          // hidden until you are inside the bedroom.  Curtained shower, sink,
          // toilet, and a generous mirror on the wall opposite the sink.
          // All fixtures tagged 'chamber' so E-inspect works on them.
          // side walls continuing the chamber walls back to the new back wall,
          // the new back wall itself, and floor/ceiling patches for the room
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx - 3.4, y0 + 1.65, mir(-11.8), { sx: 0.2, sy: 3.3, sz: 2.2 });
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx + 3.52, y0 + 1.65, mir(-11.8), { sx: 0.2, sy: 3.3, sz: 2.2 });
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx, y0 + 1.65, mir(-13.0), { sx: 7.2, sy: 3.3, sz: 0.2 });
          addIM('rfloor', 'chamber', roomFloorGeoB, matCarpetIn, rx, y0 + 0.02, mir(-11.8), { rx: -Math.PI / 2 });
          addIM('rceil', 'chamber', roomCeilGeoB, matRoomCeil, rx, y0 + 3.28, mir(-11.8), { rx: Math.PI / 2 });
          // bedroom back wall, split around the bathroom doorway (middle-west):
          // solid west segment + solid east segment + header over the opening
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx - 2.4, y0 + 1.65, zBack, { sx: 2.4, sy: 3.3, sz: 0.2 });
          addIM('chwall', 'chamber', unitBox, matPlasterIn, rx + 1.8, y0 + 1.65, zBack, { sx: 3.6, sy: 3.3, sz: 0.2 });
          addIM('chsoffit', 'chamber', unitBox, matPlasterIn, rx - 0.6, y0 + 2.7, zBack, { sx: 1.2, sy: 1.2, sz: 0.2 });
          // shower in the far (east) corner: tray, arm and head
          addIM('bathtray', 'chamber', unitBox, matMattress, rx + 2.7, y0 + 0.06, mir(-12.2), { sx: 1.2, sy: 0.12, sz: 1.2 });
          addIM('batharm', 'chamber', unitBox, matRailRoom, rx + 3.28, y0 + 2.15, mir(-12.5), { sx: 0.35, sy: 0.05, sz: 0.05 });
          addIM('bathhead', 'chamber', headGeo, matRailRoom, rx + 3.15, y0 + 2.08, mir(-12.5));
          // pedestal sink under the paper-goods shelf on the RIGHT wall, the
          // mirror opposite it on the LEFT wall
          addIM('sinkped', 'chamber', unitBox, matKiosk, rx + 3.2, y0 + 0.42, mir(-11.3), { sx: 0.24, sy: 0.84, sz: 0.24 });
          addIM('sinkbasin', 'chamber', sinkGeo, matKiosk, rx + 3.2, y0 + 0.89, mir(-11.3));
          // full-length mirror: bottom edge 6 in (0.15 m) off the floor, top
          // edge where the old half-height glass ended. Shifted 6 in toward the
          // toilet side (the left of someone facing it) away from the back-wall
          // corner: hugging that corner made the narrow end slot read as the
          // wall showing through the glass, and the ink spacer that used to
          // plug it only read as a black line. The shift goes into mir()'s
          // parameter so wing B's mirrored room keeps the same relation to its
          // toilet and corner instead of burying the glass in the back wall.
          addIM('mirror', 'mirror', unitBox, matMirror, rx - 3.305, y0 + 1.25, mir(-12.335 + FOOT / 2), { sx: 0.05, sy: 2.2, sz: 1.07 });
          // the paper goods the story lists: toilet paper, tissue and soap in
          // a pump bottle (but no toothbrushes or razors)
          addIM('woodshelf', 'door', unitBox, matWoodDark, rx + 3.28, y0 + 1.15, mir(-11.3), { sx: 0.2, sy: 0.04, sz: 0.4 });
          addIM('soap', 'door', bottleGeo, matSoap, rx + 3.28, y0 + 1.26, mir(-11.42));
          addIM('stem', 'door', stemGeo, matKiosk, rx + 3.28, y0 + 1.38, mir(-11.42));
          addIM('spout', 'door', unitBox, matKiosk, rx + 3.24, y0 + 1.41, mir(-11.42), { sx: 0.08, sy: 0.015, sz: 0.015 });
          addIM('paper', 'door', unitBox, matPaper, rx + 3.28, y0 + 1.21, mir(-11.25), { sx: 0.12, sy: 0.07, sz: 0.2 });
          addIM('paper', 'door', unitBox, matPaper, rx + 3.28, y0 + 1.27, mir(-11.25), { sx: 0.05, sy: 0.06, sz: 0.09 });
          // toilet on the west wall opposite the sink (tank against the wall,
          // bowl facing into the room); the mirror hangs behind it on the same
          // wall, out of the sitting user's way
          addIM('toilet', 'chamber', unitBox, matMattress, rx - 3.21, y0 + 0.72, mir(-11.3), { ry: rym(Math.PI / 2), sx: 0.42, sy: 0.4, sz: 0.18 });
          addIM('toilet', 'chamber', unitBox, matMattress, rx - 3.21, y0 + 0.94, mir(-11.3), { ry: rym(Math.PI / 2), sx: 0.44, sy: 0.04, sz: 0.2 });
          addIM('toilet', 'chamber', unitBox, matMattress, rx - 2.87, y0 + 0.38, mir(-11.3), { ry: rym(Math.PI / 2), sx: 0.36, sy: 0.16, sz: 0.5 });
          addIM('toilet', 'chamber', unitBox, matMattress, rx - 2.87, y0 + 0.48, mir(-11.3), { ry: rym(Math.PI / 2), sx: 0.38, sy: 0.04, sz: 0.52 });
          addIM('toilet', 'chamber', unitBox, matMattress, rx - 2.87, y0 + 0.15, mir(-11.3), { ry: rym(Math.PI / 2), sx: 0.22, sy: 0.3, sz: 0.3 });
          // curtain drawn across the shower's two open sides
          addIM('curtrod', 'chamber', unitBox, matRailRoom, rx + 2.7, y0 + 2.02, mir(-11.65), { sx: 1.24, sy: 0.03, sz: 0.03 });
          addIM('curtrod', 'chamber', unitBox, matRailRoom, rx + 2.15, y0 + 2.02, mir(-12.2), { sx: 0.03, sy: 0.03, sz: 1.24 });
          addIM('curtain', 'chamber', curtainGeo, matCurtain, rx + 2.7, y0 + 1.08, mir(-11.65));
          addIM('curtain', 'chamber', curtainGeo, matCurtain, rx + 2.15, y0 + 1.08, mir(-12.2), { ry: rym(Math.PI / 2) });
          // toilet paper on a bracket on the bedroom-side wall (the solid part
          // of the back wall west of the doorway), beside the toilet so a
          // seated user can reach the roll
          addIM('doorkiosk', 'chamber', unitBox, matKiosk, rx - 2.7, y0 + 0.8, mir(-10.83), { sx: 0.1, sy: 0.04, sz: 0.06 });
          addIM('tpr', 'chamber', tpGeo, matPaper, rx - 2.7, y0 + 0.75, mir(-10.92), { rz: Math.PI / 2 });
          addIM('paper', 'chamber', unitBox, matPaper, rx - 2.7, y0 + 0.66, mir(-10.98), { sx: 0.1, sy: 0.12, sz: 0.01 });

        }
      }
    }
  }

  panels.finish();
  panels.mesh.userData.look = 'wall';
  scene.add(panels.mesh);


  for (const e of inst.values()) {
    const im = new THREE.InstancedMesh(e.geo, e.mat, e.list.length);
    im.userData.look = e.look;
    e.list.forEach((p, i) => {
      dummy.position.set(p[0], p[1], p[2]);
      dummy.rotation.set(p[3], p[4], p[5]);
      dummy.scale.set(p[6], p[7], p[8]);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    scene.add(chunkify(im));
  }
}

/* ------------------------------------------------------------------- lights */

// ground colour lifts downward-facing soffits (stair pockets, shelf
// undersides) out of crushed black: the stairwell soffit strips read as
// shadow, not void
const hemi = new THREE.HemisphereLight(0xbfc7c9, 0x5a4d3e, 0.9);
scene.add(hemi);
const dir = new THREE.DirectionalLight(0xfff0dd, 0.45);
dir.position.set(0.4, 1, -0.25);
scene.add(dir);

// The warm corridor light comes from the ceiling fixtures themselves. A pool
// of real point lights is snapped each frame onto the seven fixture positions
// nearest the player (the 6 m lattice divides the wrap period, so the snap is
// phase-locked across the seam). The pools stand still in the world and the
// viewer simply walks through them — no light welded to the camera.
const FIX_X0      = -CORRIDOR_LEN / 2 + 3.5;
const FIX_SPACING = 6;
// Five slots, not seven (perf pass, step 2): the outer pair sat at dx 15-21 m
// where the pool fade already took them to <= 10 % intensity at >= 15 m, and
// the baked decals carry the distance either way. Dropping them removes four
// more lights from every fragment's light loop with no visible change.
const FIX_POOL    = 5;
let fixtureLightLevel = 45; // intensity while lights are on (0 when out)
// One pool per wing so both halls stay lit at once and every light stays
// welded to its fixture: pinned on the 6 m lattice in x and on the corridor
// centreline in z, only the intensity follows the player (x and storey fades).
// Nothing the viewer does can drag a pool sideways or fore/aft.
const fixtureLights = [];
for (const w of [WING_A, WING_B]) {
  for (let i = 0; i < FIX_POOL; i++) {
    const l = new THREE.PointLight(0xfff3da, 0, 16, 1.9);
    scene.add(l);
    fixtureLights.push({ light: l, wing: w, slot: i - (FIX_POOL >> 1) });
  }
}
// Stairwell pockets have no fixture of their own: hall light only spills in
// past the mouth, leaving the pocket interior and the strip between flight
// and row end near-black. A small pool of shadowless point lights snapped to
// the stairwell nearest the player keeps every pocket interior readable.
// Each wing's three lights sit at the mid-height of three stacked pockets
// (below, at and above the player's storey) at constant intensity: the set
// slides one storey at a time and two of the three pockets keep a light
// before and after the slide, so walking into, through or out of a stairwell
// never fades, dims or teleports a light. The earlier scheme faded the lights
// on a vertical window around the player's storey, which dimmed the flight
// mid-climb and flared again on reaching the hall — the "lights pop" the
// stairwell was complained about.
const STAIR_LIGHT_SLOTS = 3;   // pocket heights below / at / above per wing
const stairLights = [];
for (const w of [WING_A, WING_B]) {
  for (let i = 0; i < STAIR_LIGHT_SLOTS; i++) {
    const l = new THREE.PointLight(0xfff3da, 0, 9, 1.8);
    scene.add(l);
    stairLights.push({ light: l, wing: w, slot: i - (STAIR_LIGHT_SLOTS >> 1) });
  }
}
function updateStairLights(pos) {
  const feetY = pos.y - 1.65;
  // Floor anchor, not round(): the pocket column re-indexes on whole-storey
  // boundaries, where the player is standing on a slab, and the pockets on
  // either side of that boundary keep their light either way.
  const lvlF = Math.max(LEVEL_MIN, Math.min(LEVEL_MAX, Math.floor(feetY / FLOOR_H)));
  const base = STAIR_XS[0] + BED_PERIOD * Math.round((pos.x - STAIR_XS[0]) / BED_PERIOD);
  for (const f of stairLights) {
    const dx = Math.abs(base - pos.x);
    const wx = dx <= 10 ? 1 : Math.max(0, 1 - (dx - 10) / 20);
    // Parked deep inside the pocket at pocket mid-height, behind the mouth
    // plane: +sign(shelf) pushes into the pocket on both wings (wing A's
    // runs toward -z, wing B's toward +z). Mid-height reads both halves of
    // the storey-high pocket with decay 1.8 without sitting inside the next
    // floor's descending tread stack the way a higher light did.
    f.light.position.set(base, (lvlF + f.slot) * FLOOR_H + 2.6,
      f.wing.shelf + Math.sign(f.wing.shelf) * 3.2);
    f.light.intensity = fixtureLightLevel * 0.4 * wx;
    // A zero-intensity light still costs the shader's light loop: drop it out
    // of the loop once the fade has taken it to nothing (wx reaches 0 at 30 m
    // from a station) and back in while it is still nothing, so the intensity
    // never steps when a light joins or leaves the loop.
    f.light.visible = wx > 0;
  }
}

function updateFixtureLights(pos) {
  const feetY = pos.y - 1.65;
  const lvl = Math.max(LEVEL_MIN, Math.min(LEVEL_MAX, Math.round(feetY / FLOOR_H)));
  const baseX = FIX_X0 + FIX_SPACING * Math.round((pos.x - FIX_X0) / FIX_SPACING);
  // Fade between storeys so flying past a mid-height midpoint never snaps the
  // whole pool to the next floor (|dy| is equal on both sides of the swap).
  const wy = Math.max(0, 1 - Math.abs(feetY - lvl * FLOOR_H) / 3.5);
  // Short pool reach: the baked decals carry the distance, the real lights
  // only need a tight band around the player.
  const wxFull = 6;
  for (const f of fixtureLights) {
    const fx = baseX + f.slot * FIX_SPACING;
    // Fade the far end of the pool so lattice snapping happens in the fog,
    // at zero intensity, instead of popping a pool on or off mid-view.
    const dx = Math.abs(fx - pos.x);
    const wx = dx <= wxFull ? 1 : Math.max(0, 1 - (dx - wxFull) / 10);
    f.light.position.set(fx, lvl * FLOOR_H + FLOOR_H - 0.58, f.wing.lightZ);
    f.light.intensity = fixtureLightLevel * wx * wy;
  }
}

// Baked glow decals (T-demo option 1/3): additive gradient quads hugging the
// ceiling and the floor under every fixture. They repeat with the 6 m lattice,
// so a fixture a hundred metres away is lit exactly like one beside the player
// — the "painted light" answer to a finite real-light pool. Purely cosmetic:
// it brightens the surfaces it touches, it does not light the shelves.
function texGlow() {
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,248,226,0.85)');
  grad.addColorStop(0.35, 'rgba(255,243,212,0.35)');
  grad.addColorStop(0.7, 'rgba(255,240,205,0.12)');
  grad.addColorStop(1, 'rgba(255,236,198,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const matDecal = new THREE.MeshBasicMaterial({
  map: texGlow(), color: 0xfff3da, transparent: true, opacity: 1,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
matDecal.color.multiplyScalar(1.25);   // brighter additive pools
// The floor pool reads hotter than the ceiling one: the light floor material
// catches the same additive quad at full strength, so the floor gets its own
// softer, dimmer glow — a diffuse wash instead of a circular spotlight.
function texGlowSoft() {
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,248,226,0.40)');
  grad.addColorStop(0.55, 'rgba(255,243,212,0.26)');
  grad.addColorStop(0.8, 'rgba(255,240,205,0.14)');
  grad.addColorStop(0.93, 'rgba(255,238,202,0.05)');
  grad.addColorStop(1, 'rgba(255,236,198,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const matDecalFloor = new THREE.MeshBasicMaterial({
  map: texGlowSoft(), color: 0xfff3da, transparent: true, opacity: 1,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
// One merged mesh of flat quads — not thin boxes: a box's rim faces would
// sample the bright centre band of the glow texture and show up as hairline
// lines across the corridor. Quads stay clear of shelf front and railing, and
// stop short of the slab edge (lightZ + sz must stay behind the rail line) so
// no additive glow floats over the chasm.
const decalMesh = (() => {
  function buildQuads(s, ys, sz = s) {
    const pos = [], uv = [], idx = [];
    for (const w of [WING_A, WING_B]) {
      for (const L of LEVELS) {
        const y0 = L * FLOOR_H;
        for (let x = -CORRIDOR_LEN / 2 + 3.5; x < CORRIDOR_LEN / 2; x += 6) {
          for (const y of ys(y0)) {
            const v = pos.length / 3;
            pos.push(x - s, y, w.lightZ - sz, x + s, y, w.lightZ - sz,
                     x + s, y, w.lightZ + sz, x - s, y, w.lightZ + sz);
            uv.push(0, 0, 1, 0, 1, 1, 0, 1);
            idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  const ceilMesh = new THREE.Mesh(
    buildQuads(1.6, (y0) => [y0 + 4.34], 1.4), matDecal);
  // floor quads a touch wider so the wash spreads before it fades
  const floorMesh = new THREE.Mesh(
    buildQuads(1.9, (y0) => [y0 + 0.06], 1.5), matDecalFloor);
  ceilMesh.renderOrder = 2;
  floorMesh.renderOrder = 2;
  const grp = new THREE.Group();
  grp.add(ceilMesh, floorMesh);
  return grp;
})();
scene.add(decalMesh);

/* --------------------------------------------------------------------- dust */

// Motes hang in the world: fly or walk past them, they stay where they were.
// The field repeats with both wrap periods (276 m in x, 115 m in y) so the
// seam shifts leave the motes around the player an identical set, and it
// spans the whole building (corridors + chasm) in every direction. Density
// is ~700 motes in a 60×16 m eye box — half the old 966k field (perf pass,
// step 1): the vertex stage processed every mote every frame, so the count
// came down and mote size/opacity went up to keep perceived density close to
// the old look. The fall is a uniform object offset (invisible, the field is
// y-periodic) and near-eye motes are culled in the vertex shader, so
// per-frame JS cost stays zero.
const DUST_X_PERIOD = WRAP_PERIOD;
const DUST_PER_COLUMN = 23000;        // motes per 276 × 115 m column
const DUST_N = DUST_PER_COLUMN * 21;  // 7 x-columns × 3 y-periods

// Dust lives in the open hall only: the enclosed rooms (bed/bath chambers and
// stairwell pockets) are rejection-sampled empty so no mote ever hangs inside
// one. Chambers are 3.28 m tall per storey; the stair pockets run the full
// storey height because the flights climb through them.
const STAIR_POCKET_Z0 = -10.6, STAIR_POCKET_Z1 = -3.9;
function inEnclosedRoom(x, y, z) {
  for (const r of CHAMBER_RECTS) {
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
  }
  for (const m of STAIR_XS) {
    if (x >= m - ZONE_ST && x <= m + ZONE_ST &&
        z >= STAIR_POCKET_Z0 && z <= STAIR_POCKET_Z1) return true;
    // the mirrored wing's pocket: without this band motes hang inside the
    // opposite stairwell's enclosed volume
    if (x >= m - ZONE_ST && x <= m + ZONE_ST &&
        z >= CHASM_W - STAIR_POCKET_Z1 && z <= CHASM_W - STAIR_POCKET_Z0) return true;
  }
  return false;
}
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_N * 3);
for (let ix = -3; ix <= 3; ix++) {
  for (let k = -1; k <= 1; k++) {
    for (let i = 0; i < DUST_PER_COLUMN; i++) {
      const o = (((ix + 3) * 3 + (k + 1)) * DUST_PER_COLUMN + i) * 3;
      let x, y, z, tries = 0;
      do {
        x = rr(-DUST_X_PERIOD / 2, DUST_X_PERIOD / 2) + ix * DUST_X_PERIOD;
        y = rr(-WRAP_Y_PERIOD / 2, WRAP_Y_PERIOD / 2) + k * WRAP_Y_PERIOD;
        z = rr(-14, 31);
      } while (tries++ < 12 && inEnclosedRoom(x, y, z));
      if (inEnclosedRoom(x, y, z)) z = rr(6, 31);   // stray rejection → chasm air
      dustPos[o] = x; dustPos[o + 1] = y; dustPos[o + 2] = z;
    }
  }
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
// soft round mote, not a bare square point
function moteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const dustMat = new THREE.PointsMaterial({
  color: 0x8f8471, size: 0.055, map: moteTexture(), transparent: true, opacity: 0.55,
  sizeAttenuation: true, depthWrite: false,
});
// A world-anchored field lets the player drift into a mote, and a point sprite
// right at the camera renders as a huge square, so near motes fade out. The
// fade has to be smooth: with a hard cutoff a mote popped out of existence the
// instant the player walked within 1.6 m of it, which read as the whole dust
// field refreshing away whenever they moved. A smoothstep over 0.9-1.8 m
// shrinks each mote to nothing gently instead.
dustMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace(
    'gl_PointSize *= ( scale / - mvPosition.z );',
    'gl_PointSize *= ( scale / - mvPosition.z );\n    gl_PointSize *= smoothstep( 0.9, 1.8, length( mvPosition.xyz ) );'
  );
};
const dust = new THREE.Points(dustGeo, dustMat);
dust.frustumCulled = false;
dust.raycast = () => {};              // never intercept the E inspect ray
scene.add(dust);

/* ------------------------------------------------------------ day / night */

const fogDay = new THREE.Color(0x171310);
const fogNight = new THREE.Color(0x080a08);
scene.fog = new THREE.FogExp2(fogDay.getHex(), 0.006);
scene.background = fogDay.clone();

let lightsOn = true;
const lightstateEl = document.getElementById('lightstate');

function setLights(on) {
  lightsOn = on;
  const fog = scene.fog;
  if (on) {
    // lifted ambient: the decals are cosmetic light, so the fill light keeps
    // the whole hall reading bright
    hemi.intensity = 1.3; hemi.color.set(0xbfc7c9); hemi.groundColor.set(0x40382c);
    dir.intensity = 0.62;
    matFixture.emissiveIntensity = 1.5;
    matExit.emissiveIntensity = 0.9;
    matKioskSign.map = matKioskSign.emissiveMap = texKioskLetters;
    matKioskSign.emissiveIntensity = 0.35;
    fog.color.copy(fogDay); fog.density = 0.006;
    scene.background.copy(fogDay);
    lightstateEl.textContent = 'LIGHTS ON: 6:00 A.M.';
  } else {
    hemi.intensity = 0.05; hemi.color.set(0x2a3a2e); hemi.groundColor.set(0x0a0c08);
    dir.intensity = 0.02;
    matFixture.emissiveIntensity = 0.03;
    matExit.emissiveIntensity = 2.6;
    // kiosk unstaffed after lights-out: blank plate, no glowing letters
    matKioskSign.map = matKioskSign.emissiveMap = texKioskBlank;
    matKioskSign.emissiveIntensity = 0;
    fog.color.copy(fogNight); fog.density = 0.0085;
    scene.background.copy(fogNight);
    lightstateEl.textContent = 'LIGHTS OUT: 10:00 P.M.';
  }
  matRoomCeil.emissiveIntensity = on ? 0.5 : 0.04;
  matClock.map = matClock.emissiveMap = on ? texClockDay : texClockNight;
  matClock.emissiveIntensity = on ? 0 : 0.35;        // hands follow the hour
  matClock.needsUpdate = true;
  glowLevel = on ? 0.9 : 2.2;
  applyFixtureMode();
}

// Single lighting setup (what used to be demo mode 2): short-reach pinned
// real-light pools for the near field, baked glow decals carrying the
// distance, lifted ambient fill handled by setLights.
function applyFixtureMode() {
  fixtureLightLevel = lightsOn ? 45 : 0;
  decalMesh.visible = lightsOn;
}
applyFixtureMode();
setLights(true);

/* --------------------------------------------------------- collision boxes */
// Solid boxes used while no-clip is off: the shelf walls of both wings (with
// the chamber doorways open on every floor, since the breaks repeat on each
// storey), the back walls, the railings, the chamber walls and the kiosk
// bodies. Built from the same constants as the geometry so the two can never
// drift apart.
const PLAYER_R = 0.35;
const COLLIDERS = [];
function addBox(minX, minY, minZ, maxX, maxY, maxZ) {
  COLLIDERS.push({ minX, minY, minZ, maxX, maxY, maxZ });
}
// stairwell pocket walls (sides and back) recorded during stairwell build
for (const b of POCKET_WALL_BOXES) addBox(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
{
  const Y0 = -40, Y1 = 40;
  // shelf walls, per floor. On the player's floor the breaks stay open as
  // chamber doorways (door height = shelf height) with a solid lintel band
  // above; on every other floor the break column is plugged so the solid
  // book walls cannot be flown through. Bands under the player's floor stop
  // below the standing body span so they never leak into the doorways.
  for (const w of [WING_A, WING_B]) {
    const zA = w.shelf - 0.24, zB = w.shelf + 0.24;
    // every storey: the stair shafts (and their doorways) now run at every
    // level; chamber doorways stay inside the detailed band, which is where
    // the chambers themselves exist
    for (const L of LEVELS) {
      const y0 = L * FLOOR_H;
      // openings through the shelf band: chamber doorways on every floor
      // of the band (the breaks repeat on each storey), stairwell doorways
      // at every station on every floor
      const opens = [];
      if (hasDetail(L))
        for (const b of BREAKS) opens.push([b + DOOR_IN0, b + DOOR_IN1]);
      for (const m of STAIR_XS) opens.push([m - STAIR_HW, m + STAIR_HW]);
      opens.sort((p, q) => p[0] - q[0]);
      const hi = L === -1 ? -1.7 : y0 + SHELF_H;
      let x0 = -600;
      for (const [a, b] of opens) {
        if (a > x0) addBox(x0, y0 - 0.5, zA, a, hi, zB);
        x0 = b;
      }
      if (600 > x0) addBox(x0, y0 - 0.5, zA, 600, hi, zB);
      // lintel band above the shelf, solid on every floor but the capped one;
      // the stair shafts pass through it, so it skips the stairwell columns
      // or half-level walkers on the flights would hit a wall at the mouth
      if (L !== -1) {
        // the band skips the stair shafts and the chamber doorway columns,
        // or half-level walkers on the flights and visitors at the doorway
        // would hit a wall at the mouth
        const skips = [];
        for (const m of STAIR_XS) skips.push([m - STAIR_HW, m + STAIR_HW]);
        if (hasDetail(L))
          for (const b of BREAKS) skips.push([b + DOOR_IN0, b + DOOR_IN1]);
        skips.sort((p, q) => p[0] - q[0]);
        let lx0 = -600;
        for (const [a, b] of skips) {
          if (a > lx0) addBox(lx0, y0 + SHELF_H, zA, a, y0 + FLOOR_H + 0.5, zB);
          lx0 = b;
        }
        if (600 > lx0) addBox(lx0, y0 + SHELF_H, zA, 600, y0 + FLOOR_H + 0.5, zB);
      }
    }
  }
  // back walls
  addBox(-600, Y0, WING_A.back - 0.3, 600, Y1, WING_A.back + 0.3);
  addBox(-600, Y0, WING_B.back - 0.3, 600, Y1, WING_B.back + 0.3);
  // railings: solid to the ceiling while no-clip is off, so the chasm side
  // can only be reached by flying with no-clip on
  // railing stops walkers at hip height; above it you may fly freely
  // per storey, at the rail's own height: walkers are stopped, but a body
  // risen above the rail top can cross over it
  // rails exist visually at every storey (the facade floors are walkable by
  // no-clip and now by climbing too), so the stopper matches everywhere
  for (const i of LEVELS) {
    const y0 = i * FLOOR_H;
    addBox(-600, y0, WING_A.rail - 0.16, 600, y0 + 1.4, WING_A.rail + 0.16);
    addBox(-600, y0, WING_B.rail - 0.16, 600, y0 + 1.4, WING_B.rail + 0.16);
  }
  // chambers and kiosks on every floor, and their mirrors across the chasm:
  // back wall, sides, and the solid kiosk bodies
  for (const L of DETAIL_BUILD_LEVELS) {
    const y0 = L * FLOOR_H;
    for (const b of BREAKS) {
      // bedroom back wall, split around the bathroom doorway (middle-west):
      // solid west + solid east segments; the opening gets no collider
      addBox(b - 3.6, y0, -10.8, b - 1.2, y0 + 3.3, -10.6);
      addBox(b, y0, -10.8, b + 3.6, y0 + 3.3, -10.6);
      // chamber sides run on through the bathroom room to its back wall
      addBox(b - 3.6, y0, -12.9, b - 3.4, y0 + 3.3, -4.08);
      addBox(b + 3.4, y0, -12.9, b + 3.6, y0 + 3.3, -4.08);
      addBox(b - 3.6, y0, -13.1, b + 3.6, y0 + 3.3, -12.9);
      addBox(b - 2.75, y0, -1.25, b - 1.95, y0 + 1.25, -0.65);
      addBox(b - 3.6, y0, CHASM_W + 10.6, b - 1.2, y0 + 3.3, CHASM_W + 10.8);
      addBox(b, y0, CHASM_W + 10.6, b + 3.6, y0 + 3.3, CHASM_W + 10.8);
      addBox(b - 3.6, y0, CHASM_W + 4.08, b - 3.4, y0 + 3.3, CHASM_W + 12.9);
      addBox(b + 3.4, y0, CHASM_W + 4.08, b + 3.6, y0 + 3.3, CHASM_W + 12.9);
      addBox(b - 3.6, y0, CHASM_W + 12.9, b + 3.6, y0 + 3.3, CHASM_W + 13.1);
      addBox(b - 2.75, y0, CHASM_W + 0.65, b - 1.95, y0 + 1.25, CHASM_W + 1.25);
      // (no colliders for the bathroom fixtures: an inflated box around the
      // paper-goods shelf once strangled a doorway to ~18 cm, and every
      // fixture — sink, toilet, shower tray, mirror — is walk-through,
      // so leaving them all open stays consistent.)
      // the beds themselves, solid enough that walkers don't stroll through
      for (const mir2 of [(z) => z, (z) => CHASM_W - z]) {
        for (const [px, pz, ry0] of BED_SPOTS(b, mir2)) {
          const hx = ry0 ? 1.05 : 0.55, hz = ry0 ? 0.55 : 1.05;
          addBox(px - hx, y0, pz - hz, px + hx, y0 + 1.2, pz + hz);
        }
      }
    }
  }
  // (stairwell pocket walls are built by the stairwell block above; a second
  // copy here duplicated them coplanar with the books and left a see-through
  // slot at the level seam, so it was removed)
}
// --- walkable stair surfaces ------------------------------------------------
// The stairs are solid to walkers: the stair mass blocks horizontal movement
// when no-clip is off, and walking into a flight lifts or lowers you onto it
// so you climb and descend without touching Space or C. Each pocket
// contributes four surfaces per storey: the hall-level entry landing at the
// doorway, the down-flight ramp, the up-flight ramp and the mid-tier landing
// at the far end. Ramps are the smooth equivalent of the treads (top line
// through the tread centres); the mid landing top is flush with the flights'
// last treads and the entry landing top is flush with the hall floor.
const STAIR_SURFACES = [];
{
  const RUN0 = -4.8, RUN1 = -8.14, LAND1 = -10.4, ENTRY1 = -3.6;
  for (const w of [WING_A, WING_B]) {
    const mz = stairZ(w);
    const z0 = Math.min(mz(RUN0), mz(RUN1)), z1 = Math.max(mz(RUN0), mz(RUN1));
    const lz0 = Math.min(mz(RUN1), mz(LAND1)), lz1 = Math.max(mz(RUN1), mz(LAND1));
    const e0 = Math.min(mz(ENTRY1), mz(RUN0)), e1 = Math.max(mz(ENTRY1), mz(RUN0));
    const hz = mz(RUN0), ez = mz(RUN1);
    // walking surfaces at every storey too, so a climb continues past the
    // old detailed band instead of dropping the walker
    for (const L of LEVELS) {
      const y0 = L * FLOOR_H;
      for (const m of STAIR_XS) {
        STAIR_SURFACES.push({ x0: m - 1.8, x1: m + 1.8, z0: e0, z1: e1, ramp: 0, y0 });
        STAIR_SURFACES.push({ x0: m - 1.8, x1: m, z0, z1, ramp: -1, y0, hz, ez });
        STAIR_SURFACES.push({ x0: m, x1: m + 1.8, z0, z1, ramp: 1, y0, hz, ez });
        STAIR_SURFACES.push({ x0: m - 1.8, x1: m + 1.8, z0: lz0, z1: lz1, ramp: 0, y0: y0 - FLOOR_H / 2 });
      }
    }
  }
}
// A riser is 0.25 m; anything the foot cannot step over (the other lane, the
// storey above) reads as a wall and stops the walk.
const STAIR_STEP_MARGIN = 0.5;
// the soffit-mass offsets below were tuned against the old 5.0 m storey;
// scale them with the storey height so the collision approximations keep
// the same relationship to the flights after the 12 ft ceiling change
const STAIR_MASS_K = FLOOR_H / 5.0;
function stairQuery(x, z, feet) {
  let block = false, ground = null, inside = false;
  for (const s of STAIR_SURFACES) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    inside = true;
    const t = s.ramp ? Math.min(1, Math.max(0, (z - s.hz) / (s.ez - s.hz))) : 0;
    const top = s.ramp ? s.y0 + s.ramp * (FLOOR_H / 2) * t : s.y0;
    // mass underside: sloped soffit for the flights, slab bottom for the landing
    const bot = s.ramp ? s.y0 - 0.45 * STAIR_MASS_K + (s.ramp === -1 ? -1.85 : 2.35) * STAIR_MASS_K * t : top - 0.4;
    // a mass at body height is a wall; one overhead is just a ceiling
    if (top > feet + STAIR_STEP_MARGIN && bot < feet + 1.75) block = true;
    else if (top <= feet + STAIR_STEP_MARGIN && (ground == null || top > ground)) ground = top;
  }
  // inside a flight footprint with nothing to stand on is open shaft void.
  // (A surface far below the feet must NOT block: that fires mid-jump the
  // moment the feet leave the landing, and clipped every stair jump.)
  if (inside && ground == null) block = true;
  return { block, ground, inside };
}

// The player is a point plus a radius horizontally and a standing-body span
// vertically, so low railings block a walker but not a flyer.
function blocked(x, y, z) {
  const bodyMinY = y - 1.6, bodyMaxY = y + 0.1;
  for (const c of COLLIDERS) {
    if (bodyMinY < c.maxY && bodyMaxY > c.minY &&
        x > c.minX - PLAYER_R && x < c.maxX + PLAYER_R &&
        z > c.minZ - PLAYER_R && z < c.maxZ + PLAYER_R) return true;
  }
  return false;
}

/* ------------------------------------------------------------- E inspect ---
   Pressing F describes whatever the mouse points at, in Peck's own words.
   Objects carry a userData.look tag set where they are built; anything
   untagged falls back to a position guess, and a ray that leaves the
   building entirely is read as the chasm. */
const inspectEl = document.getElementById('inspect');
const inspectTitle = document.getElementById('inspect-title');
const inspectQuote = document.getElementById('inspect-quote');
const inspectRay = new THREE.Raycaster();
inspectRay.far = 600;
let inspectTimer = 0;

// Each stretch of shelving carries its own passage: which one you read
// depends on where (and which bay) you aim, so neighbouring books differ.
// The books in this library are not the novel: per the story their pages are
// “a sea of gibberish”, with the occasional island of coherent sentence that
// a prisoner has found (the Most Significant Texts). E-inspect shows the
// volume's own text: deterministic gibberish per shelf position, and now and
// then one of the coherent sentences the characters actually found.
const BOOK_MST = [
  ['MOST SIGNIFICANT TEXT', 'The bat housed again four leaves of it.'],
  ['THE MST OF \u201925', 'lightbulb ocean left,'],
];
function bookGibberish(seed) {
  let s = (seed >>> 0) || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789;,.'&*$#@/()%[]?!-";
  const lines = [];
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const toks = [];
    const tn = 3 + Math.floor(rnd() * 4);
    for (let t = 0; t < tn; t++) {
      const len = 2 + Math.floor(rnd() * 9);
      let w = '';
      for (let k = 0; k < len; k++) w += CH[Math.floor(rnd() * CH.length)];
      toks.push(w);
    }
    lines.push(toks.join(' '));
  }
  return lines.join('  ');
}
function bookEntry(seed) {
  if (seed % 23 === 0) return BOOK_MST[seed % BOOK_MST.length];
  const vol = 100000 + (seed % 899999);
  const page = 1 + (seed % 399);
  return [`VOLUME No. ${vol}, PAGE ${page}`, bookGibberish(seed)];
}

const LOOK_TEXT = {
  railing: ['THE RAILING', 'Running along one side of the hall was a thick metal pipe–like railing about four feet high, intended, no doubt, to keep me from falling into a fearsome chasm. The railing was painted a soft brownish red and fashioned with rounded corners and turns like the low fences that front the wire cages at the zoo.'],
  chasm: ['THE CHASM', 'Looking across the railing to the other side of the chasm, which seemed as bottomless as the corridor seemed long, I could see I was on an upper floor of a vast building. The floors across the hundred-foot span extended upward and downward as far as the eye could see.'],
  hall: ['THE ENDLESS HALL', 'It extended down the endless hall until it disappeared in a vanishing point, almost as if I were looking into parallel facing mirrors that give the illusion they go on and on forever.'],
  clock: ['THE CLOCK', 'A large (almost two meters in diameter) round clock near me on the wall, like a giant version of the kind that hung above my elementary school teacher’s desk, and underneath it was a digital readout that said, “Year 0000000, Day 2.”'],
  rules: ['THE RULES', 'Welcome to Hell. … When you are ready to leave, find the book describing your earthly life story (without errors, e.g., in spelling, grammar, etc.) and submit the story through the slot below this sign. If the story is accepted, you will be admitted into a glorious heaven filled with wonders and joys beyond your imagination.'],
  exit: ['THE EXIT SIGN', 'The only light visible was a faint greenish glow coming out of the room with the beds. The source of the light turned out to be a dimly lit exit sign facing into the room.'],
  kiosk: ['THE FOOD KIOSK', 'The food kiosk will provide whatever you would like to eat. Just ask for it. … In front of every clock in the hallway was a small kiosk near the railing.'],
  bed: ['THE BEDS', 'I peered into the closest and found it led to a small chamber furnished with seven neatly made beds, the frame being constructed of the same metal that fashioned the railing. On each bed was a mattress, fitted sheets, pillow, a blanket, and a smock identical to the one I was wearing.'],
  chamber: ['THE CHAMBER', 'Attached to the little bedroom was a spacious bathroom with a shower, sink, and a generous full-length mirror on the wall opposite the sink. There were no necessities like toothbrushes or razors of any kind; however, there was toilet paper, tissue, and soap in a pump bottle.'],
  fountain: ['THE FOUNTAIN', 'There was also a drinking fountain near the entrance.'],
  mirror: ['THE MIRROR', 'I looked in the mirror and discovered not the gaunt, forty-five-year-old dying-of-cancer me that stared back from the glass the last time I looked at my reflection, but a fit version of my twenty-five-year-old self.'],
  door: ['THE DOOR', 'There were no necessities like toothbrushes or razors of any kind; however, there was toilet paper, tissue, and soap in a pump bottle.'],
  floor: ['THE FLOOR', 'The floor was carpeted with the drab, gray, highly functional carpet that seems ubiquitous in public buildings.'],
  ceiling: ['THE CEILING', 'I was on an upper floor of a vast building. The floors on the other side of the chasm looked like a series of matching floors to the one on which I stood.'],
  light: ['THE LIGHTS', 'The lights came on as quickly as they had gone out the night before.'],
  wall: ['THE WALLS', 'I turned back to investigate my surroundings. … I could see that such breaks in the rows of books occurred about every three hundred yards or so on each floor. The breaks were identical.'],
  bookcase: ['THE BOOKCASES', 'It struck me as nothing so much as a prison block with books arranged on shelves on each floor rather than jail cells. … There were more than a million books lining the shelves that stretched up, down, and side to side as far as the eye could see.'],
  slot: ['THE SLOT', '…find the book describing your earthly life story (without errors, e.g., in spelling, grammar, etc.) and submit the story through the slot below this sign. If the story is accepted, you will be admitted into a glorious heaven filled with wonders and joys beyond your imagination.'],
  unknown: ['NOTHING IN PARTICULAR', 'You see only more of the same: shelves, carpet, concrete, the endless machinery of the library. Aim at the railing, the chasm, a clock, a kiosk, a sign, its slot, the beds, the fountain, the mirror, the floor, the ceiling or the lights.'],
};

const mouseNDC = new THREE.Vector2(0, 0);
window.addEventListener('pointermove', (e) => {
  mouseNDC.set((e.clientX / window.innerWidth) * 2 - 1,
               -(e.clientY / window.innerHeight) * 2 + 1);
});

/* E reaches only as far as your own wing. A ray that lands on the far side of
   the chasm midpoint is dropped before tags and fallbacks run, so aiming
   across the gap reads THE CHASM instead of the other halls' shelves, walls
   and clocks. Hits on your own side are untouched, including the railing
   overhangs, which sit on your side of the midpoint. */
const CHASM_MID = CHASM_W / 2;
function acrossChasm(p) {
  return (p.z < CHASM_MID) !== (camera.position.z < CHASM_MID);
}

/* Reading distance: the closest approach at which a spine, a clock face or a
   sign still has letters in it. Every examine target (books, clock faces,
   signs, kiosks, the mirror, floor and ceiling nearby) sits 1-4 m from where
   you can stand; anything further on your own wing is shape, not text. */
const INSPECT_REACH = 10;

function inspect() {
  inspectRay.setFromCamera(mouseNDC, camera);
  const allHits = inspectRay.intersectObjects(scene.children, true);
  const hits = allHits.filter((h) => !acrossChasm(h.point));
  const droppedAcross = allHits.length !== hits.length;
  const near = hits.filter((h) => h.distance <= INSPECT_REACH);
  let key = null;
  for (const h of near) {
    let o = h.object;
    while (o && !o.userData.look) o = o.parent;
    if (o) { key = o.userData.look; break; }
  }
  if (!key && near.length) {
    const p = near[0].point;
    key = p.y > 3.2 ? 'ceiling' : (Math.abs(p.z) < CHASM_W ? 'chasm' : 'books');
  } else if (!key && hits.length) {
    key = 'hall';   // own wing, but beyond reading distance
  } else if (!key) {
    // nothing left: the ray only crossed the chasm, or climbed into the open
    // sky above it — both read THE CHASM; a level ray that escaped down a
    // hall reads of the hall going on forever.
    key = (droppedAcross || pitch > 0.25) ? 'chasm' : 'hall';
  }
  if (key === 'slab') key = pitch > 0.3 ? 'ceiling' : 'floor';
  let entry;
  if (key === 'books') {
    // hash the hit point (and bay) so each shelf position gets its own book
    const h = near[0];
    const seed = Math.abs(Math.floor(h.point.x * 97) * 31 +
                          Math.floor(h.point.y * 53) * 17 +
                          (h.instanceId || 0) * 7);
    entry = bookEntry(seed);
  } else {
    entry = LOOK_TEXT[key] || LOOK_TEXT.unknown;
  }
  const [title, quote] = entry;
  inspectTitle.textContent = title;
  inspectQuote.textContent = quote;
  inspectEl.classList.add('show');
  clearTimeout(inspectTimer);
  inspectTimer = setTimeout(() => inspectEl.classList.remove('show'), 12000);
}

/* ---------------------------------------------------------------- controls */

const overlay = document.getElementById('overlay');
const enterPrompt = document.getElementById('enter-prompt');
const flashEl = document.getElementById('flash');
const helpEl = document.getElementById('help');
const hudEl = document.getElementById('clockhud');
const ncState = document.getElementById('ncstate');

const pos = SPAWN.clone();
const vel = new THREE.Vector3();
// yawMouse is the (unbounded) mouse turn
// on top of it, so dragging can spin the view a full circle and beyond.
let yawBase = SPAWN_YAW, yawMouse = 0, pitch = -0.02;
let noClip = false;
// gravity-world state (noclip off only): whether the feet are on a surface,
// and a queued jump press (Space is edge-triggered, not held)
let grounded = true, jumpQueued = false;
let started = false;
let flashTimer = 0;

const keys = Object.create(null);
const WALK = 6.5, RUN = 30, ACCEL = 12;
// gravity world (noclip off): a jump clears the 4-ft railing with room to
// spare; C sharpens a fall; the chasm has no floor at all, so a fall there
// never ends — the storey wrap keeps the shaft endless below
const GRAVITY = 22, JUMP_V = 8.8, FAST_FALL = 20;
const STEP_UP = 0.55, STEP_DOWN = 0.65;
// gliding: steering while airborne, weaker than flight — slower to answer and
// capped below walking speed, so a fall can be nudged clear of a railing but
// not flown home
const AIR_ACCEL = 6, AIR_SPEED = 5.0;

function flash(text, ms = 2600) {
  flashEl.textContent = text;
  flashEl.classList.add('show');
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => flashEl.classList.remove('show'), ms);
}

/* No pointer lock anywhere: looking means holding the left button and
   dragging inside the window. The mouse can therefore never drive the camera
   past the browser window. The title screen comes back only on the 0 key. */
const LOOK_SENS = 0.0022;
const PITCH_LIM = Math.PI / 2;   // straight up / straight down
const MAX_DELTA = 120;           // ignore huge jumps, e.g. re-entering window

function startGame() {
  overlay.classList.add('hidden');
  if (!started) {
    started = true;
    flash('YEAR 0000000 · DAY 1. YOU AWOKE IN THE CORRIDOR', 3600);
  }
}

// Ctrl-Q quits for real: ask the local server (server.py) to exit, then close
// the tab. Browsers may refuse window.close() on tabs they did not open; if we
// are still here afterwards, the overlay says the session is over.
function exitGame() {
  // sendBeacon, not fetch: the beacon survives the unload that window.close()
  // starts, so the server always hears about it
  navigator.sendBeacon('__exit');
  window.close();
  setTimeout(() => {
    exitToOverlay('SESSION ENDED. SERVER CLOSED, YOU CAN CLOSE THIS TAB');
  }, 400);
}

function exitToOverlay(msg) {
  overlay.classList.remove('hidden');
  enterPrompt.textContent = '[ Move or click to Resume ]';
  dragging = false;
  for (const k in keys) keys[k] = false;
  if (msg) flash(msg);
}

// The splash clears on the first input of any kind — click, keypress or
// mouse move — not only on clicking the overlay itself. The 0 key is
// excluded: it is what brings the title back, so it must not clear it again.
function dismissSplash(e) {
  if (overlay.classList.contains('hidden')) return;
  if (e.type === 'keydown' && (e.code === 'Digit0' || e.code === 'Numpad0'))
    return;
  startGame();
}
window.addEventListener('click', dismissSplash);
window.addEventListener('keydown', dismissSplash);
window.addEventListener('mousemove', dismissSplash);

let dragging = false, lastMX = 0, lastMY = 0;
document.addEventListener('mousedown', (e) => {
  if (!overlay.classList.contains('hidden')) return;
  dragging = true;
  lastMX = e.clientX; lastMY = e.clientY;
});
document.addEventListener('mouseup', () => { dragging = false; });
document.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  if (e.buttons === 0) { dragging = false; return; }  // released outside window
  const dx = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, e.clientX - lastMX));
  const dy = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, e.clientY - lastMY));
  lastMX = e.clientX; lastMY = e.clientY;
  // yaw is unbounded: dragging turns you a full circle and beyond
  yawMouse -= dx * LOOK_SENS;
  pitch = Math.max(-PITCH_LIM, Math.min(PITCH_LIM, pitch - dy * LOOK_SENS));
});

// help-card link keys: open in a new tab so the scene never navigates away;
// keydown is a user gesture, so popups are allowed
const LINK_GITHUB = 'https://github.com/MichaelFiguresItOut/libraryhell';
const LINK_BUY_BOOK = 'https://www.amazon.com/dp/0983748446';

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  // with gravity on, Space is a jump: one impulse per press, not a held climb
  if (e.code === 'Space' && !noClip) jumpQueued = true;
  if (e.ctrlKey && e.code === 'KeyQ') {
    e.preventDefault();
    exitGame();
    return;
  }
  if (e.code === 'Digit0' || e.code === 'Numpad0') exitToOverlay('BACK TO THE TITLE');
  if (e.code === 'KeyV') {
    noClip = !noClip;
    ncState.textContent = noClip ? ' · NO-CLIP' : '';
    flash(noClip ? 'NO-CLIP ON: WALLS AND FLOORS ARE NO LONGER SOLID'
                 : 'NO-CLIP OFF: WALLS AND FLOORS ARE SOLID AGAIN');
    // gravity resumes the moment no-clip lifts: drop from whatever height
    // you hover at, instead of keeping any flight velocity
    if (!noClip) { grounded = false; vel.y = 0; }
  }
  if (e.code === 'KeyL') {
    setLights(!lightsOn);
    flash(lightsOn ? 'THE LIGHTS COME ON: 6:00 A.M.' : 'THE LIGHTS GO OUT: 10:00 P.M.');
  }
  if (e.code === 'KeyE') inspect();
  // H hides the whole UI: the help card and the top HUD strip together
  if (e.code === 'KeyH') { helpEl.classList.toggle('hidden'); hudEl.classList.toggle('hidden'); }
  if (e.code === 'KeyG') window.open(LINK_GITHUB, '_blank');
  if (e.code === 'KeyB') window.open(LINK_BUY_BOOK, '_blank');
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  dragging = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------- movement loop */

const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();
const target = new THREE.Vector3();

function updatePlayer(dt) {
  const yaw = yawBase + yawMouse;
  // free flight (noclip only): W/S follow the full view direction, pitch
  // included, so aiming up and pressing W climbs and S backs away; with
  // gravity on the same keys stay flat so walking walks, and the chasm is a
  // drop rather than a glide
  const freeFly = noClip;
  if (freeFly) {
    const cp = Math.cos(pitch);
    fwd.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
  } else {
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  }
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  wish.set(0, 0, 0);
  if (keys.KeyW) wish.add(fwd);
  if (keys.KeyS) wish.sub(fwd);
  if (keys.KeyD) wish.add(right);
  if (keys.KeyA) wish.sub(right);
  // C descends. L-CTRL was removed: on this machine its keydown reached the
  // page late (proven by the latency log), so it always felt delayed.
  const vyFly = (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0);
  const speed = (keys.ShiftLeft || keys.ShiftRight) ? RUN : WALK;
  // horizontal motion eases in; vertical answers at once, and in free flight
  // the pitch component of W/S joins it so looking up and pressing W climbs
  // Mid-air the same keys glide: weaker than flight, slower to answer and
  // capped below walking speed
  const gliding = !noClip && !grounded;
  if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(gliding ? AIR_SPEED : speed);
  target.set(wish.x, 0, wish.z);
  target.y = vel.y;   // ease horizontally only: the jump's vertical velocity
                      // must survive the lerp, not decay toward zero
  vel.lerp(target, 1 - Math.exp(-(gliding ? AIR_ACCEL : ACCEL) * dt));

  if (noClip) {
    vel.y = vyFly * speed + wish.y;
    pos.addScaledVector(vel, dt);
  } else {
    // axis-separated collision so you slide along walls instead of stopping;
    // the stair mass joins the walls as a blocker while walking
    const feet = pos.y - 1.65;
    const nx = pos.x + vel.x * dt;
    if (!blocked(nx, pos.y, pos.z) && !stairQuery(nx, pos.z, feet).block) pos.x = nx; else vel.x = 0;
    const nz = pos.z + vel.z * dt;
    if (!blocked(pos.x, pos.y, nz) && !stairQuery(pos.x, nz, feet).block) pos.z = nz; else vel.z = 0;
    // gravity world: a jump is one impulse per press, C sharpens a fall, and
    // with no surface under the feet you simply keep falling
    if (jumpQueued && grounded) { vel.y = JUMP_V; grounded = false; }
    jumpQueued = false;
    vel.y -= GRAVITY * dt;
    if (keys.KeyC) vel.y -= FAST_FALL * dt;
    // the surface underfoot: stair treads inside a pocket, the storey floor
    // elsewhere, and nothing at all across the chasm
    const sq = stairQuery(pos.x, pos.z, feet);
    let ground = sq.ground != null ? sq.ground
      : pos.z > WING_A.rail && pos.z < WING_B.rail ? null
      : Math.max(LEVEL_MIN, Math.min(LEVEL_MAX, Math.floor((feet + 0.1) / FLOOR_H))) * FLOOR_H;
    // Tops of solid masses are standable too — a rail, a kiosk or a bed must
    // be landed on, not landed through: a top counts when it sits at or just
    // below the feet, so a jump coming down onto one catches on top
    for (const c of COLLIDERS) {
      if (pos.x > c.minX && pos.x < c.maxX && pos.z > c.minZ && pos.z < c.maxZ &&
          c.maxY <= feet + 0.6 && (ground == null || c.maxY > ground))
        ground = c.maxY;
    }
    // rising stops at ceilings: the corridor slab, the room plane inside a
    // bed chamber, or the sloped soffit of a stair mass overhead
    const lvl = Math.max(LEVEL_MIN, Math.min(LEVEL_MAX, Math.floor((pos.y + 0.3) / FLOOR_H)));
    const inRoom = hasDetail(lvl) &&
      CHAMBER_RECTS.some((r) => pos.x > r.x0 && pos.x < r.x1 && pos.z > r.z0 && pos.z < r.z1);
    const cap = inRoom ? 3.23 : FLOOR_H - 0.55;
    let ny = pos.y + vel.y * dt;
    if (vel.y > 0) {
      // the flat storey cap is for open corridor; inside a stair footprint the
      // sloped soffit / landing slab above is the real ceiling and stairQuery
      // already stops the rise at it — the flat cap would clip jumps on the
      // mid-landing, which sits half a storey below its band's ceiling
      if (!sq.inside && ny > lvl * FLOOR_H + cap) { ny = lvl * FLOOR_H + cap; vel.y = 0; }
      if (stairQuery(pos.x, pos.z, ny - 1.65).block) { ny = pos.y; vel.y = 0; }
    }
    if (ground == null) {
      // open sky over the chasm: no storey band and no bottom — a fall here
      // never ends; only gliding clear of a railing onto a floor stops it
      grounded = false;
      pos.y = ny;
    } else {
      const standY = ground + 1.65;
      if (grounded && standY < pos.y - STEP_DOWN) grounded = false;  // off the edge
      if (grounded) {
        pos.y = standY; vel.y = 0;            // on foot: follow steps and ramps
      } else if (standY <= pos.y + 1e-6 && ny <= standY) {
        pos.y = standY; vel.y = 0; grounded = true;                  // landed
      } else if (vel.y <= 0 && standY > pos.y - 1e-6 && standY <= pos.y + STEP_UP) {
        pos.y = standY; vel.y = 0; grounded = true;                  // stepped up
      } else {
        pos.y = ny;
      }
    }
    // Anti-stuck: the rail collider runs the full hall width and blocked()
    // inflates it by the player radius, so a fall that drifts across the rail
    // line can set the body down on the hall floor *inside* that inflated
    // band, where every horizontal step is cancelled and the walker freezes
    // until it jumps the rail. Step the body out through the nearest face of
    // the inflated box instead. A body resting on top of a mass (rail, kiosk,
    // bed) sits inside the box's own footprint and is left alone, so rail
    // tops stay standable.
    if (blocked(pos.x, pos.y, pos.z)) {
      for (const c of COLLIDERS) {
        if (!(pos.y - 1.6 < c.maxY && pos.y + 0.1 > c.minY)) continue;
        if (!(pos.x > c.minX - PLAYER_R && pos.x < c.maxX + PLAYER_R)) continue;
        if (!(pos.z > c.minZ - PLAYER_R && pos.z < c.maxZ + PLAYER_R)) continue;
        // resting on top (rail, kiosk, bed): feet at the box top, point
        // inside its footprint — leave those alone; a body whose feet are
        // below the top but inside the inflated band is the stuck case
        if (pos.y - 1.65 >= c.maxY - 0.05 &&
            pos.x > c.minX && pos.x < c.maxX && pos.z > c.minZ && pos.z < c.maxZ) continue;
        const dzn = pos.z - c.minZ, dzp = c.maxZ - pos.z;
        const dxn = pos.x - c.minX, dxp = c.maxX - pos.x;
        const m = Math.min(dxn, dxp, dzn, dzp);
        if (m === dzn) pos.z = c.minZ - PLAYER_R - 0.02;
        else if (m === dzp) pos.z = c.maxZ + PLAYER_R + 0.02;
        else if (m === dxn) pos.x = c.minX - PLAYER_R - 0.02;
        else pos.x = c.maxX + PLAYER_R + 0.02;
      }
    }
  }
  // stay inside the great building: wrap around the seam instead of stopping
  // at end walls, so the hall never seems to end
  if (pos.x > WRAP_X) pos.x -= WRAP_PERIOD;
  else if (pos.x < -WRAP_X) pos.x += WRAP_PERIOD;
  // Vertical wraparound, in the chasm as well: fly past the top or sink past
  // the bottom of the storeys and the world shifts one storey-period (23
  // storeys), so the shafts never end. Every storey carries the same pockets,
  // slabs and rails, so the swap shows nothing either way.
  if (pos.y > WRAP_Y_TOP) pos.y -= WRAP_Y_PERIOD;
  else if (pos.y < WRAP_Y_BOT) pos.y += WRAP_Y_PERIOD;
  pos.y = Math.max(LEVEL_MIN * FLOOR_H - 6, Math.min(LEVEL_MAX * FLOOR_H + 6, pos.y));
  pos.z = Math.max(-23, Math.min(53, pos.z));

  camera.position.copy(pos);
  camera.rotation.set(pitch, yaw, 0);

  updateFixtureLights(pos);
  updateStairLights(pos);
  updateGlowLights(pos, dt);
}

// Home the glow pool on the doorway spots nearest the player, restricted to
// the storeys around them: a sign two floors up throws no light into view
// through the slabs, so the pool never pops a glow where it can be seen.
// Each light eases its intensity in and out (~0.4 s) and only moves while
// fully dark, so a doorway leaving or joining the nearest-N set never flips
// its pool on or off in one frame. The old scheme snapped lights between
// spots at full intensity: the pool popped on approaching a doorway and off
// again on retreating one foot.
const GLOW_FADE = 5;      // intensity lerp rate, per second
const GLOW_DARK = 0.04;   // below this a light reads as off and may move
function updateGlowLights(pos, dt) {
  const cand = [];
  for (let i = 0; i < GLOW_SPOTS.length; i++)
    if (Math.abs(GLOW_SPOTS[i].y - pos.y) < 12) cand.push(i);
  cand.sort((a, b) => GLOW_SPOTS[a].distanceToSquared(pos) - GLOW_SPOTS[b].distanceToSquared(pos));
  const desired = cand.slice(0, glowPool.length);
  // Claim spots before anyone reassigns: the old heldLive() only counted
  // lights already ramped above GLOW_DARK, so on the first frame (and every
  // time the set refreshed while all eight were still dark) each light saw
  // desired[0] as "nobody holds it" and they all stacked on one doorway at
  // eight-fold intensity — a blown green wedge on the floor beside one sign
  // while the rest stood dark. A claim set keeps the pool one light per spot.
  const claimed = new Map();
  for (const g of glowPool) {
    const s = g.userData;
    if (s.spot >= 0 && desired.includes(s.spot)) claimed.set(s.spot, g);
  }
  for (const g of glowPool) {
    const s = g.userData;
    let target = s.spot >= 0 && desired.includes(s.spot) ? glowLevel : 0;
    if (target === 0 && s.cur <= GLOW_DARK) {
      // dark here: free to take the nearest desired spot nobody claims
      const free = desired.find((idx) => !claimed.has(idx));
      if (free !== undefined) {
        claimed.set(free, g);
        s.spot = free;
        g.position.copy(GLOW_SPOTS[free]);
        target = glowLevel;
      }
    }
    s.cur += (target - s.cur) * Math.min(1, dt * GLOW_FADE);
    g.intensity = s.cur;
  }
}

let dustFall = 0;
function updateDust(dt) {
  // uniform settle: translating the whole cloud is invisible because the
  // field repeats every WRAP_Y_PERIOD in y
  dustFall = (dustFall + dt * 0.05) % WRAP_Y_PERIOD;
  dust.position.set(0, -dustFall, 0);
}

// Pre-warm both stair-visibility program variants while the title screen is
// up: stair lights leave the light loop past the 30 m fade (their intensity is
// already zero there), and a changed light count recompiles every program —
// paying for both variants at load keeps that cost out of play.
for (const vis of [true, false]) {
  for (const f of stairLights) f.light.visible = vis;
  renderer.render(scene, camera);
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  updatePlayer(dt);
  updateDust(dt);
  updateChunkCulling();
  renderer.render(scene, camera);
});

/* ---------------------------------------------------------------- debug hooks */

window.__library = {
  setLights, scene, camera, renderer, THREE,
  setView: (y, p) => { yawBase = y; yawMouse = 0; pitch = p; },
  setNoClip: (v) => { noClip = v; ncState.textContent = v ? ' · NO-CLIP' : '';
    if (!v) { grounded = false; vel.y = 0; } },
  state: () => ({ x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2), yaw: +(yawBase + yawMouse).toFixed(3), yawBase: +yawBase.toFixed(3), yawMouse: +yawMouse.toFixed(3), pitch: +pitch.toFixed(3), noClip }),
  stairQuery,
  keys, vel, pos,
  grounded: () => grounded,
  probe: (x, y, z) => COLLIDERS.map((c, i) => ({ i, ...c })).filter((c) =>
    y - 1.6 < c.maxY && y + 0.1 > c.minY &&
    x > c.minX - PLAYER_R && x < c.maxX + PLAYER_R &&
    z > c.minZ - PLAYER_R && z < c.maxZ + PLAYER_R),
  colliders: COLLIDERS,
  teleport: (x, y, z) => { pos.set(x, y, z); vel.set(0, 0, 0); },
  raycast: () => {
    const rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2(0, 0), camera);
    return rc.intersectObjects(scene.children, true).slice(0, 6).map((h) => ({
      d: +h.distance.toFixed(2),
      type: h.object.isInstancedMesh ? 'instanced' : h.object.type,
      mat: h.object.material && h.object.material.map ? 'textured' : (h.object.material && h.object.material.color ? '#' + h.object.material.color.getHexString() : '?'),
      pos: h.object.position ? h.object.position.toArray().map((v) => +v.toFixed(1)) : null,
      point: h.point.toArray().map((v) => +v.toFixed(1)),
    }));
  },
};