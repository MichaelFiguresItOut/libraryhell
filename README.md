# The Library — a 3D recreation of the Hell in *A Short Stay in Hell*

**[▶ Play online](https://libraryhell.michaelfiguresitout.com/)** — the scene is
published on GitHub Pages; no install needed. Everything below covers running
it locally instead.

A walkable/flyable 3D scene of the infinite library from Steven L. Peck's
*A Short Stay in Hell* (an afterlife retelling of Borges' *The Library of
Babel*), built with three.js. No build step, no dependencies to install —
three.js is vendored locally in `vendor/`, so it works offline.

## Run it

Double-click **`library-3d/launch.bat`** (starts a local server on port 8787
and opens your browser), or manually:

```
cd library-3d
python server.py
```

(`server.py` is a plain static server with one extra: a `/__exit` route the
in-game `Ctrl-Q` calls so quitting also shuts the server down. Plain
`python -m http.server 8787` still works; `Ctrl-Q` just can't close it.)

then open <http://localhost:8787/>.

## Controls

| Key                 | Action                              |
|---------------------|-------------------------------------|
| `W` / `S`           | walk forward / back                 |
| `A` / `D`           | strafe left / right                 |
| Mouse (hold + drag) | turn freely (360° and beyond), pitch ±90° |
| `E`                 | examine what the mouse points at — a line from the book |
| `Space`             | fly up                              |
| `C`                 | fly down                              |
| `Shift`             | hurry (roughly 4.5× walking speed)  |
| `V`                 | no-clip on / off                    |
| `L`                 | lights out (10 p.m.) / lights on (6 a.m.) — the wall clock's hands follow |
| `0`                 | back to the title                   |
| `H`                 | hide/show help card and HUD         |
| `Ctrl-Q`            | exit — closes the server and the browser tab |
| `G`                 | open the public GitHub repo in a new tab      |
| `B`                 | open the book's Amazon page in a new tab      |

> **Mouse bounds.** There is no pointer capture: looking always means holding
> the left button and dragging inside the window, so the mouse can never spin
> the camera past the browser window, and the title screen comes back only
> on the `0` key (clicking it re-enters the library).
>
> **Free flight.** With no-clip on — or while floating over the chasm —
> `W`/`S` move along wherever the mouse points, pitch included: aim up and
> press `W` to climb, `S` backs away. `A`/`D` stay horizontal. On the ground
> the same keys walk flat, as before.
>
> **No-clip.** By default walls, floors, railings and chamber walls are
> solid. `V` toggles no-clip so you can pass through them; the HUD shows
> `· NO-CLIP` while it is on.

## What's in the scene (and where it comes from in the book)

- **The corridor** — 12 ft wide and 12 ft high, drab gray institutional
  carpet, running 1.6 km into a fogged vanishing point: *"it extended down
  the endless hall until it disappeared in a vanishing point."* The width
  is the clear floor from the bookcase bottom edge to the chasm edge,
  exactly 12 ft (3.6576 m); the height
  is the 4-ft railing plus *"the eight-foot space between the railing and
  the ceiling of the floor above"*: floor to slab underside is 12 ft, and
  the storey adds the slab on top.
- **The railing** — 4-ft-high pipe railing painted a soft brownish red,
  zoo-fence style, along the chasm side. Its posts are anchored into the hall
  floor a hand's width (6 in / 15 cm) inside the floor edge, and the carpet
  carries seamlessly to the edge: no raised lip, no seam and no colour change
  anywhere near the railing.
- **The chasm** — a 100-ft bottomless span; across it stand the matching
  floors of the opposite block, extending upward and downward as far as the
  eye can see (facade storeys continue until their ends sit 300 m past either
  vertical wrap seam, so they dissolve in the fog and the shaft has no top
  and no bottom): *"a prison block with books arranged on shelves on each floor
  rather than jail cells."*
- **The wraparound** — like the hall (which repeats every 276 m at ±480 m),
  the shaft wraps vertically: a 96 m band of 23 storeys is seamless, and
  flying past the top edge (y = +59.5 m) or below the bottom edge
  (y = −56.5 m) shifts you back exactly one period, leaving the view
  identical — no direction has a reachable top or bottom.
- **The breaks** — gaps in the shelves (every ~276 m ≈ 300 yards, matching
  the book's "about every three hundred yards or so"), each closed off by a
  solid plaster panel flush with the shelf wall so no gap ever shows the
  stacks or the void behind. The canonical furniture
  is mounted on the panel, mirrored onto **both blocks** of the prison so the
  chambers line up across the chasm:
  - the **2-metre round clock** (*"almost two meters in diameter"*) with
    large black hands (stopped at 6 o'clock, the hour the lights came on;
    they swing to ten when the lights go out) and
    the digital readout **YEAR 0000000 / DAY 1** on a small glowing plate
    **underneath the face**;
  - the **food kiosk** near the panel (*"whatever you would like to eat.
    Just ask for it"*);
  - the **rules sign** — all nine rules of the stay printed on the plate
    ("Be kind…" through "…frustrating and unproductive"), with the full
    "Welcome to Hell" paragraph on the reverse at the spawn break — and the
    **submission slot** (a dark opening in a wooden frame) below it;
  - the open entrance to the **chamber with seven neatly made beds** on
    metal frames (same brownish-red metal as the railing), each with pillow,
    a blanket draped over the sides and a smock folded on it, a drinking
    fountain, a spacious attached **bathroom** with shower, pedestal sink and
    a generous full-length mirror on the wall opposite the sink — with the
    paper goods the story names (toilet paper on a holder, a tissue box and
    soap in a pump bottle on a wall shelf) and, per the story, no
    toothbrushes or razors — plus the rod-hung **exit sign** above the
    doorway.
- **Stairwells** — the hall never ends, so the stairs stand at regular
    intervals along it: stations at x = ±138, ±414, ±690, midway between the
    bed chambers (one at the end of every ~150-yard book run), on every floor. Each station is a pocket cut
    into the shelf wall where two bays of books give way, entered through a
    doorway perpendicular to the hall exactly like the chamber doorways.
    Inside is a U-shaped stair like the reference sketch: two straight
    parallel flights abutting each other and running away from the hall —
    the left half diving, the right half climbing. At half storey the dive
    of one floor ends exactly where the climb of the one above begins, so
    the switchback reads in the treads themselves; there is deliberately no
    landing slab bridging the two flights, because it read as a shelf
    floating in the stairwell. Each half-storey junction still has one
    flight leading up and one leading down from it.
    The flights are thin treads on a smooth sloping soffit that is seated
    along their undersides and buried into the slabs at both ends. The
    doorway opens onto a hall-level entry landing 1.2 m deep, and the treads
    start 1.2 m inside the pocket instead of flush at the threshold, so the
    entrance reads as an open doorway with a landing rather than a mass of
    steps and a dropped hole at the door. The pocket's side walls run
    forward to the reveal plane, and the cap piers and lintel share that
    plane (hulls stopping exactly at the wall outer face, never overlapping
    it), so both jambs line up straight with the stairwell walls instead of
    one standing proud and one recessed; the slab and carpet carry one wide
    opening from the mouth to the back of the pocket (the entry landing
    floors its front strip at hall level), so nothing floors the pockets in
    underneath. The flights are walkable — ten treads of 0.25 m
    rise each, inside the 0.5 m step-up margin, with the camera settling
    smoothly onto the surface as you climb — though floating (`Space`/`C`)
    remains the only way past the open shafts above and below the band.
    A plaster fascia closes the clerestory band above each doorway so the
    open shaft head can't be seen as a dark blade from the hall, a column of
    three constant-intensity pocket lights per wing (the pocket below, at and
    above the player's storey) keeps every pocket interior from going black —
    the column re-indexes one storey at a time at floor planes and two of its
    three lights persist across the re-index, so walking into, through or out
    of a stairwell never fades, dims or teleports a light — and the two
    flights' treads overlap at the centreline so no see-through slot remains
    between them. The bookcase uprights run on every floor, not
    just the spawn floors: the 0.09 m bay gaps are see-through slots into
    the dark backing, and from oblique vantages the eye peers down their
    depth, turning every bay boundary into a dark void stripe unless the
    uprights bury the gap edges. The top and bottom shelf boards stop a
    finger-width past those end uprights — the same slight overhang the
    flush-start ends of a run carry — instead of running on past them to the
    zone boundary, which left a half-bay stub of board proud of the case;
    the backing and the cap piers carry the reveal behind the uprights.
- **The books** — every volume identical: mid-brown calfskin, muted gilded
  edges, thick white pages, each 10" tall and 1.5" thick. The calfskin is
  kept darker than a real tan and the spine material fully matte, so the
  ceiling-fixture pools never blow the spines to a flat pale wash; the
  break panels that frame the chamber doorway also stop 2 cm behind the
  book faces, because a panel landing inside a book run sat exactly
  coplanar with the spines and z-fought them into a shimmering pale band. Shelf boards are
  1" thick, each bookcase carries 8 shelves on a 7' 4" face, and a bay is
  6' 0" wide holding 48 volumes. Rendered as instanced shelf bays with
  procedurally generated spine textures, backed by a dark shelf wall so the
  bays read as one continuous run. (The story's appendix says the volumes
  "take about 1.5 feet to shelve vertically" — an 18"-per-shelf pitch that
  would stand the bookcase 12' tall — but nobody in the story ever has
  trouble reaching the top shelf, so that figure is treated as an error and
  real-world proportions are used instead.)
- **Lights out** — press `L`: the fluorescents die (they go out around
  10 p.m.), the wall clocks' hands swing to ten, and the only light is the
  faint greenish glow of the exit signs facing out of the bed chambers,
  exactly as on the protagonist's first night. (`V` toggles no-clip.)
- **Reading the stacks** — aiming at the shelves and pressing `E` shows the
  volume's own text, chosen deterministically from the hit point: for almost
  every book, the "sea of gibberish" (*"each page was a solid block of
  text... complete gibberish"*) with a volume and page number; now and then
  an island of coherent sentence that a prisoner actually found —
  *"The bat housed again four leaves of it."* or *"lightbulb ocean left,"*.

## Files

- `library-3d/index.html` — page shell, overlays, HUD
- `library-3d/css/style.css` — title screen, vignette, HUD styling
- `library-3d/js/main.js` — the whole scene (constants at the top are
  commented with the book dimensions they implement)
- `library-3d/vendor/three.module.js` — three.js r160, vendored for offline use

## Wraparound seams (the pop rule)

The library wraps in two directions: horizontally at ±480 m (period 276 m)
and vertically at y = +59.5 / −56.5 m (period 115 m, the detailed band).
Crossing a seam shifts the player back exactly one period, so for the shift
to be invisible, **everything visible around a seam must either repeat with
that period or sit beyond the fog line** (FogExp2 density 0.006 ≈ 300 m).

- The hall satisfies this: breaks, stairwells and fixture spacing all divide
  276, and the corridor ends (±800 m) sit 320 m from the seam.
- The chasm violated it: facade storeys ended at ±205 m, only 146 m from the
  top seam — ~54 % fogged, a visible cutoff line that emerged on approach and
  vanished at the wrap (the "pop"). Fixed by extending the facade to ±360 m
  (≥ 300 m past both seams) and cutting per-storey cost (open-ended post
  cylinders, 24-segment clock rims) to hold ~7.4 M triangles at 60 fps.
- The dust motes hang in world space in all directions and the field repeats
  with both periods (276 m in x, 115 m in y), so the rule holds for them too.
  The settle is a uniform object offset (invisible, the field is y-periodic)
  and motes near the eye fade out in the vertex shader — a smoothstep over
  0.9–1.8 m of view-space distance, not a hard cut: zeroing a mote the
  instant it entered 1.6 m made the whole field read as "refreshing" every
  time the player walked forward, because motes popped out one by one at a
  fixed radius while the camera moved through them. Beyond 1.8 m the size is
  untouched, so the field costs nothing per frame in JS.
- The dust lives in the open hall only. The enclosed rooms — bed/bath
  chambers (3.28 m tall per storey) and stairwell pockets (full storey, on
  both wings) — are rejection-sampled empty at generation time
  (`inEnclosedRoom`), so no mote ever hangs inside one; a verified count over
  the whole 483 k-mote field returns zero motes in those volumes while the
  hall keeps its specks. The chamber rectangles reach past the panel/wall
  band into a sliver of hall air: stopping the exclusion at the inner face
  let motes spawn inside the solid band, where their sprites read as stray
  specks hanging in the bedroom (and, in the first mirror-image pass, the
  opposite wing's stair pocket had no exclusion at all).

## Shelf-wall generation — chamber, books, stairwell, books, chamber

The shelf wall is not laid out on a global bay grid and then clipped to the
zones. The hall is grown from the spawn bedroom outward, the way it reads:
spawn the bedroom, grow a run of shelves ~150 yards east and west, drop a
stairwell at each end of the run, grow the next runs from the stairwells,
and the next bedroom lands at the far end — repeat until the corridor is
filled. The book puts the breaks "about every three hundred yards or so":
bedroom centre to stairwell centre is 138 m (≈150 yd) and the
bedroom-to-bedroom period is 276 m (≈302 yd).

Implementation — `SHELF_RUNS` in `main.js`:

- The wall is first divided into **zones**: a 6.8 m plaster chamber panel
  centred on every break (x = 0, ±276, ±552, …) and a 4.06 m stairwell
  pocket centred on every station (x = ±138, ±414, ±690, …). What is left between
  consecutive zones becomes a **book run**.
- Each run places whole 6'0" bays from its own west edge, so spines are
  never halved and no bay ever straddles a zone boundary. The remainder at
  the east end is not a hole: a plaster closing pier fills it, so the wall
  reads book-plaster-book at every chamber jamb.
- Each run owns its end trim by construction. Run ends bury 7 cm into the
  adjacent chamber wall; at a stairwell the run's tail ends west of the
  pocket and its head east of it, and the cap piers and lintel carry the
  reveal on the pocket walls' front plane — hulls butting the wall outer
  face instead of straddling it — so both jambs close flush; uprights
  stand only at internal bay
  boundaries and at the two corridor ends, where a row truly ends — never
  as a proud sliver beside a pocket or a panel.
- On the chamber-doorway side the bury runs east, away from the zone edge:
  the west boundary of such a run is the doorway opening, and burying west
  put the run's dark head trim inside the opening, standing proud of the
  wall and reading as an obstruction at the door. The start is buried two
  buries (14 cm), which leaves a 7 cm plaster sliver in front of the first
  bay, keeps the boards' usual slight overhang past the head divider (the
  same matching overhang every run end carries) while stopping short of the
  jamb reveal plane, and a plaster header frames the opening so the
  doorway reads plaster all around instead of showing the unlit chamber
  ceiling at its top.
- **Entrance heads** were raised two feet (0.6096 m) on both door kinds:
  the chamber opening is framed by its plaster header at `DOOR_HEAD`
  (2.81 m) and the stairwell mouth at `STAIR_HEAD` (shelf height + two
  feet, 2.84 m). The clerestory band above the shelves is broken at every chamber
  doorway as well as every stairwell — its underside would otherwise cap
  the raised head — and a plaster patch closes the band again above the
  panel top (y 3.3) over each doorway, with the gap ends buried in the
  panel jambs / pier hulls below it.
- The dark shelf backing is one segment per run with the same buried ends
  (east on the chamber-doorway side, so no dark end shows inside the
  opening), so there is no hole-clamping math left to get wrong.
- **Run-end invariants.** Every run end carries the same slight overhang —
  the top and bottom shelf boards stop a finger-width (`BURY − DIV_W`,
  ~4.5 cm) past the end upright or divider — at *every* end of *every* run,
  with no exceptions for runs beside chamber doorways. A flush or negative
  (recessed) overhang is a defect, never a fix. And no bookcase part —
  boards, dividers, backing or uprights — may impinge on a doorway opening
  or cross the jamb reveal plane at the zone edge: doorways stay plaster
  all around. When a run end meets a doorway, the two rules are satisfied
  together by shifting the bury (east, two buries on the doorway side),
  never by butting or shortening the boards.
- The pocket cap planes (`stairCapXs`, used by the pocket walls and the
  clerestory band) are derived from the run ends, not from a grid.

Why: the earlier global grid placed bays on a fixed 1.912 m pitch across
the whole hall and then *blocked* placement bay by bay inside the zones,
with cap planes and clamps papering over the mismatch. Every zone boundary
was then a seam where a 1 cm sliver of dark backing or a proud upright
could show as a void stripe. Segment-driven generation removes that whole
class of defect: there is no grid to misalign, and each run's trim is
generated together with the run.

## Z-fighting: coplanar faces (shimmer, slivers, washed bands)

Two visible faces landing on the same plane fight over the depth buffer.
What comes back is never a clean line: on a still frame a stable pale band
or slat pattern, and under camera motion shimmer or boiling. Three places
in this scene hit it, plus one wash-out that only looked like it:

- **Indicators.** Visually: a band of flat pale colour that does not match
  the material underneath, steady vertical stripes across book spines,
  shimmer or moiré while moving, dark slivers or notches where two walls
  meet. Detecting: raycast from the camera through the affected pixel and
  dump *every* hit along the ray — two hits at the same distance and point
  with different materials is a coplanar stack; then decode the hit meshes'
  instance matrices (position/scale) to get each surface's extent and find
  which pair overlaps. Hiding one mesh at a time via `userData.look`
  confirms which surface is winning. Not every notch is a defect: the
  7 cm recessed reveal column at the stairwell top corners is deliberate.
- **Landing seam (fixed).** The stair landing plate sat recessed below the
  carpet, leaving a seam line and side slits against the pocket walls. Its
  top is now flush with the carpet, the plate widened, and its sides buried
  6 cm into the pocket walls, so no face pair shares the visible plane.
- **Chamber side wall vs panel back (fixed).** The chamber side walls used
  to sit in the same plane as the panel stack behind them; they now stand
  2 cm in front of the panel backs, so the stack reads as depth instead of
  a fighting pair. Their inner faces also sit at +/-3.3 m rather than
  +/-3.4 m: the bookcase run-end uprights and back boards stop 7 cm proud
  of the old inner face, and with the wall further out their end caps bury
  inside the wall solid instead of standing as a z-fighting fin in the
  room corner (a full-height sliver beside the head of the back-row bed).
- **Clock rims and faces stacked twice (fixed).** The shelf-wall side loop
  adds the mirrored clock hardware per wing, but the four rim/face instances
  named a wing literally instead of using the loop's side, so both passes ran
  on every iteration: each clock carried two coincident rims and two
  coincident dials. A raycast grid over the corner returned identical hit
  pairs (same point, same UUID, different instance ids) — the classic
  coplanar twin. The adds are now side-gated, one pair per clock.
- **Kiosk slot plate (fixed).** The dark slot plate on each kiosk was 2 cm
  deep into a 2 cm gap, putting its back face exactly on the kiosk front —
  a coplanar rectangle fighting over the plate. Now 6 cm deep: back buried in
  the body, front standing 3 cm proud.
- **Chamber east wall vs panel jamb (fixed).** The chamber side walls sat
  flush with the break-panel jambs; where an east wall's inner face met a
  panel segment's west jamb face over their 4 cm overlap the two stippled
  plaster fronts fought a full-height band in the room corner. The wall now
  starts 2 cm behind the jamb plane, buried inside the jamb solid.
- **Break panels vs book spines (fixed).** The break panels that frame the
  chamber doorway are flush with the shelf wall plane, and one break's left
  panel reaches into a book run (x 3.4–4.84 m), putting its front exactly
  coplanar with the spines — a pale shimmering band over a bay and a half.
  Panel depth is 0.48 m with its front ON the clerestory band plane (-3.60 m),
  and the band's lower course is omitted over the panel span so the two
  coplanar plaster fronts butt instead of overlapping: a band bottom edge
  standing proud of the panel read as a crisp horizontal line across it at
  head height. The panel front still sits 4 cm behind the book faces, so
  where a panel overlaps a run the spines always win the depth.
- **Not z-fighting, but it looked like it: washed spines.** The book
  calfskin started as a light tan with bright gilt and clipped to a flat
  pale wall under the fixture pools. The albedo is darker, the gilt muted
  and the spine material fully matte (roughness 0.95), so the run keeps its
  detail inside the pools. When a band looks washed, check z-fighting first
  and albedo/specular second — the cures are different.

The rule going forward: no two visible faces share a plane. Overlapping
solids bury into each other (sides into pocket walls) or offset by a clear
margin (2 cm behind the book faces), never exactly flush.

## Light leaks and banded gradients (halos, moiré)

Three artefacts showed up around the chamber walls and light pools, all cured
in `js/main.js` / `css/style.css`:

1. **Oblong halos.** The scene has no shadow maps, so every point light
   lights every surface: the warm hallway fixtures and stairwell lamps
   (`0xfff3da`) leaked straight through the plaster into the sealed chambers
   and painted an oblong pool on walls that should only ever receive the
   faint green exit glow. Three.js filters light layers against the camera,
   not per object, so there is no built-in way to mask a light from one set
   of surfaces. The fix is a shader patch (`noHallLeak`): on the chamber-only
   material clones (`matPlasterIn`, `matCarpetIn`, `matRoomCeil`) the point
   light loop in `lights_fragment_begin` zeroes any light whose colour is
   warm-dominant (`r > g`), which is exactly the fixture/stairwell family.
   The exit-sign glow (`0x44ff88`, green-dominant) passes the test and still
   pools in the chambers at night, as the book describes. Hallway surfaces
   keep the unpatched materials, so their fixture pools are unchanged.
2. **Ripple bands / a perceived ring.** Smooth lighting gradients quantise
   into visible steps on an 8-bit output. Part of that gradient was not in
   the scene at all: the CSS `#vignette` overlay's radial ramp read, on a
   flat wall, as an oblong halo painted on the surface. Softening the stops
   was not enough — at native resolution the point where its alpha starts to
   rise still produces a Mach-band ring on a featureless wall — so the
   overlay was removed entirely (framing comes from fog and light falloff).
   `dithering: true` remains on every smooth plaster and carpet material so
   scene-side ramps dissolve into noise instead of bands.

3. **Green glow leaking the other way (fixed).** Item 1 masks warm light
   from chambers; the mirror defect was the exit-sign glow (`0x44ff88`)
   passing through chamber walls onto hall-side surfaces — at night a green
   wash pooled on the corridor ceiling above each doorway and on the carpet
   around it. A second shader patch (`noGlowLeak`, same hook) goes on the
   hall-side materials and zeroes green-dominant point lights. The ceiling
   underside needed it most: the carpet layer only covers floor tops, so the
   hall ceiling is bare concrete slab and took the pool directly. The same
   leak ran through the panel band onto the hall-side hardware next to each
   break — clock face and rim, shelf uprights, box backs, book fronts and
   the railing posts — so `noGlowLeak` goes on those materials too. The
   rail's chamber twin (`matRailRoom`) keeps the glow: bed frames and bath
   fittings indoors are supposed to sit in the sign's pool.

The rule going forward: chamber surfaces must never receive warm-dominant
point light, hall-side surfaces never receive the green glow, and no smooth
full-screen ramp (shader or CSS) ships at all — dither only breaks
quantisation bands, not the perceived ring.

## Honest limitations

- The library is big (1.6 km corridor, 145 stacked storeys of which 23 are
  fully furnished, two wings), not infinite.
- Walls, floors, railings and chamber walls are solid; `V` toggles no-clip
  if you want to fly above the railing into the fog.
- The facade storeys above and below the detailed band are shell only —
  no chambers, stairs or colliders — but they read as the same matching
  floors across the chasm, which is all the distance shows.

## Performance plan (perf pass)

Measured baseline (RTX 3090, canvas 1582×965 @ dpr 1.25; GPU frame time via
`EXT_disjoint_timer_query_webgl2` around `renderer.render`, median of timed
renders; rAF histograms while walking / sprinting / crossing wrap seams):

| | value |
|---|---|
| GPU frame time | 5.5 ms median / 7.5 ms worst |
| Same at emulated 4K (3840×2160, dpr 2) | 9.1 ms median |
| Triangles submitted per frame | ~10.3 M (`renderer.info`) |
| Lights in scene | 28 PointLights + 1 directional + 1 hemisphere |
| PBR materials shaded against all of them | 85 × `MeshStandardMaterial` |
| Instanced meshes / instances | 63 / 783,958 — all `frustumCulled = false` |
| Dust motes | 966,000 points (`frustumCulled = false`) |
| Draw calls / programs / textures | 93 / 11 / 12 — *not* the bottleneck |

Two invariants every step must preserve — they are why some "obvious"
optimisations are not obvious:

1. **No light pops.** No light may switch on/off discontinuously as the
   viewer crosses a threshold near it (the old chasm-crossing pop: lights on
   the far hallway popping on approaching and popping off one foot back).
   Real lights keep their smooth `wx`/`wy` distance fades and lattice
   phase-locking exactly as they are; displaced lighting budget moves into
   *baked* decals / vertex light, which is static geometry and cannot pop.
   Never a binary distance gate.
2. **The library stays apparently infinite.** Everything the viewer can see
   must stay present: culling / LOD only beyond the fog line (FogExp2 0.006 ⇒
   ≥ 96 % fogged past ~300 m, ≥ 99.7 % past ~380 m) or genuinely off-frustum,
   and any chunk gating must repeat with the wrap periods (276 m in x, 115 m
   in y) so seam shifts change nothing visible.

### Steps — each gated on a manual test before the next

- [x] **Step 1 — dust field halved** *(low risk, immediate benefit; done,
      manually tested and confirmed)*. `DUST_PER_COLUMN` 46 000 → 23 000
      (966 k → 483 k motes); mote size 0.045 → 0.055 and opacity 0.5 → 0.55
      so perceived density stays close to the old field. A pure point-sprite
      change: no light, no geometry, no seam involvement — invariant-safe by
      construction. The vertex stage still processed every mote every frame,
      which is the cost this removes.
- [x] **Step 2 — trim the real-light pool, fix the glow-pop** *(done, awaiting
      manual test)*. Three changes, all pop-free by construction:
      1. **Glow-pool fade.** `updateGlowLights` used to snap each of the 8 exit
         glow lights to the nearest doorway spot at full intensity and zero the
         rest in one frame — the green pools popped on approaching a doorway and
         off on retreating a foot (the original chasm-crossing pop repro).
         Each light now eases intensity over ~0.4 s and only moves while fully
         dark, so a doorway joining/leaving the nearest-N set fades instead of
         switching. Measured max per-frame intensity change during a full
         re-home: 0.075 (was an instant 0.9 / 2.2 step).
      2. **Fixture pool 7 → 5 per wing.** The outer pair sat at dx 15–21 m where
         the `wx` fade already held them at ≤ 10 % intensity; the baked decals
         carry the distance either way. Removes 4 lights from every fragment's
         light loop with no visible change.
      3. **Stair lights leave the loop when faded out.** `wx` takes them to zero
         intensity 30 m from any station; they now also go `visible = false`
         there (invisible lights never reach the render state, so they cost no
         shader work) and come back while still at zero, so intensity never
         steps. Both program variants are pre-warmed behind the title screen at
         load, so the light-count change never recompiles mid-play.
      Shader-loop point lights at spawn: 28 → 18 (10 fixture + 8 glow; stair 6
      hidden far from stations). In-session A/B (stair forced visible, 24 vs 18
      lights, same view) showed no measurable GPU delta on the RTX 3090 at
      2048 px wide — the frame is rasterisation-bound (10.3 M tris), so the win
      is headroom for fragment-bound GPUs and resolutions, not a frame-time cut
      here. `wx` / `wy` / stair-slide fades untouched; verify: fly across the
      chasm and back, walk the wrap seams, lights-out (`L`).
- [x] **Step 2b — stair shafts at every storey (dead-end fix)** *(done, awaiting
      manual test)*. Climbing past the top of the detailed band (level +11)
      used to dead-end: above it only facade-only storeys existed, capped by
      black "void" discs and hidden behind black shaft liners, so the flights
      stopped in mid-air over a black void (and the same oddity repeated below
      the band). The stair build loop, the pocket-wall colliders, the shelf-band
      doorway gaps, the rail stoppers and the walking surfaces (`STAIR_SURFACES`)
      now run for **every** storey in `LEVELS`, not just `DETAIL_LEVELS`; the
      black void caps and liners are gone because the shafts now run to the roof
      and pit slabs, both far beyond the fog line. Every storey carries identical
      pockets, so the vertical wrap stays invisible (verified A/B at the seam:
      same structure either side). Chamber doorways in the shelf-band collider
      sheet stay band-only, where the chambers actually are. Cost: ~30 k extra
      stair instances (~+0.4 M tris, ~3-4 % of the frame) — exactly the geometry
      Step 3's chunking will cull beyond the fog margin. Verified: pocket-mouth
      and climb tests at level 12 (above the old band) show lit, continuing
      shafts and working walking surfaces; console clean.
- [x] **Step 3 — stop submitting fogged-out geometry** *(done, awaiting
      manual test)*. Every instanced mesh is split once at build time into
      static 96 m x/z cells (`chunkify`): `BoxBatch.finish()` swaps its single
      mesh for a group of per-cell `InstancedMesh`es, and the custom loops
      (rails, posts, steps, soffits, books/facade flush) wrap their mesh in the
      same helper before adding it. Each cell gets a computed bounding sphere,
      so three.js frustum-culls it on its own, and `updateChunkCulling` hides
      cells whose nearest point sits past 430 m — beyond the FogExp2 line,
      where transmittance is ~0.1 %, so the hide point is invisible by
      construction. Cells are keyed on true world position, not modulo the
      wraps: the built range covers every wrap position, so nothing pops at a
      seam and no periodic gating is needed. Chunk meshes share their source's
      userData object so the inspect look-tags still resolve after the split.
      Measured at spawn (hall view): 10.3 M → 7.7 M triangles submitted; the
      win is largest in side/up/down views where the frustum cuts across the
      hall instead of along it. Cost: draw calls ~60 → ~720 (instanced draws
      of the same programs); frame stayed at the 60 fps pin (median 16.7 ms,
      p90 17.3 ms), so the calls are not yet the bottleneck on this machine.
      One build bug found and fixed en route: `BoxBatch`'s constructor adds the
      raw mesh to the scene, so `finish()` must re-add the chunk group or every
      batch nobody re-adds silently vanishes (caught by an instance-count audit:
      852 k expected vs 275 k present). Verified: instance totals restored,
      spawn view pixel-identical to step 2b, raycast inspect alive, console
      clean.
- [x] **Step 3b — vertical wrap-seam periodicity** *(done, awaiting manual
      test)*. Root cause of the seam pop: the chamber detail band is a single
      23-storey slice, and a finite band cannot map onto itself under a
      23-storey shift (band floor +11 lands on facade floor −12), so anything
      shifted across `WRAP_Y_TOP`/`WRAP_Y_BOT` changed neighbourhood: flying
      above 59.5 popped from facade shelf wall into a plaster chamber front.
      Fix: a `DETAIL_ALL` knob puts chambers, doorway openings, kiosk bodies
      and their colliders on **every** storey, making the content
      `FLOOR_H`-periodic — then any multiple of
      `FLOOR_H`, including `WRAP_Y_PERIOD`, leaves the view identical under
      the shift. Cost: +246 k instances (852 k → 1.10 M) and a few thousand
      colliders; spawn-view triangles rise 7.7 M → 10.3 M because chambered
      storeys across the chasm are now in-frustum content rather than closed
      facade. Frame stays at the 60 fps pin (16.7 ms median, 17.4/17.6 p90,
      lights on/off). Verified: raycast probes at phase pairs one period apart
      (left/right/up) agree to sub-centimetre; screenshots either side of an
      actual wrap instant (59.4 → −36.02) are structurally identical; walk
      sanity ~6 m/s with grounded state intact; console clean.
      Moiré follow-up (user report, deferred to Step 5): a pixel-diff of the
      old (step 3) vs new (step 3b) builds at identical eye-level cameras
      showed the walls render identically, so the moire the user sees
      pre-dates this pass — it was already in older builds on the bedroom
      walls, unnoticed until now. A uniform 4 m post-spacing experiment was
      tried en route and **reverted**: it changed the approved near-player
      look without addressing the reported effect. The reference capture
      (`shots/moire-reference-20261220.png`) shows faint horizontal
      ripple moire on a *flat plaster wall* beside the bathroom mirror —
      pointing Step 5 at coplanar plaster patches, shadow-map banding or fog
      dithering rather than post spacing.

- [x] **E-inspect reach** *(user request)*: E no longer reads across the
      chasm. Hits landing past the chasm midpoint (z = CHASM_W/2) are dropped
      before tag and fallback resolution, so aiming at the other wing reads
      THE CHASM instead of its shelves, signs and clocks; own-side hits,
      including the railing overhangs, are untouched. Verified from both
      wings: across-aims read THE CHASM (a tagged opposite-wing sign that
      previously answered from across the gap now falls through), own-side
      tagged aims and per-shelf book hashes unchanged.
    - Reading-distance cap (`INSPECT_REACH = 10 m`): books, clock faces and
      signs can no longer be read from far across the hall. Own-side hits
      beyond 10 m — every examine target sits 1–4 m from where you can stand —
      now read THE ENDLESS HALL, verbatim from the book: "It extended down the
      endless hall until it disappeared in a vanishing point, almost as if I
      were looking into parallel facing mirrors that give the illusion they go
      on and on forever." The same quote answers a level ray that escaped down
      a hall past `inspectRay.far` (nearest own-side geometry ~800 m out),
      retiring the old quirk where that aim said THE CHASM. Verified: a clock
      at 4.5 m reads THE CLOCK; a clock 40 m down the hall and the dead-level
      hall view both read THE ENDLESS HALL; across-the-chasm and sky-over-
      chasm aims still read THE CHASM.

### Status after step 3b (measured, RTX 3090)

| | value |
|---|---|
| FPS | 59.9 pin (rAF median and p90 16.7 ms) at the spawn hall view and from height across the chasm, default window and emulated 1920×1080 @ dpr 2 (backing canvas capped at 2400×1350 by the 1.25 pixel-ratio cap) |
| FPS change vs baseline | none on this GPU — the pin was and remains vsync 60; the pass buys headroom and correctness, not a frame-time cut here |
| Shader-loop point lights at spawn | 28 → 18 (step 2) |
| Dust motes | 966 k → 483 k (step 1) |
| Triangles submitted, spawn view | ~10.3 M baseline → 7.7 M after step 3 culling; back to ~10.3 M after step 3b puts chambered storeys across the chasm in-frustum, now as wrap-periodic content |
| Instances | 784 k baseline → 1.10 M after step 3b (correctness content) |
| Draw calls | ~93 baseline → ~720 after chunking (not the bottleneck here) |
- [ ] **Step 4 — optional polish knobs** *(only if a step above still leaves
      frame time high)*: lower the `setPixelRatio` cap (read once at load as
      `min(devicePixelRatio, 2)`; on a 125 %-scaled display that yields 1.25,
      on a dpr-2 monitor the full four-times backing renders — measured still
      at the 60 fps pin on the RTX 3090), lower-poly clock rims, MSAA → FXAA
      if edge quality allows. Scoping the E-inspect raycast to tagged meshes
      was investigated and **rejected**: untagged shelf/slab hits feed the
      ceiling/floor fallback and the per-shelf book hash, so testing only
      tagged meshes would silently change examine text. If E ever hitches, the
      sanctioned trim is lowering `inspectRay.far` (600) to the ~430 m fog
      cull line — hits beyond it are invisible anyway.
- [ ] **Step 5 — moire on flat walls (final step, deferred by user).**
      Reference: `shots/moire-reference-20261220.png` — faint
      horizontal ripple on a flat plaster wall beside the bathroom mirror,
      inside the bedroom/bathroom. Pre-dates the perf pass (also visible in
      older builds). Leads to check, in order: coplanar or near-coplanar
      plaster patches butting by design (bedroom back-wall split segments vs
      bathroom wall patches — the codebase has a history of z-fight ripple
      bands from exactly this), shadow-map banding on large flat surfaces,
      and FogExp2 / post dither banding. Fix per cause without breaking the
      two invariants; verify against the reference capture's view.