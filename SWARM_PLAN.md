# AFTERGLOW 3.0 · 子午异环 (MERIDIAN ANOMALY METROPOLIS) — Swarm Architecture & Interface Contract

## 1. Creative Vision & Design Mandate
We are performing a **generation-leap overhaul** of `d:\items\try\afterglow.html` into a true **《异环》(Neverness to Everness / NTE) × GTA** supernatural urban open-world action-driving RPG:
1. **ALL 3D Models Rebuilt from Scratch (`part3_models_3d.js`)**:
   - **11-Part Hierarchical Articulated Anime Esper Rigs + Held 3D Weapons** (`torso`, `head`, `thigh`, `calf`, `upperArm`, `foreArm`, `weapon`, `acc`) for **零 ZERO** (Chrono-Caster Cyber-Revolver & layered trenchcoat), **凛 RIN** (Crimson Plasma Odachi Katana + hip scabbard & cat-ear headphones), and **澈 CHE** (Tidal Cryo-Astrolabe Spear + twin floating prism drones).
   - **7 Multi-Part High-Aesthetic Vehicles + Independent Spinning & Steering 3D Alloy Wheels (`vehicleWheelMesh`)**: `sedan` (Meridian S4), `taxi` (Neo-Tokyo Cyber-Cab), `moto` (Gale RZ-9 Superbike, 2 wheels), `sport` (Novus ST-79 Widebody JDM Coupe), `super` (Regalia Phantom V12 Hypercar with visible glowing mid-engine bay), `offroad` (TerraX Titan 4x4 Tactical SUV), `police` (Metro Interceptor), plus **`helicopterMesh()`** (5★ Tactical Pursuit Chopper with rotor & searchlight!).
   - **4 Sculpted 3D SCP / NTE Bizarre Urban Anomaly Enemies + World Boss**:
     - `mimic`: **暴走拟态贩卖机 (SCP Vending/Arcade Mimic)** — cracked neon vending cabinet with glowing cyclops CRT screen & 4 mechanical spider legs.
     - `stalker`: **影蚀裂隙猎犬 (Abyssal Rift Hound)** — angular obsidian predator beast with glowing crimson rib-core & twin tail blades.
     - `archon`: **逆时浮空执政官 (Chrono Seraph)** — levitating porcelain-and-gold clockwork apparition with halo crown & 4 floating blade pinions.
     - `boss`: **永夜钟楼巨像 (Eclipse Colossus World Boss)** — towering 8-meter multi-horned urban Titan with fractured clockface chest core, floating shoulder monoliths & abyssal greatsword.
   - **3D Playable Urban Geometry**: Neon chevron **Stunt Jump Ramps (`stuntRampMesh`)**, overhead illuminated **Neo-Tokyo Skybridges**, **Meridian Penthouse & 4-Turntable Supercar Showroom Plaza**, **Rideable Sky-Tram Stations**, and **120 Destructible Street Props (`destructPropMesh`)**!

