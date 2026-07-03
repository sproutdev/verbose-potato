# KOKORO CITY — a job-search journey world

A living pixel-art town that grows from real-life actions. Job applications build the
world; rest, good food, and travel build its sanctuaries. A small wanderer explores it.
This is a **journal with a game skin** — the data model is the heart, the renderer is
the skin. It must feel like a zen sanctuary, never like a tracker or a scoreboard.

The owner expects a high-rejection job market. The single most important emotional rule:
**the world's beauty comes from volume of effort, not from offers.**

---

## The Constitution (non-negotiable rules — read every session)

1. **Nothing ever decays, dims, resets, or is lost.** Absence has zero penalty.
   Rejections never remove anything — they transform it into something green and beautiful.
2. **Quick-add is sacred.** Logging an action must take ≤ 3 seconds on a phone:
   one text field, one tap. All detail fields are optional and come later.
3. **No rejection language in the UI.** Green spaces are "parks," "gardens," "groves" —
   never "rejected." The status exists in data, not in the world's vocabulary.
4. **Mobile first.** The phone is the logging device. Every feature is tested on a
   narrow viewport with touch before it is considered done. Tap-to-move, big targets.
5. **Simple wanderer, forever.** Pick a random reachable tile → A* walk → pause →
   repeat. No needs, no moods, no dialogue system. Do not "improve" him.
6. **One asset pack only.** No mixing packs. Missing objects are solved by recoloring
   pack tiles or tiny hand-made additions in the same resolution/palette — never by
   importing from a second pack.
7. **Claude never draws organic art.** No hand-written SVG illustrations. Visuals come
   from the tile pack + code-driven atmosphere (gradients, tints, particles).
8. **Chunk-based world.** The map is data (a list of stamped chunks), never a
   hardcoded grid. New districts/zones bolt on as data.
9. **Versioned saves.** Every save is `{ v: N, data: {...} }` with a `migrate()`
   chain. Never load without migrating. Weekly auto-export backup JSON.
10. **No personal data in the repo.** Company names, notes, and saves live only in
    localStorage / exported files. Nothing personal is ever committed.
11. **Sound is code, music is a file.** Tone.js for one-shot effects only.
    Background ambience = one CC0 loop file. Never compose melodies in code.
12. **Cut sparkle, keep meaning.** If scope must shrink, reward effects go first;
    the walkable history (benches, memories, reflection corner) stays.

---

## Tech stack

- **Vanilla TypeScript + HTML5 Canvas.** Decided Phase 1: plain Canvas 2D handled tile
  drawing, A* wandering, and tap-to-move with no friction — Phaser's overhead (scene
  graph, physics we don't need) isn't earning its keep for one static-camera scene.
  Revisit only if cross-chunk camera panning gets genuinely painful. No React.
- **Vite** for dev/build. Deploy target: **GitHub Pages** (private data never committed).
- **Tone.js** for sound effects. One CC0 ambient audio loop for music.
- **localStorage** for saves + manual/auto JSON export-import.
- Zero backend. Zero accounts. Everything local.

## Assets

- **Pack: Kenney "Tiny Town" (1.1, CC0)**, confirmed in Phase 1 — 132 tiles (16×16, 12×11
  sheet), packed into `public/tiles/tinytown.png` from the individually-shipped tile PNGs.
  Covers grass/dirt terrain, 5 tree/pine variants, bushes, mushrooms, stone/brick/wood
  walls, doors, windows, a watchtower structure, fences, a well, bench, table, signpost,
  stone floor/arches, tool & treasure decor, and one top-down character sprite (used as
  the wanderer). No gap found yet that needs the LPC fallback.
- **Phase 1 tile legend — done.** `src/tiles.ts` maps every sprite used so far to a name;
  **no code outside that file references raw sprite indices.** Extend it (don't bypass
  it) if a future phase needs a tile that isn't mapped yet.
- Japanese elements (torii, pagoda roofs, onsen): recolor/compose pack tiles, or accept
  "cozy village with zen atmosphere" — the palette, light, mist, and sound carry Japan.

## Visual direction

Dusk-lit ink-wash village: quiet, spare, warm lights against cool air.

Palette (atmosphere tints and UI — the tile pack keeps its own colors underneath):
- `sumi` #2B2E3A — ink night, UI text on light
- `mist` #C9D4D2 — fog overlays, dividers
- `matcha` #7A9E7E — parks, growth accents
- `sakura` #E8B4C8 — petals, rare celebration accents
- `lantern` #E8A84C — warm window/lantern glow, primary action color
- `washi` #F2EFE6 — panel backgrounds

