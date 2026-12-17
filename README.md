# The Library — a 3D recreation of the Hell in *A Short Stay in Hell*

A walkable/flyable 3D scene of the infinite library from Steven L. Peck's
*A Short Stay in Hell* (an afterlife retelling of Borges' *The Library of
Babel*), built with three.js. No build step, no dependencies to install —
three.js is vendored locally in `vendor/`, so it works offline.

## Run it

Double-click **`library-3d/launch.bat`** (starts a local server on port 8787
and opens your browser), or manually:

```
cd library-3d
python -m http.server 8787
```

then open <http://localhost:8787/>.

## Controls

| Key                 | Action                              |
|---------------------|-------------------------------------|
| `W` / `S`           | walk forward / back                 |
| `A` / `D`           | strafe left / right                 |
| Mouse (hold + drag) | turn freely (360° and beyond), pitch ±90° |
| `F`                 | examine what the mouse points at — a line from the book |
| `Space`             | fly up                              |
| `C`                 | fly down                              |
| `Shift`             | hurry (roughly 4× walking speed)    |
| `L`                 | no-clip on / off                    |
| `K`                 | lights out (10 p.m.) / lights on (6 a.m.) |
| `T`                 | cycle lighting demo modes (see below)  |
| `Enter`             | return to spawn — where you awoke   |
| `H`                 | hide/show help card and HUD         |
| `Esc`, click, `Ctrl-C` | leave the game (back to title)   |

> **Mouse bounds.** There is no pointer capture: looking always means holding
> the left button and dragging inside the window, so the mouse can never spin
> the camera past the browser window, and a plain click (or `Esc`, or
> `Ctrl-C`) always brings the title screen back.
>
> **Free flight.** With no-clip on — or while floating over the chasm —
> `W`/`S` move along wherever the mouse points, pitch included: aim up and
> press `W` to climb, `S` backs away. `A`/`D` stay horizontal. On the ground
> the same keys walk flat, as before.
>
> **No-clip.** By default walls, floors, railings and chamber walls are
> solid. `L` toggles no-clip so you can pass through them; the HUD shows
> `· NO-CLIP` while it is on.

## What's in the scene (and where it comes from in the book)

- **The corridor** — ~12 ft wide, drab gray institutional carpet, running
  1.2 km into a fogged vanishing point: *"it extended down the endless hall
  until it disappeared in a vanishing point."*
- **The railing** — 4-ft-high pipe railing painted a soft brownish red,
  zoo-fence style, along the chasm side.
- **The chasm** — a 100-ft bottomless span; across it stand the matching
  floors of the opposite block, extending upward and downward as far as the
  eye can see (facade storeys continue until their ends sit 300 m past either
  vertical wrap seam, so they dissolve in the fog and the shaft has no top
  and no bottom): *"a prison block with books arranged on shelves on each floor
  rather than jail cells."*
- **The wraparound** — like the hall (which repeats every 180 m at ±480 m),
  the shaft wraps vertically: a 115 m band of 23 storeys is seamless, and
  flying past the top edge (y = +59.5 m) or below the bottom edge
  (y = −56.5 m) shifts you back exactly one period, leaving the view
  identical — no direction has a reachable top or bottom.
- **The breaks** — gaps in the shelves (every ~180 m; the book says ~300
  yards), each closed off by a solid plaster panel flush with the shelf wall
  so no gap ever shows the stacks or the void behind. The canonical furniture
  is mounted on the panel, mirrored onto **both blocks** of the prison so the
  chambers line up across the chasm:
  - the **2-metre round clock** (*"almost two meters in diameter"*) with
    large black hands (stopped at 6 o'clock, the hour the lights came on) and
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
    intervals along it: six stations per wing (x = ±90, ±270, ±450), midway
    between the bed chambers, on every floor. Each station is a pocket cut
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
    along their undersides and buried into the slabs at both ends, and the
    treads start flush at the hall edge; the slab and carpet carry one wide
    opening from there to the back of the pocket, so nothing floors the
    pockets in underneath. Vertical travel between floors is by floating (`Space`/`C`), as
    before; the flights are architecture you look at and float past rather
    than walk up.
- **The books** — every volume identical: light brown calfskin, gilded
  edges, thick white pages. Rendered as instanced shelf bays with
  procedurally generated spine textures, backed by a dark shelf wall so the
  bays read as one continuous run.
- **Lighting demo modes** — press `T` to cycle four ways of lighting the
  fixtures, because a finite pool of real point lights cannot match the look
  of the distant fixtures up close: (1) the realtime pool of seven point
  lights snapped to the 6 m lattice near the player, (2) baked glow decals —
  additive gradient quads on ceiling and floor that repeat with the lattice,
  layered over the real pool so the whole mode reads bright and smooth while
  distance never changes the look, (3) a hybrid of the two (short pool for
  near tactile light, decals for distance), (4) an analytic periodic light
  summed in-shader from the fragment's world position — true illumination
  everywhere, identical at any range. Options not demoed: a larger pool
  (strictly a weaker hybrid, more fragment cost) and baked lightmaps
  (needs custom per-face UVs on the instanced boxes; only worth it if chosen).
- **Lights out** — press `K`: the fluorescents die (they go out around
  10 p.m.) and the only light is the faint greenish glow of the exit signs
  facing out of the bed chambers, exactly as on the protagonist's first
  night. (`L` toggles no-clip.)
- **The scattered dead** — figures in white cotton smocks standing and
  sitting in a daze; the sitters sit on the corridor floor at the railing —
  which now runs right at the slab edge — with their legs **dangling over the
  edge** into the chasm (*"I sat on the floor under the railing, dangling my
  feet over the edge"*), a few books left on the carpet (returned to the
  stacks nightly).
- **Reading the stacks** — aiming at the shelves and pressing `F` shows the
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

The library wraps in two directions: horizontally at ±480 m (period 180 m)
and vertically at y = +59.5 / −56.5 m (period 115 m, the detailed band).
Crossing a seam shifts the player back exactly one period, so for the shift
to be invisible, **everything visible around a seam must either repeat with
that period or sit beyond the fog line** (FogExp2 density 0.006 ≈ 300 m).

- The hall satisfies this: breaks, stairwells and fixture spacing all divide
  180, and the corridor ends (±800 m) sit 320 m from the seam.
- The chasm violated it: facade storeys ended at ±205 m, only 146 m from the
  top seam — ~54 % fogged, a visible cutoff line that emerged on approach and
  vanished at the wrap (the "pop"). Fixed by extending the facade to ±360 m
  (≥ 300 m past both seams) and cutting per-storey cost (open-ended post
  cylinders, 24-segment clock rims) to hold ~7.4 M triangles at 60 fps.
- The dust motes hang in world space in all directions and the field repeats
  with both periods (180 m in x, 115 m in y), so the rule holds for them too.
  The settle is a uniform object offset (invisible, the field is y-periodic)
  and motes within 1.6 m of the eye are zeroed in the vertex shader, so the
  810k-mote field costs nothing per frame in JS.

## Honest limitations

- The library is big (1.2 km corridor, 145 stacked storeys of which 23 are
  fully furnished, two wings), not infinite.
- Walls, floors, railings and chamber walls are solid; `L` toggles no-clip
  if you want to fly above the railing into the fog.
- The facade storeys above and below the detailed band are shell only —
  no chambers, stairs or colliders — but they read as the same matching
  floors across the chasm, which is all the distance shows.