2. **5 Interlocking NTE × GTA Gameplay Pillars (`part5_gameplay_main.js`)**:
   - **Pillar A — NTE 3D Vertical Traversal**:
     - **重力行走 (Gravity Wall-Running)**: Sprint or jump against any skyscraper collider -> magnetic cyan gravity boots lock onto the vertical wall (`G.player.wallRunning = true`, `G.player.wallNormal = [nx, nz]`)! Run straight UP 90m skyscrapers or along glass facades with 90° tilted character pose & cyan gravity ripples, wall-kick leap (`Space`) across streets, and **stand/walk/fight on any skyscraper rooftop** (`p.y = c.h`) to collect **12 Rooftop Esper Caches (`ROOFTOP_CACHES`)**!
     - **异能折跃钩锁 (Esper Phase Grapple, `[C]`)**: Auto-targets rooftop ledges, skybridges, Sky-Trams, Ferris wheel, or enemies in view (`< 52m`), fires a glowing plasma tether line, and zip-launches the player through the air! Pressing `LMB` mid-air performs a **Plunge Slam (`下落重击`)**!
     - **可乘坐环城空轨 (Rideable Elevated Sky-Tram)**: Press `[E]` at tram stations or mid-grapple near a tram to board (`G.ridingTram`), enjoy panoramic skyline rides, and jump off onto any district!
   - **Pillar B — 3D Stunt Driving, Destructible Props & Rival Street Racing**:
     - Full 3D vehicle physics `(x, y, z, vx, vy, vz, pitch, roll, wheelSpin, steerVisual)` querying `groundHeightAt(x, z)`.
     - **10 Neon Stunt Jump Ramps (`STUNT_RAMPS`)**: Launch 15m airborne at high speed -> **Cinematic Stunt Slow-Mo**, airtime & distance telemetry (`#stunt-banner`), and cash rewards!
     - **120 Physical Destructible Street Props**: Smash bollards, neon cones & crates flying with physics impulses (`+₣ 15` Chaos Combo + NOS refill)!
     - **Head-to-Head 3-AI Rival Street Races**: Race against 3 AI tuner rivals (`绯刃 RX`, `夜枭 V12`, `疾风 RZ`) across 10 checkpoints with real live race position (`1st / 4`)!
     - **1★–5★ Police Escalation**: Patrol Interceptors (1–2★), Avenue Roadblock Barricades + TerraX Enforcers (3–4★), and **5★ Overhead Police Helicopter** sweeping a volumetric searchlight beam (`mode = 4`)!
   - **Pillar C — Combat 2.0, Tri-Esper Reactions & Reality-Shifting Anomaly Domains**:
     - **Target Lock-On (`[Z]` / Middle-Click)**, **45ms Hitstop**, **Style Combo Rank (`D -> C -> B -> A -> S -> SS -> SSS · 异环超载`)**, **White Stagger/Break Bar (`韧性条`)**, and **Golden-Ring Perfect Parry (`弹刀振刀`)** + **Perfect Dodge Bullet-Time**!
     - **3 Distinct Tri-Esper Elemental Reactions (`REACTION_MATRIX`)**:
       - `light + plasma` -> **「超载裂变 Overdrive Fission」** (violent gold-magenta AoE blast + upward launch)
       - `light + cryo` -> **「棱镜折射 Prism Shatter」** (fires 4 homing refracted laser beams)
       - `plasma + cryo` -> **「熵灭坍缩 Entropy Vortex」** (singularity pull vortex + defense shred)
     - **异象领域 (Anomaly Domain Reality Shift) & Eclipse Colossus World Boss**: Entering an active Anomaly Rift or starting the Boss Commission smoothly warps `state.domainAmt -> 1.0` (fractured crimson-violet SCP sky, domain grid ground pulse) and spawns waves of Mimics/Stalkers/Archons or the **2-Phase Eclipse Colossus Boss** (`#boss-hud`)!
   - **Pillar D — NTE "都市大亨" Business Empire & Penthouse Supercar Showroom**:
     - Buy & upgrade **4 City Businesses (`BUSINESS_DEFS`)** (`余晖堂黑胶咖啡`, `新越改装工坊`, `港湾霓虹竞速会`, `子午空轨特快`) from Smartphone `都市产业` tab or Eibon Cafe, earning passive `₣` income every 15s!
     - Purchase the **子午湾顶层豪宅与私人超跑展厅 (`PROPERTIES.penthouse`, `₣ 2,400`)** at `[-12, 189]`: physically displays up to 4 of the player's owned custom-painted vehicles on glowing rotating glass turntables overlooking the harbour!

---