UI typography: one quiet humanist sans for everything (e.g. system stack or a single
webfont); pixel font ONLY for tiny in-world labels. UI is minimal: the world is the
interface. Signature element: the **day/night sky gradient + lantern glow** — spend
polish there, keep panels plain. Respect `prefers-reduced-motion`.

## Data model (v1)

```ts
Save = {
  v: 1,
  companies: Company[],   // id, name, size: 'corporate'|'startup',
                          // status: 'applied'|'interview'|'offer'|'closed'|'ghosted',
                          // via: 'cold'|'referral'|'network', excitement: 1-3,
                          // remote: bool, role?, link?, notes?, dates: {applied, updated}
  lifeEvents: LifeEvent[],// id, kind: 'meal'|'rest'|'trip', note?, date
  reflections: Entry[],   // id, date, oneLine
  meta: { streakLamps: number, lastOpened: date, settings: Settings }
}
```

`migrate(save)` runs on every load. World layout is **derived deterministically** from
this data (seeded by ids) — the save never stores tile positions.

## World rules (data → world)

- **Corporate applied** → building foundation on an empty lot. **Startup applied** → seedling in a garden bed.
- **Interview** → half-built / budding. **Offer** → completed lit tower / full bloom (rises dramatically above the green).
- **Closed (rejection)** → the lot becomes parkland: trees, flowers, ponds. The city gets greener.
- **Ghosted** → glowing construction site at dusk — still alive, still yours.
- **Referral/network** → a path/bridge connects the lot toward the town center.
- **Excitement 3** → the lot sits on a hill / glows warmer.
- **Remote** → small floating sky-island variant (stretch goal; plain lot until then).
- **Meal** → tea house (steam). **Deliberate rest day** → onsen. **Trip** → hilltop viewpoint / dock at the map edge.
- **Milestones** (10/25/50/100 applications, streaks) → unique landmarks: koi in the pond
  every 10 apps, torii gates at 25/50/100, lanterns light along the path per active day
  (they dim gently when a day is missed — never break, never reset).
- **Fog of war:** new chunks unlock every N applications (start N=3). Locked chunks show
  as soft mist with silhouettes; a bamboo gate marks the edge. Inaction leaves the world
  foggy — it never shrinks it.
- **Comeback:** if `lastOpened` > 7 days ago, the wanderer waves on load. That's all. No summary of missed days.

## World architecture — prefab chunks

- Chunk = 12×12 tile template (2D array of tile names + tagged slots).
- **Base pattern (confirmed after Phase 2):** a crossroads — one path column and one path
  row crossing near the center — that exits all four edges. This is what makes cross-chunk
  paths line up in Phase 3 regardless of which direction the town grows, and it carves the
  12×12 into four quadrants that each read as their own small garden room instead of one
  scattered field. Every template below is this crossroads with a different quadrant theme.
- **3–4 templates:** `garden`, `street`, `pond`, `hill`. Each has `lot` slots (companies),
  `bed` slots (plants), `decor` slots, and `sanctuary` slots (tea house/onsen/viewpoint).
- Variation per stamp: rotation/mirror (seeded), seeded decor fill (tree/rock/flowers/empty),
  paths and streams that continue across chunk borders (the #1 anti-repetition trick).
- Landmarks are unique, hand-placed anchors that break the pattern.
- Companies are NEVER baked into templates — data fills slots at render time.

## Atmosphere layer (all code, all cheap)

- Day/night: sky gradient + world color tint synced to real clock (manual override in settings).
- Weather: occasional gentle rain; seasonal tint (sakura particles in spring, warm leaves in
  autumn, snow caps in winter).
- Particles: drifting petals/leaves, capped at ~60; window/lantern glow at night.
- Pause the render loop when `document.hidden`. Offer "calm mode" (no particles, static light).

## Sound

- Entry: a "step into the garden" button starts audio (browser autoplay rules) and doubles
  as the load screen.
- Tone.js one-shots: soft chime (log application), water drop (status change), bamboo
  shishi-odoshi clack (rare, random), koi splash (milestone).
- Ambient: one CC0 loop (find on freesound.org/OpenGameArt: "zen garden ambience").
- Settings: master mute, music volume, effects volume — separately.

## Screens

1. **The world** (default): canvas, wanderer, tap-to-move, tap a building/plant → memory
   card (role, date, one thing learned). Benches let the wanderer sit; nearby memory shows.
2. **Quick-add** (floating button, always visible): name + [Corporate|Startup] + Add.
   A "+" beside it for life events: [Meal|Rest|Trip].
3. **List view** (tab): plain sortable table — company, role, status, via, date, link,
   notes. This replaces the owner's spreadsheet entirely. CSV import (name, role, date,
   status) for migrating existing data.
