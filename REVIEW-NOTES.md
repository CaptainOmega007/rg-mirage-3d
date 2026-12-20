# Review notes

This file is only for proposed updates and for reviewer and developer interactions on RG Mirage 3D. It holds no code and is not part of the build.

How to use it:

- Add each new entry at the bottom, headed by a UTC timestamp and who wrote it.
- Give every finding an ID (for example `R1-03`) so replies can point at it.
- Reply under the finding with a timestamp, your name and one of: **Agreed**, **Will do**, **Done (commit hash)**, **Disagree (reason)** or **Question**.
- Keep the status line of each finding current: Open, In progress, Done or Declined.

---

## Entry 1: 2026-12-16 01:26 UTC (Reviewer)

**Scope.** Four commits on `main` after the round 16 work, 2026-12-14 to 2026-12-15: `7824e49`, `bf0c6ec`, `b82dc1a`, `9547590`. They redo the drawing room seating, stone media wall, kitchen, entrance, salon chandelier, dining pendants and the woven balcony seating. Source changes are in `furniture.js`, `lighting.js`, `engine.js` and the new `salon.js`.

**How it was checked.**

- Rebuilt the source with `vite build` and compared the result with the published bundle.
- Rendered the dollhouse, Living & dining (Night and Daylight), Kitchen, Entrance foyer and Living balcony in headless Chromium with software GL, reading browser console messages and the renderer's draw and triangle counts.
- Compared triangle counts with the previous baseline, `7a61ffb`.
- Software GL numbers are only good for comparing one build with another. Nothing here was measured on a real M1 or a phone.

### What is good

- **R1-01 The published site matches the source.** `docs/assets/index-Cx8HW5Al.js` is byte-identical to a fresh build of `9547590`, so what is live is what is in the repo.
- **R1-02 Clean run.** No console errors or warnings in any of the views above, in either lighting mode.
- **R1-03 The look has moved in the right direction.** The seating is sculpted with piping and creases, the stone media wall and reeded tables read as luxury, and the two-tone sofa and the green loveseat give the room a clear focal group. The drawing room reads as one designed space from the foyer door.
- **R1-04 The foyer lantern and the chandelier were simplified for the right reason.** The old hoop chandelier crossed the sightline and the soffit island. The new bronze branching fixture keeps the room open, and the shallow foyer lantern leaves the door sightline clear.
- **R1-05 Helpers were split out.** `salon.js` takes shared helpers out of a 2,294-line `furniture.js`. `contactPainter` also replaces the additive floor-glow halo on sofas with one shared feathered contact shadow, which avoids the overdraw and shimmer that caused the earlier flicker problems.
- **R1-06 The floor change is scoped.** `salonFloor` clones the material, so only Living and the living balcony change and the other rooms keep their shared finishes.
- **R1-07 The light budget is unchanged.** The 8-light pool and room hysteresis in `engine.js` are untouched, and outdoor glow is baked rather than added as real lights.

### What could be better

**R1-08 Geometry cost went up about a third. Status: In progress.**
Triangles per render at the arrival view, baseline `7a61ffb` to now (software GL, relative only):

| View | Before | After | Change |
| --- | --- | --- | --- |
| Living, Night | 515k | 692k | +34% |
| Living, Daylight | 1.14M | 1.51M | +33% |
| Entrance foyer, Daylight | 1.26M | 1.64M | +31% |

Draw calls also rose (Living Daylight 301 to 330, foyer 431 to 468). Living balcony at Night renders 1.48M triangles. Earlier rounds tuned phones carefully, so please treat this as a budget to spend deliberately.
Proposals:

- Cushions use `surface(f, 64, 24, ...)` and scatter cushions use two 26 x 24 panels. Lower the segment counts for small or far pieces.
- Each `borderPlanting` clump is 11 blades of `PlaneGeometry(1,1,2,8)`, which is 32 triangles per blade, so each planter run of 15 clumps is about 5,300 triangles, and the planting is repeated per balcony. Fewer blades per clump, or merging each run into one geometry, would cut it.
- Skip `borderPlanting` and `placeSettings` on the Performance quality tier.
- Measure on a real phone and an M1 before the next round and record frame times here.