## 2. Non-Overlapping 5-File Modular Build Pipeline
All 5 parallel workers write **ONLY** to their assigned file in `d:\items\try\src\`. `d:\items\try\src\build_afterglow.js` concatenates them in exact order `1 -> 2 -> 3 -> 4 -> 5` into standalone `d:\items\try\afterglow.html`:

| Worker Name | File Owned | Scope |
|---|---|---|
| `ui-hud` | `d:\items\try\src\part1_head_ui.html` | `<!doctype html>` through `<head>` CSS, full `<body>` HTML DOM, opening `<script>\n(() => {\n'use strict';\n` + `window.__errors` + `installAssetFallbacks()` |
| `engine-vfx` | `d:\items\try\src\part2_core_shaders.js` | Utils (`$`, math, `m4*`, `project`, RNG), ALL Section 2 World & Gameplay Data Constants, WebGL2 `gl`/`P`/`TARGETS`/`ENV`, all GLSL 300 ES Shaders, `initGL()`, `initFullscreen()`, `rebuildTargets()` |
| `art-3d` | `d:\items\try\src\part3_models_3d.js` | `C` material palette, `MB` procedural 3D geometry builder, ALL rebuilt 3D mesh functions (7 vehicles + spinning wheel + chopper, 3×8-part hero rigs + weapons, 4 SCP enemies/boss, stunt ramp, destructible prop, tram, wheel, lamp, tree, disc, rift portal) |
| `world-city` | `d:\items\try\src\part4_city_render.js` | City geometry & colliders, `groundHeightAt(x, z)`, `groundSlopeAt`, `findWallClimbHit`, Penthouse 4-turntable showroom plaza, shops, billboards/signs, `R` VAO setup (`initResources`), `lights`/`state`, 11-part `characterPose()`, `updateVehicleVisuals()`, `renderScene()` |
| `gameplay` | `d:\items\try\src\part5_gameplay_main.js` | `G` game state, Save v3, HUD/Map/Phone/Shop UI controllers, Web Audio + 3 FM Synth Radio + Parry/Engine/Drift/Siren, Gravity Wall-Run + Grapple + Sky-Tram + 3D Stunt Driving + Rival Races + 5★ Police Chopper + Combat 2.0 + Boss + Tycoon, Input bindings, `boot()`, `window.__afterglow`, closing `})();\n</script>\n</body>\n</html>` |
| `integrator` | `d:\items\try\afterglow.html` + `DESIGN.md` | Runs `build_afterglow.js` & `verify_runtime.js`, fixes any cross-part symbol/shader/DOM mismatches in `src/part1..5`, rebuilds `afterglow.html`, updates `DESIGN.md` |

---

## 3. Exact Shared Contracts (MUST FOLLOW VERBATIM!)

### 3.1 HTML DOM IDs Contract (`part1_head_ui.html` <-> `part5_gameplay_main.js`)
`part1_head_ui.html` MUST provide all of these exact element `id`s (and classes):
- Root & Canvas: `app`, `view`, `ui`, `hud`, `boot`, `boot-msg`, `boot-fill`, `fatal`, `photo-bar`
- Top-Left HUD: `hud-district-en`, `hud-district-cn`, `hud-clock`, `hud-money`, `hud-income` (e.g. `+₣0/m`), `hud-heat` (contains five `<i>★</i>` children), `bar-hp`, `bar-res`, `hud-timer`, `objective-k`, `objective-text`, `target-line`, `target-name`, `target-dist`, `stats-line`
- Top-Center Boss / Elite HUD: `boss-hud` (toggled with `.on`), `boss-name`, `boss-sub`, `boss-hp` (`<i>` fill), `boss-stagger` (`<i>` white break bar fill), `boss-elem` (primed element badge)
- Top-Center & Top-Right: `compass` (`<canvas>`), `btn-speed-dn`, `hud-speed`, `btn-speed-up`, `btn-radio`, `hud-radio-short`, `btn-phone`, `btn-fly`, `btn-map`, `btn-pause`
- Right Side Combo & Squad:
  - `combo-hud` (toggled with `.on`): `combo-rank` (`D`/`C`/`B`/`A`/`S`/`SS`/`SSS`), `combo-hits` (`12 HITS`), `combo-react` (`✦ 超载裂变`)
  - `squad-hud`: 3 `.sq-card` buttons with `data-hero="zero"`, `data-hero="rin"`, `data-hero="che"` (each having `<img data-portrait="zero|rin|che" src="assets/hero_zero.jpg">` etc., `.sq-syn` reaction hint)
- Center Overlays: `crosshair`, `lock-reticle` (toggled `.on`, positioned via `style.transform`), `grapple-hint` (toggled `.on`, positioned in screen space showing `[C] 折跃`), `enemy-bars` (container for floating enemy HP/stagger bars), `float-layer`, `markers`, `stunt-banner` (toggled `.on`, `#stunt-title`, `#stunt-sub`), `prompt` (`#prompt-key`, `#prompt-text`), `echo-card` (`#echo-index`, `#echo-title`, `#echo-text`), `loc-banner` (`#loc-title`, `#loc-sub`), `notice`, `lock-hint`
- Bottom Action Dock & Driving Speedometer:
  - `esper-dock`: buttons with `data-act="atk"`, `data-act="dash"` (`#cd-dash`), `data-act="skill"` (`#cd-q`, `#lbl-skill`), `data-act="ult"` (`#slot-ult`, `#cd-r`, `#lbl-ult`), `data-act="grapple"` (`#cd-grapple`), `data-act="summon"`, `data-act="car"`
  - `drive-hud` (toggled `.on`): `drv-drift`, `drv-kmh`, `drv-gear`, `drv-name`, `drv-radio`, `drv-rpm`, `drv-nos`, `drv-pos` (race rank badge e.g. `POS 1/4`, toggled `.on`)
  - Minimap & Hints: `minimap` (`<canvas>`), `mini-label`, `hints`