4. **Reflection corner** (in-world rock garden): one line per day, raked into the sand.
5. **Settings panel** (one small sheet): sound toggles, calm mode, reduced motion,
   manual/clock time, export JSON, import JSON, N-per-chunk unlock rate.

## Build phases (one phase per Claude Code session)

- **Phase 0** — repo, Vite, deploy pipeline to GitHub Pages, empty canvas, save/load with
  `v` + `migrate()`. Ship the ugly green rectangle.
- **Phase 1** — spritesheet legend (`tiles.ts`), render one hand-designed `garden` chunk,
  wanderer walking with tap-to-move. **Screenshot review before closing the session.**
- **Phase 2** — quick-add + data→world mapping (lots fill, statuses transform),
  list view tab. From this session on, the owner starts logging real applications.
- **Phase 3** — chunk stamping + fog unlock + cross-chunk paths + first landmarks.
- **Phase 4** — atmosphere: day/night, particles, calm mode; entry button + Tone.js
  effects + ambient loop.
- **Phase 5** — life events (tea house/onsen/viewpoint), benches & memory cards,
  reflection corner, CSV import, comeback wave.
- **Backlog (add ONE whenever the app feels like wallpaper — never all at once):**
  fox visitor, fireworks at 50 apps, winter festival, sky-island remotes, seasonal koi
  colors, train that crosses the town at milestone 100.

## Claude Code working agreement

- Read this file at the start of every session. One phase per session. `/clear` between phases.
- Never describe a visual bug in words when a screenshot can be pasted — run the dev
  server and iterate against screenshots.
- Prefer boring solutions. If a feature tempts complexity (wanderer AI, pathfinding,
  procedural music), re-read the Constitution.
- After each phase: commit, deploy, and the owner tests on their real phone before
  the session ends.

## Session log

- **Phase 0** (2026-07-03): Vite + vanilla TS scaffold, GitHub Pages deploy workflow,
  empty canvas rendering an ugly green rectangle, versioned save/load (`v: 1` +
  `migrate()` chain) wired to localStorage with a manual export/import stub. Tech
  stack decision (vanilla Canvas vs Phaser) deferred to Phase 1 as planned.
- **Phase 1** (2026-07-03): Kenney "Tiny Town" pack confirmed and packed into a single
  sheet; `src/tiles.ts` legend built from a numbered-grid screenshot review. Added
  `src/chunk.ts` (12×12 chunk type, hand-authored `garden` template parsed from ASCII
  ground/decor maps, tagged `lot`/`bed`/`decor`/`sanctuary` slots per the architecture
  doc even though nothing fills them yet), `src/render.ts` (sheet loading, tile/ground/
  decor drawing with painter's-algorithm row sorting), and `src/wanderer.ts` (A*
  pathfinding on the 12×12 grid, idle-pause-random-walk loop, tap-to-move that
  interrupts idling). Confirmed vanilla Canvas is enough — no Phaser needed. Verified
  on a 430px mobile viewport: garden renders, wanderer walks on its own and responds to
  taps. Known rough edges for next pass: tree canopy shapes read a little busy at small
  scale, and the path could be more visually distinct from the gravel-patch tile.
- **Post-Phase 1 patch** (2026-07-03): added an on-screen D-pad (four arrow buttons
  below the canvas) for one-tile-step movement, alongside tap-to-move rather than
  replacing it. Fixed a real bug this surfaced: `body { overflow: hidden; height: 100% }`
  clipped the D-pad off-screen on phones where the visible viewport is shorter than
  `window.innerHeight` reports — switched to `min-height: 100dvh` with natural page
  scroll as a fallback, and canvas sizing now measures the D-pad's real height instead
  of a guessed constant.