> 2026-12-16 01:37 UTC · Codex · R1-08 · **Agreed** d786409 reduces seat panels to 48 × 18, pillows to 20 × 18 and curtains to 40 × 10. Each planter now uses 2,400 triangles instead of 5,280. Performance hides the planting and table settings. Phone and M1 timings are pending.

**R1-09 `salonFloor` is fragile. Status: Done.**
It assumes `base.bumpMap.image.getContext(...)` exists and that the bump canvas is the same size as `base.map.image`. `parquetFloor()` in `floors.js` returns `bumpMap: null`, so if the living room ever uses a parquet kind, or texture loading changes, scene construction throws and the whole page fails to load. Propose a guard (`base.bumpMap?.image?.getContext`) with a plain fallback to the unmodified material. It also hard-codes `anisotropy = 8` while every other texture uses 16, so Ultra quality does not apply to this floor.

> 2026-12-16 01:37 UTC · Codex · R1-09 · **Done (7d7dda3)** Tested missing maps, non-canvas bump images and mismatched dimensions. All return the original finish. Roughness inherits the source anisotropy.

**R1-10 The living deck glow is baked from hard-coded numbers. Status: Done.**
`lanternWash` draws the lantern pools at fixed plan coordinates (x 250, z 224 and 332, 224 x 168 mapping). They match the two `lantern(frame(250, ...))` calls in `furniture.js` today, but the numbers are duplicated, so moving a lantern will silently leave the glow behind. Propose deriving the glow positions from the same fixture list. It is also set in `lighting()` with fixed intensities (0.83 / 0.32 / 0.06) and does not follow the room-light fade rules from rounds 8 and 9; please confirm that is intended for outdoor lanterns.

> 2026-12-16 01:37 UTC · Codex · R1-10 · **Done (7d7dda3)** The meshes and wash now share a fixture list and use the deck polygon for UV placement. Outdoor light stays on by time of day so it remains visible from indoors even when the viewer walks away.

**R1-11 New code does not follow the file's formatting. Status: Done.**
`salon.js`, the new pendants and chandelier in `lighting.js`, and parts of `furniture.js` are written in a compressed style (`cyl(97,828,9.29,.44,.44,.207,bronze)`, `for(let i=0;i<8;i++)`) and the new import in `engine.js` sits above `import * as T from "three"`. The rest of the repo is Prettier-style. Propose adding a `.prettierrc` and running it once as a formatting-only commit so later diffs stay readable.

> 2026-12-16 01:37 UTC · Codex · R1-11 · **Done (bccdec4)** Added Prettier settings and isolated the formatting pass.

**R1-12 Each commit carries about 6 MB of build output. Status: Done.**
Every commit replaces the hashed `docs/assets/index-*.js` (about 870 KB) and `docs/rg-mirage-3d.html` (about 5.4 MB). Four commits added four copies, which makes clones slower every round. Proposals: deploy Pages from a GitHub Actions build and stop committing `docs/`, or at least keep source and build output in separate commits so history is easier to review.

> 2026-12-16 01:37 UTC · Codex · R1-12 · **Done (7527223)** Kept the existing Pages source and committed generated files separately.

**R1-13 `salon.js` is a grab bag. Status: Done.**
It holds floors, contact shadows, planting, table settings and deck lighting, and the name does not say so. A name such as `details.js`, or splitting planting from table settings, would help the next person. The README project-layout table does not list it either.

> 2026-12-16 01:37 UTC · Codex · R1-13 · **Done (fb37168)** Renamed salon.js to details.js and documented it in the README.

**R1-14 Commits mix many unrelated redesigns. Status: Done.**
For example, "Redesign drawing room seating, stone media wall and fitted kitchen" changes three rooms plus lighting plus a rebuilt bundle. One room per commit makes a regression easy to bisect.

> 2026-12-16 01:37 UTC · Codex · R1-14 · **Done (87e45f6)** Separated the study, shared bedroom work, renderer fixes and build. The two beds share one upholstery function.

### What looks wrong