- Touch Controls (`#touch`): `stickzone`, `stick-base`, `stick-knob`, `t-car`, `t-atk`, `t-skill`, `t-grapple`, `t-fly`, `t-sprint`, `t-jump`, `t-listen`
- Meridian OS Smartphone (`#phone`, toggled `.open`):
  - `ph-clock`, `ph-close`, `ph-money`, `.ph-tab` buttons with `data-ptab="garage" | "jobs" | "tycoon" | "env" | "gear"`, `ph-body`
- Interactive Shop & Penthouse Modal (`#shop-screen`, toggled `.open`):
  - `shop-banner`, `shop-img`, `shop-en`, `shop-title`, `shop-quote`, `shop-money`, `shop-close`, `shop-content`
- Screens & Settings Sheet:
  - Title (`#title`): `btn-continue`, `btn-new`, `btn-title-settings`, `btn-title-controls`, `title-save`
  - Pause (`#pause`): `btn-resume`, `btn-pause-map`, `btn-pause-settings`, `btn-pause-controls`, `btn-restart`, `btn-title`
  - Field Notes (`#fieldnotes`): `notes-sub`, `notes-close`, `bigmap` (`<canvas>`), `notes-stats`, `echo-list`
  - Ending (`#ending`): `ending-text`, `ending-stats`, `ending-seal-word`, `ending-seal-note`, `btn-ending-continue`, `btn-ending-title`
  - Sheet (`#sheet`): `.sheet-veil`, `.tab` (`data-tab="settings"|"controls"`), `sheet-close`, `.sheet-body` (`data-pane="settings"|"controls"`), `q-buttons` (`data-q="auto"|"low"|"mid"|"high"`), `s-sens`, `o-sens`, `s-speed`, `o-speed`, `btn-invert`, `s-vol`, `o-vol`, `s-fov`, `o-fov`, `btn-fullscreen`
- Asset Fallback Function in `part1_head_ui.html`:
  - Define `function makeFallbackDataURL(kind)` and `function installAssetFallbacks()` inside the opening `<script>` block so every `<img>` (`hero_zero`, `hero_rin`, `hero_che`, `npc_siye`, `keyart_drift`, `keyart_shop`) attaches an `onerror` listener generating a crisp procedural Canvas2D anime-cyber portrait/keyart if the external `.jpg` is missing.