- **Phase 2** (2026-07-03): quick-add (name + Corporate/Startup, one tap to commit) and
  a World/List tab switcher. `src/companies.ts` maps company data to world sprites —
  corporate lots grow foundation → half-built → completed tower across
  applied/interview/offer; startup beds grow seedling → budding → full bloom; `closed`
  (rejection) always swaps to parkland (a tree/bush/mushroom picked deterministically
  by id) regardless of prior stage; `ghosted` freezes at the interview/budding stage.
  Placement is deterministic (sorted by `dates.applied`, not stored positions) and
  reuses existing `tiles.ts` names — no new sprites needed. `chunk.ts` gained real
  `lot`/`bed` slot coordinates (6 + 4, chosen from open cells in the Phase 1 garden) and
  `DecorPlacement` now accepts either a static named `kind` or a raw dynamic `sprite`,
  so company buildings participate in pathfinding/occlusion the same way hand-placed
  decor does. `src/listview.ts` is a plain sortable table (click a header to sort) with
  inline-editable status/via/role/link/notes — edits save and re-render the world
  immediately. Caught and fixed a CSS specificity bug where `#world-view.hidden` lost to
  `#world-view`'s own ID rule. Only 10 lot/bed slots exist in this one chunk — Phase 3's
  chunk stamping is what gives room to grow; companies beyond capacity stay fully in the
  data and list view, just without a lot yet (nothing is ever lost, per the
  Constitution). Life-event quick-add is intentionally deferred to Phase 5, where its
  world rendering (tea house/onsen/viewpoint) ships alongside it instead of half-wired.
- **Post-Phase 2 patch** (2026-07-03): redesigned the garden chunk around a crossroads
  (path column + path row meeting near center, exiting all four edges) after reviewing
  layout sketches together — confirmed as the base pattern for every future chunk
  template, not a one-off. Replaced the old organic Z-bend path and scattered decor with
  four quadrant "rooms" (NW/NE/SW/SE), each holding 1-2 lot/bed slots plus its own
  trees/accents; well+bench sanctuary moved to the NE quadrant. Same tile names, same
  slot count (6 lot + 4 bed) — only the arrangement changed, so `companies.ts` needed no
  changes. Documented the decision in the World architecture section above.
- **Phase 3** (2026-07-03): chunk stamping, fog unlock, cross-chunk walking, first
  landmark. `src/world.ts` holds a `World` class keyed by `{cx,cy}` chunk coordinates;
  chunks unlock in a deterministic outward spiral (`spiralCoords`) at a rate of
  `settings.chunkUnlockRate` applications per chunk (default 3), 1 + floor(total/rate).
  The crossroads position (col 5 / row 6) is now a hard invariant — every stamped chunk
  puts it in exactly the same spot — which is what makes cross-chunk paths line up
  trivially, no rotation/mirror math needed. `chunk.ts`'s new `generateGardenChunk(id,
  seed)` uses a seeded PRNG (`src/rng.ts`, mulberry32 keyed by a hash of the chunk
  coordinate) to vary grass freckling, border tree species, and sparse mushroom/vine
  accents per stamp — same lot/bed slot positions as home every time, so
  `companies.ts`'s new `refreshWorldDecor` can fill slots across *all* unlocked chunks
  in unlock order (home fills first, then overflow spills into the next chunk),
  fulfilling the promise from the Phase 2 log. The wanderer's own pathing never crosses
  chunk boundaries (per the Constitution, he stays simple) — instead, the single path
  tile at each of the 4 edges doubles as a gate: tapping it switches which chunk is
  displayed if the neighbor is unlocked, or is just a normal walkable tile if not.
  Locked neighbors render as a fence gate under a translucent mist tint at that edge
  tile; the gate upgrades to a stone arch (torii-ish) once total applications hit 25,
  the one milestone landmark shipped this phase. A quiet status line ("N gardens
  explored · N more applications to unlock the next") sits under the tabs.
  **Scope cuts, noted deliberately rather than silently:** no `street`/`pond`/`hill`
  templates yet (only `garden`, stamped repeatedly with seeded variety) — pond
  especially needs water tiles this pack doesn't have; koi-pond and the 50/100-app
  landmark tiers are deferred alongside it. No literal chunk rotation/mirroring — fixed
  crossroads position was simpler and safer than transform math for the same
  anti-repetition goal. No neighbor-chunk "peek" at the screen edges — locked/unlocked
  is communicated by the gate+mist at the boundary tile, not a rendered preview of what's
  beyond. All reasonable follow-ups, not forgotten, just cut for this session.
  Also fixed a real latent bug while wiring up precise gate taps: `resize()` forced a
  minimum canvas scale that could exceed the actual container width, and since only
  `max-width:100%` (not height) constrained it, the canvas was silently squished
  horizontally-only on narrower phones — throwing off tile art proportions and, more
  importantly, tap-to-tile coordinate math. Fixed by measuring the real available width
  instead of guessing, and dropping the artificial scale-2 floor to scale-1 (the D-pad
  remains the precise fallback on phones too narrow for scale-2).