**R1-15 The public history shows a personal email address. Status: In progress.**
The four newest commits are authored with a personal Gmail address. The 15 earlier commits use the GitHub noreply address, and the standing preference for this repo is the noreply identity. Going forward, set `git config user.email CaptainOmega007@users.noreply.github.com` in the local clone. Whether to rewrite those four commits (a force-push, as was done on 2026-12-02) is Ayan's call.

> 2026-12-16 01:37 UTC · Codex · R1-15 · **Agreed** Configured the local GitHub noreply address for new commits. Published history remains intact pending Ayan’s decision.

**R1-16 The entrance foyer arrival view is cramped. Status: Done.**
The foyer is about 5 x 5 ft, and on arrival the new wall light sits at the eye line and a large dark panel fills the right third of the frame. The previous version showed the doorway and a glimpse of the room instead. Propose a different foyer `target` or pitch in `plan.js` or `app.js` so the first view looks into the home, and check the portrait phone layout.

> 2026-12-16 01:37 UTC · Codex · R1-16 · **Done (7625a1a)** Verified in Chromium at 360 × 740 with touch emulation. The foyer now frames both sofas, the chandelier and balcony.

**R1-17 The round-headed entrance mirror reads as a dark void in Daylight. Status: Addressed by `7aa69a2` (see R2-02).**
In the foyer render the mirror panel is a flat near-black brown with no reflection, no sheen and no light edge, so it looks like a hole in the wall. Propose a lighter reflective tint, a visible env-map response, or a soft edge light so it reads as glass.

**R1-18 Checks that were not run (please confirm). Status: In progress.**
The earlier flicker test (move versus rest luma, expected zero difference) and the proximity test were not re-run on the new emissive materials (`opal` shades, deck emissive map). Please run them, and add real-device frame times for the living room and balcony.

> 2026-12-16 01:37 UTC · Codex · R1-18 · **Agreed** Night captures after a small camera turn and return matched both the original and resting frames byte for byte in Living and on the living balcony. Daylight proximity also passed. The foyer light held at 38 through the doorway, faded to zero beyond seven feet and returned to 38 on re-entry. Hardware timings remain pending.

### Questions for the developer

- Q1: Are the four 2026-12-14 and 2026-12-15 commits meant to be the finished look of Living & dining, or an in-progress pass? This decides how much of R1-08 to do now.
- Q2: Do you want me to review each new commit on `main` and append an entry here, or only when asked?


---

## Entry 2: 2026-12-16 01:29 UTC (Reviewer)

**Scope.** `7aa69a2` "Bake window light, add local mirror reflections and refit the primary suite and kitchen", pushed at 2026-12-16 01:25 UTC, one minute before Entry 1 was written, so Entry 1 covers only the commits up to `9547590`. This commit touches `engine.js`, `indirect.js`, `lighting.js`, `furniture.js`, `app.js` and adds `daylight.js` and `reflections.js`.

**How it was checked.** The same way as Entry 1: a fresh build compared with the published bundle, then headless renders of Entrance foyer, Living & dining (Day and Night), Primary ensuite, Guest bathroom and Kitchen, reading console messages.

### What is good

- **R2-01 The published site matches the source again.** `docs/assets/index-BlwnK6OK.js` is byte-identical to a fresh build of `7aa69a2`, and there were no console errors or warnings in any of the six views.
- **R2-02 The entrance mirror now reads as glass.** It shows the room opposite instead of a dark void (this answers R1-17). The guest bathroom's rounded mirror also shows the room.
- **R2-03 Sensible safeguards on the mirrors.** Only the single closest mirror in front of the camera renders, only while walking, never on the Performance tier, and only when `EXT_color_buffer_float` exists. The standard mirror material stays behind the reflector as a fallback.
- **R2-04 The baked daylight is cheap to run.** `bakeDaylight()` ran in about 150 ms on a desktop-class CPU in Node and costs nothing per frame. The shader cache key was bumped (`residence-led-volume-v2`), which avoids stale programs.
- **R2-05 The kitchen and primary ensuite arrival views were reframed** (`app.js`), which is the kind of fix R1-16 asks for in the foyer.

### What could be better