### 3.2 Utilities, World Data & Shaders Contract (`part2_core_shaders.js`)
Must define in closure scope:
- **Utilities**: `$`, `clamp`, `lerp`, `smoothstep`, `TAU`, `pad2`, `fmtTime`, `fmtDist`, `lerpAngle`, `nextFrame`, `sleep`, `mulberry32`, `rr`, `ri`, `pick`, `shuffled`, `hex`, `vmul`, `vmix`, `m4id`, `m4mul`, `m4chain`, `m4T`, `m4S`, `m4RY`, `m4RX`, `m4RZ`, `m4perspective`, `m4lookAt`, `project`.
- **City & World Data**:
  - `DISTRICTS`, `DISTRICT_KEYS`, `BLOCK_ROWS`, `TYPE_TO_DISTRICT`, `const TYPE_DIST = TYPE_TO_DISTRICT;`, `CENTERS = [-155, -93, -31, 31, 93, 155]`, `ROADS = [-186, -124, -62, 0, 62, 124, 186]`, `CITY`, `SPECIAL`, `ECHOES`, `ORDINARY_ECHOES`, `FINAL_ECHO`, `SHARD_POSITIONS`, `ROOFTOP_CACHES` (12 `[x, y, z, label]` rooftop rewards, or populated during `generateWorld()`!), `SIGN_H`, `SIGN_V`, `SIGN_TINTS`, `DISTRICT_PALETTES`.
  - `QUALITY_PROFILES` (`low`, `mid`, `high`), `DEFAULT_SETTINGS`, `SAVE_KEY = 'afterglow-save-v3'`, `LEGACY_SAVE_KEYS = ['afterglow-save-v2', 'afterglow-save-v1']`, `SETTINGS_KEY = 'afterglow-settings-v1'`, `SPAWN = { x: 36, z: -22, yaw: Math.PI / 2, pitch: 0.2 }`.
  - `SQUAD_DEFS` (`zero`, `rin`, `che` with `id, key, cn, en, title, elem, elemKey, color, hex, portrait, atkRange, atkDmg, skillCd, skillName, ultName, weaponCn, desc`).
  - `REACTION_MATRIX`: helper `getEsperReaction(elemA, elemB)` returning `{ id: 'fission'|'prism'|'vortex', cn: '超载裂变'|'棱镜折射'|'熵灭坍缩', mult: 1.75, color: [...] }`.
  - `ARC_DISCS` (6 discs: `chronos`, `crimson`, `overdrive`, `phantom`, `gravity`, `tycoon`).
  - `BUSINESS_DEFS` (4 upgradeable businesses: `{ id: 'cafe_biz'|'garage_biz'|'club_biz'|'tram_biz', cn, desc, baseCost, baseIncome, maxLv: 5 }`).
  - `PROPERTIES` (`{ penthouse: { id: 'penthouse', cn: '子午湾顶层豪宅 & 私人超跑展厅', price: 2400, pos: [-12, 189], desc: '...' } }`).
  - `VEHICLE_DEFS`: keys `'sedan'`, `'taxi'`, `'moto'`, `'sport'`, `'super'`, `'offroad'`, `'police'`. Every entry MUST include:
    `{ id, cn, en, price, maxSpd, revSpd, accel, brake, steer, grip, driftGrip, mass, halfW, halfL, glow, wheelTrack, wheelZf, wheelZr, wheelR, twoWheel: (id === 'moto') }`.
  - `PAINT_PRESETS` (8 colors), `SHOPS` (`cafe` at `[-48.0, -7.2]`, `garage` at `[50.5, -22.5]`, `race` at `[31.0, 186.0]`, `penthouse` at `[-12.0, 189.0]`).
  - `STUNT_RAMPS`: array of 10 ramps `{ id, cn, x, z, yaw, w: 5.4, len: 11.5, h: 3.1 }` placed strictly on wide avenues/harbour promenade/plazas clear of buildings! (Note: `yaw` follows game convention where forward ascent direction is `fx = -Math.sin(yaw), fz = -Math.cos(yaw)`!).
  - `ANOMALY_ZONES` (6 zones, each specifying `archetypes: ['mimic','stalker',...]`, `pos`, `reward`, `level`, `color`) + `BOSS_ARENA = { id: 'boss_eclipse', cn: '永夜钟楼巨像 · 异象领主', pos: [31, 206], reward: 2800, color: [1.0, 0.26, 0.52] }`.
  - `RACE_CHECKPOINTS` (10 `[x, z]` avenue checkpoints).
  - `WEATHER_PRESETS` (`afterglow`, `rain`, `abyss`, `domain`).
- **WebGL2 Core & Shaders**:
  - `MAXL = 24`, `canvas = $('view')`, `let gl = null`, `const P = {}`, `const TARGETS = {}`, `let samples = 0`, `let hdrEnabled = false`, `let glDebugInfo = ''`, `const ENV = {...}`.
  - `initGL()`, `initFullscreen()`, `rebuildTargets()`, `fsVAO`.
  - Programs compiled into `P`:
    - `P.ground`, `P.water`, `P.building`, `P.lit`, `P.litInst`, `P.billboard`, `P.sky`, `P.sign`, `P.halo`, `P.ring`, `P.beam`, `P.shard`, `P.mote`, `P.rain`, `P.fx`, `P.shadow`, `P.down`, `P.up`, `P.streak`, `P.composite`, `P.final`.
    - `P.composite` uniforms: `uScene`, `uBloom`, `uStreak`, `uBloomStr`, `uStreakStr`, `uSpeedFx`, `uResonanceFx`, `uResonanceCol`, `uDomainFx`.
    - `P.sky` & `P.ground` include `uDomainAmt` (`float 0..1`) and `P.ground` includes `uDomainCenter` (`vec2`), `uWetBoost`, `uRainAmt`.
    - `P.building` includes `uWallRunPos` (`vec3`) and `uWallRunAmt` (`float`) for glowing cyan gravity-grid ripple around wall-running player!
    - `P.fx` supports `iParam.y` modes `0` (orb/smoke), `1` (horizontal crescent slash / shockwave / gravity ring), `2` (directional bolt / grapple tether / laser / nitro flame), `3` (vertical holographic race/portal arch), `4` (vertical volumetric searchlight cone / boss pillar!).

### 3.3 Rebuilt 3D Procedural Models Contract (`part3_models_3d.js`)
Must define:
- `C` material color palette + `class MB` (building `{ pos: Float32Array, norm: Float32Array, col: Float32Array, emis: Float32Array, idx: Uint32Array }`).
  - `MB` MUST include `addTri`, `addQuad`, `addBox`, `addBevelBox`, `addFilletBox`, `addFrustum`, `addCylinder`, `addTube`, `addSweptTube`, `addLathe`, `addLoft`, `addTorus`, `addSphere`, `addOcta`, `addBlade`, `merge(otherMB, mat4)`.