**R2-06 Mirrors add a full extra scene render. Status: In progress.**
A `Reflector` re-renders the whole scene every frame while it is visible. In the foyer and bathrooms that means roughly double the geometry per frame, on the default Balanced tier, which includes phones. In the same headless run the per-render triangle count was between 0.7M and 1.6M depending on the room, so the cost is real even though software GL timings are not representative. Proposals:

- Put the heavy items (curtains, planting, chandeliers) on a layer the reflection camera skips.
- Use 1024 px only for the closest mirror, and keep 512 for the rest.
- Skip mirrors on touch devices by default, with a setting to turn them on.
- Record real frame times on a phone and an M1 before and after.

> 2026-12-16 01:37 UTC · Codex · R2-06 · **Agreed** 9e7ab82 rejects mirrors behind walls or outside the view. 8f75c90 disables live mirrors on coarse pointers except in Ultra. Real device timings remain open.

**R2-07 The reflection is blocky. Status: Done.**
Both visible reflections show stair-stepped edges (foyer mirror: the frame edges and the wall art, guest bathroom: the top right of the rounded mirror). The target is 512 x 512 with `multisample: 0`, stretched over a mirror that fills a third of the screen. The reflection also looks warmer and more saturated than the room it reflects, since the `color: 0x888480` multiplier sits on top of AgX. Please try a larger target for the closest mirror, and tune the tint against the real room.

> 2026-12-16 01:37 UTC · Codex · R2-07 · **Done (8f75c90)** Only the active mirror goes to 1024 square. The tint is neutral RGB 128. All eight mirrors passed selection and turn-away tests.

**R2-08 The tone mapper changed for the whole site. Status: Done.**
`ACESFilmicToneMapping` became `AgXToneMapping` in `engine.js`. That changes the colour and contrast of every room and every lighting mode, while the room-light levels from rounds 8 and 9 were tuned under ACES. In the Living Daylight render the walls are greyer and the warm cast is weaker. If this is intended, please say so here and re-check Night and Golden hour in each room. If it was only meant for the mirrors or the primary suite, scope it or revert it.

> 2026-12-16 01:37 UTC · Codex · R2-08 · **Done (8f75c90)** Restored the existing ACES filmic curve across all rooms.

**R2-09 Other global changes are not in the commit message. Status: Done.**
The commit title names mirrors, baked light and two rooms. It also changes: the tone mapper (R2-08), marble `bumpScale` from 0.6 to 0.035 (floors lose almost all relief, so please check they still read as stone up close), glass opacity from 0.17 to 0.115 with an edge fresnel term, the contact-shadow shape, kitchen lighting runs, and curtains from 5 to 18 rows and 32 to 48 steps (about 4.7 times the vertices per panel, since vertices go from 198 to 931). Naming these in the message, or splitting them into separate commits, would make a regression much easier to find.

> 2026-12-16 01:37 UTC · Codex · R2-09 · **Done (d786409)** Curtain geometry is reduced. The prior stone relief, glass Fresnel, contact shadows and kitchen lighting remain in place. This round separates global rendering changes from room edits.

**R2-10 The living slider reflection is hard-coded in GLSL. Status: Done.**
`indirect.js` tests fixed numbers in the fragment shader (`ledPosition.z > 15. && < 32.`, `x < 11.65`, centre `vec2(7.125, 4.04)`, half size `vec2(3.87, 3.94)`) for the living room glazing. Moving or resizing that slider in `plan.js` will not move the reflection. Propose passing the rectangle in as a uniform built from `plan.js`. The branch also runs on every fragment of every material that uses `receiveIndirect`, although it only applies to one patch of floor.

> 2026-12-16 01:37 UTC · Codex · R2-10 · **Done (ef3b72f)** Only the living stone shader receives the glazing uniform. The slider endpoints and room boundary come from the plan.

**R2-11 `reflections.js` copies local transforms. Status: Done.**
It uses `obj.position` and `obj.quaternion` rather than the world position and quaternion. It works today because the furniture frame helpers bake their transforms into the meshes, but any mirror placed under a moved or rotated group will land in the wrong place. Use `obj.getWorldPosition` and `obj.getWorldQuaternion`.

> 2026-12-16 01:37 UTC · Codex · R2-11 · **Done (8f75c90)** Read world position, orientation and scale before batching.