- **Exact Mesh Generator Functions exported in closure scope**:
  - `unitBoxMesh()` — for `R.buildings` (`aPos` in `[-0.5..0.5] x [0..1] x [-0.5..0.5]`, `aNormal`).
  - **Vehicles (Chassis WITHOUT wheels, nose facing `-Z`, tail `+Z`, ground `y=0`, + separate `vehicleWheelMesh()`)**:
    - `vehicleWheelMesh()` — 1 unit radius (`rad = 1.0`, width `0.56` centered at origin along X axis) multi-spoke deep-dish sport rim + tire tread + ventilated brake rotor & crimson caliper, scaled by `def.wheelR` per instance!
    - `sedanChassisMesh()`
    - `taxiChassisMesh()`
    - `motoChassisMesh()`
    - `sportChassisMesh()`
    - `superChassisMesh()`
    - `offroadChassisMesh()`
    - `policeChassisMesh()`
    - `helicopterMesh()` — 5★ police pursuit helicopter (body + skids + tail + rotor blades + glowing belly searchlight lens).
  - **11-Part Articulated Esper Hero Rigs**:
    - `buildHeroRigMeshes(heroId)` (`heroId` in `'zero' | 'rin' | 'che'`) returning:
      `{ torso, head, thigh, calf, upperArm, foreArm, weapon, acc }` (each is a built mesh data object `{ pos, norm, col, emis, idx }`):
      - Joint pivot conventions so `characterPose()` works identically across all 3 heroes:
        - `torso`: origin `(0, 0, 0)` at waist/hips (`y = 0` at hip line ~`0.92m` above ground; extends from `y = -0.18` coat hem/pelvis up to `y = +0.56` neck base).
        - `head`: origin `(0, 0, 0)` at neck pivot (extends `y = 0..0.34`, faces `-Z` forward, with anime eyes on `-Z` face and sculpted hair/headphones/ears!).
        - `thigh`: origin `(0, 0, 0)` at hip socket, hangs DOWN along `-Y` to knee at `y = -0.44`.
        - `calf`: origin `(0, 0, 0)` at knee joint, hangs DOWN along `-Y` to boot sole at `y = -0.48` (total leg length `0.92m`!).
        - `upperArm`: origin `(0, 0, 0)` at shoulder socket, hangs DOWN along `-Y` to elbow at `y = -0.30`.
        - `foreArm`: origin `(0, 0, 0)` at elbow joint, hangs DOWN along `-Y` to hand grip at `y = -0.28`.
        - `weapon`: origin `(0, 0, 0)` at hand grip, extends forward along `-Z` / `+Y` (`Chrono-Caster` revolver for `zero`, `Crimson Odachi` plasma katana for `rin`, `Tidal Astrolabe` catalyst lance for `che`).
        - `acc`: back/hip accessory attached to `torso` (`zero`: glowing brass chrono-pack/scarf collar, `rin`: hip scabbard & twin hair ribbons, `che`: twin orbiting cryo-prism wing-drones).
    - `scarfSegMesh()` & `arcDiscMesh()`.
  - **4 Sculpted 3D SCP / NTE Anomaly Enemies & Boss**:
    - `enemyMimicMesh()` (ground `y=0`, faces `-Z`, height ~`2.3m`)
    - `enemyStalkerMesh()` (ground `y=0`, faces `-Z`, height ~`1.7m`, length ~`2.6m`)
    - `enemyArchonMesh()` (hover center `y=0..2.8m`, faces `-Z`)
    - `bossColossusMesh()` (ground `y=0`, faces `-Z`, height ~`7.8m` Titan!)
    - `anomalyCoreMesh()` & `anomalyRingMesh()` (fractured spatial rift portal).
  - **City Props & Landmarks**:
    - `ferrisWheelMesh()`, `gondolaMesh()`, `lampMesh()`, `treeMesh()`, `pedMesh()`, `tramMesh()`, `stuntRampMesh(w, len, h)` (or unit stunt ramp mesh / worldMB helper `addStuntRampToWorld(worldMB, ramp)`!), `destructPropMesh()`.

### 3.4 World City, Elevation & Renderer Contract (`part4_city_render.js`)
Must define:
- Arrays & Registries:
  - `colliders` (`{ minX, maxX, minZ, maxZ, h, climbable }`), `circleColliders` (`{ x, z, r, h }`), `buildingInfos`, `lamps`, `extraLights`, `vendingMachines`, `shopNpcs`, `grappleNodes` (`{ x, y, z, kind, label }`), `rooftopCaches` (`{ id, x, y, z, collected }`), `destructProps` (`{ x, y, z, vx, vy, vz, yaw, rotVel, active, respawnT, color }`).
- **3D Surface & Wall Queries (called by `part5_gameplay_main.js`)**:
  - `groundHeightAt(x, z, curY = 0)`: returns `{ y, slopeY, onRoof, onRamp, ramp }`:
    - Checks `STUNT_RAMPS` (smoothly interpolates ramp height `0 .. ramp.h` along ramp forward axis, returning upward launch tangent `slopeY = ramp.h / ramp.len`).
    - Checks Penthouse / Showroom podiums (`y = 0.28` etc.).
    - If `curY` is near or above a building collider's roof (`curY >= c.h - 0.45` and `(x, z)` inside `[c.minX, c.maxX] × [c.minZ, c.maxZ]`), returns `{ y: c.h, slopeY: 0, onRoof: true }` so players can walk & fight on ANY skyscraper rooftop!
  - `findWallClimbHit(x, y, z, rad = 0.62)`: checks if `(x, y, z)` (`y < c.h - 0.3`) touches any `c.climbable` building collider face, returning `{ hit: true, nx, nz, snapX, snapZ, topY: c.h }` (`nx, nz` outward wall normal) or `null`!
- **Dynamic Entity Arrays & Visual Uploaders**:
  - `cars = []`, `rivalCars = []`, `policeUnits = []`, `chopper = { active: false, x: 0, y: 42, z: 0, yaw: 0, spotX: 0, spotZ: 0 }`, `peds = []`, `trams = []` (each tram stores live `t.x, t.y = 9.12, t.z, t.yaw`), `anomalies = []`, `sentinels = []` (each sentinel has `archetype: 'mimic'|'stalker'|'archon'|'boss'`), `projectiles = []`, `fxList = []`.
  - `spawnFx(x, y, z, col, size, mode = 0, dur = 0.45, vx = 0, vy = 0, vz = 0, yaw = 0, grow = 1.4)`
  - `syncShowroomCars()`: updates up to 4 rotating turntable showcase vehicles at the Meridian Penthouse Showroom (`[-12, 189]`) + 1 at Xinyue Garage (`[50.5, -22.5]`) using `G.ownedCars` and `PAINT_PRESETS[G.carPaintIdx]`!
  - `initCars()`, `initPeds()`, `initTrams()`, `updateCars(dt)` (uploads chassis to `R.veh[type]` AND all spinning/steering wheels to `R.vehWheels`, plus `rivalCars`, `policeUnits`, and `chopper` to `R.chopper`!), `updatePeds(dt)`, `updateTrams(dt)`, `updateGondolas()`, `updateDestructProps(dt)`, `updateAnomalyVisuals()` (routes each enemy by `s.archetype` into `R.enemies.mimic / stalker / archon / boss`!), `updateFxBuffer(dt)` (includes 5★ `chopper` volumetric searchlight cone `mode = 4` + grapple tether beam `mode = 2`!), `updateBeaconVisuals()`, `updateShardVisuals()` (includes `rooftopCaches`!), `updateShadows()`, `selectLights(ax, az)`.
- **State & Render**:
  - `R = {}`, `lights = { count: 0, pos: ..., col: ..., range: ... }`, `state = { time: 0, wheelAngle: 0.4, vp: null, charMats: null, wetBoost: 0, rainAmt: 0, speedFx: 0, resFx: 0, resCol: [0.45, 0.9, 1.0], domainAmt: 0, domainCenter: [0, 0], wallRunAmt: 0, wallRunPos: [0, 0, 0], resizeTimer: 0 }`.
  - `generateWorld()`, `initResources()`, `characterPose()`, `renderScene()`.

### 3.5 Gameplay, UI Controllers, Audio & Main Loop Contract (`part5_gameplay_main.js`)
- Defines `isTouch`, `keys`, `G` (complete state object initialized BEFORE any function calls it; note `part4_city_render.js` only references `G` inside functions called after `G` is defined!).
- Implements all gameplay, HUD/Map/Phone/Shop controllers, Web Audio, Input bindings, `boot()`, and exposes rich `window.__afterglow` inspection & testing methods:
  `{ G, state, P, R, cars, rivalCars, policeUnits, chopper, anomalies, sentinels, projectiles, fxList, destructProps, grappleNodes, rooftopCaches, startNew, continueSave, switchHero, summonCar, attack, skill, ult, parry, grapple, toggleWallRun, boardTram, openShop, togglePhone, setWeather, startRace, startCourier, spawnBoss, buyBusiness, buyPenthouse, raiseHeat, clearHeat, teleport, setFly, setSpeed, openMap, info }`.
- Closes the IIFE and HTML cleanly:
  `boot();\n})();\n</script>\n</body>\n</html>`