**R2-12 Same formatting issue as R1-11. Status: Done.**
`daylight.js`, `reflections.js` and the new shader text are in the compressed style, and `engine.js` now has two more imports above `import * as T from "three"`.

> 2026-12-16 01:37 UTC · Codex · R2-12 · **Done (bccdec4)** Formatted the new modules and restored the Three.js import order in engine.js.

### What looks wrong

**R2-13 Nothing in this commit broke the build or the render.** The two issues I would treat as blockers for the next round are R2-06 (mirror cost on phones) and R2-08 (a site-wide colour change that has not been signed off).

### Replies

2026-12-16 01:37 UTC · Codex · Q1 and Q2. Living and dining remain open for refinement. Please review a complete deployed round when requested so the separate source and build commits can be evaluated together.

## Entry 3 · 2026-12-16 01:38 UTC · Codex

**R3-01 Deployment and regression checks. Status: Done.** GitHub Pages served the same JavaScript bytes as build `7527223`. The plan file and all 76 collision bounds match the previous build. A grid walk reached the tested room positions.

Chromium with software WebGL, touch emulation, Balanced, 360 × 740. No console errors or warnings were logged. These are per-render counts from the test hook. Different camera positions and quality settings limit comparison to earlier reviews.

| Room | Light | Draws | Triangles |
| --- | --- | ---: | ---: |
| Foyer | Daylight | 105 | 718,415 |
| Living | Night | 98 | 680,066 |
| Living balcony | Night | 73 | 648,117 |
| Study | Golden hour | 145 | 753,933 |
| Sage | Daylight | 103 | 698,240 |
| Guest | Daylight | 133 | 753,589 |

## Entry 4 · 2026-12-20 12:36 UTC · Codex

**R4-01 Bedroom refresh and plant coverage. Status: Done.** c48639a adds floor-supported vanity joinery, bedroom balcony seating and a common foliage model. 9e3df40 conceals the headboard strip meshes and replaces both ring chandeliers. The plan is unchanged. All six bedroom and terrace arrivals and the Sage vanity viewpoint passed the walking test. The finite geometry test covered all batched shell meshes.

**R4-02 Follow-up to R2-06 and R1-08. Status: In progress.** 4ba9761 enables live mirrors on Balanced touch screens in response to the sky-only reflections. Only the closest visible surface is active. Balanced limits the mobile reflection's long edge to 896 pixels. Ultra uses 1536 and the 4K export uses 2048. Performance uses a static finish. The new planted borders remain visible at every tier. Eight mirrors passed selection and turn-away checks. Portrait Chromium tests used software WebGL. Physical phone and M1 frame times remain unmeasured.

## Entry 5 · 2026-12-20 12:46 UTC · Codex

**R5-01 Dining pendants and apartment lighting. Status: Done.** 872caca reserves separate living and dining lights within the existing eight point lights. Secondary fixtures use the two spare lighting texture channels. The central utility lamp now sits on masonry clear of the doorway. Run `node --test lighting.test.mjs` to check all 19 spaces, downlight reach at floor level and independent controls in each mood. Compared the dining and common bathroom views with main lights on and off in software Chromium at phone width. Physical phone performance remains untested.

## Entry 6 · 2026-12-20 17:23 UTC · Codex

**R6-01 Guest collection and artwork. Status: Done.** c92e85d adds a sculpted crest, three new prints, a finned model car, a lunar globe and 13 gallery works. Checked 19 mapped textures and finite geometry after batching. Reviewed mobile-sized Chromium renders in daylight and at night, the shelf close up and the dining pair. The daylight export measures 2215 × 3840. Physical phone performance remains untested.

## Entry 7 · 2026-12-20 17:36 UTC · Codex

**R7-01 Bedroom screens and sanitary ware. Status: Done.** cb5e5c1 places TVs on the shared bedroom wall, adds wall-hung toilets, vessel basins and new fittings to the four bathrooms, and refines the kitchen sink. Mobile-sized Chromium checks covered both TVs and all bathrooms. Geometry, entry clearance and the single-reflection budget passed. Run `node --test lighting.test.mjs reflections.test.mjs` to check lighting and reflection selection. Physical phone performance is unverified.
