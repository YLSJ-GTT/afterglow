# AFTERGLOW · MERIDIAN OVERDRIVE 3.2 — Swarm Architecture & Optimization Plan

> **Execution Rule**: Coordinator performs planning ONLY. All code implementation, refactoring, code cleanup/optimization, build (`node src/build_afterglow.js`), and runtime verification MUST be executed by **Gemini Neon (Medium)** (`gemini-4-neon-medium`) workers. `d:\items\try\index.html` is strictly read-only.

---

## 1. Six User-Reported Issues & Root-Cause Solutions

### Issue 1: Rideable & Steerable Sightseeing Hot-Air Balloons ("热气球可以坐")
- **Root Cause**:
  1. `findContextPrompt()` had `if (!G.driving && py > 4.2) return null;`, blocking `[E]` prompts near high-altitude balloons; `fireGrapple()` also returned `false` while `G.player.flying` was active.
  2. There was no ground-accessible boarding balloon and no dedicated `G.ridingBalloon` state—landing on a basket treated it as a tiny `3.0m` moving floor from which any movement walked the character off into freefall.
- **3.2 Solution**:
  - **2 Ground-Moored Boarding Stations + 4 Sky-Cruising Balloons**:
    - `bal_park` (`中央公园观光热气球`, `[0, -118]`) and `bal_harbor_w` (`子午湾海滨热气球`, `[-34, 195.5]`) have timber-and-brass boarding platforms (`y = 0.16m`) with warm lantern posts and hover moored at `y = 0.42m` (`moored: true`) until boarded! When the player disembarks and moves `> 26m` away, a moored balloon smoothly returns to its dock for future rides.
    - The other 4 balloons cruise over Core Plaza, Ferris Wheel Harbour, Old Town Clocktower, and Arts Quarter at `baseY = 22..35m`.
  - **Dedicated `G.ridingBalloon` Seated/Piloting Mode (`boardOrExitBalloon(b)`)**:
    - Accessible via **`[E] 乘坐 · <热气球名称>`** whenever within `7.5m` in 3D (from ground boarding pad, rooftop, or while flying `G`), OR automatically upon completing a **`[C]` Esper Grapple** onto any balloon (also enable `[C]` grapple onto balloons/trams/helipads while `p.flying`!).
    - Locks player securely inside the gondola (`p.x = b.x, p.y = b.y + 0.08, p.z = b.z`), switches `characterPose()` to a relaxed sightseeing rail-leaning/seated pose, and pulls camera out (`maxD = 15.2`) for panoramic views.
    - **Interactive Controls while Riding**:
      - Passive: gentle scenic breeze drift.
      - `Space`: fires the dual brass burners (`b.burnerT = 0.25`, spawns warm flame FX at `(b.x, b.y + 4.18, b.z)` + soft burner whoosh audio) to ascend (`+7.5 m/s`, up to `98m`).
      - `C` / `Ctrl`: vents envelope air to descend smoothly (`-6.5 m/s`, down to `surf.y + 0.15m`).
      - `WASD`: steers horizontal wind drift (`max 11.5 m/s`) across the entire city.
      - `E` or `F`: disembarks cleanly onto ground/roof (if low) or leaps out with `airJumps = 1` (if airborne).
  - **Bonus Sightseeing Polish**: Walking/flying near the Harbour Ferris Wheel (`[31, 242]`) also allows `[E] 乘坐港湾摩天轮观景轿厢` (`G.ridingGondola`).

### Issue 2: Police Car Turning Into Civilian SUV Bug ("警车是不是有bug，有时候会变成这个suv")
- **Root Cause**:
  - At `G.heat >= 3`, `updateWantedAndPolice()` set `const uType = (G.heat >= 3 && idx >= 2) ? 'offroad' : 'police';` and tinted the civilian `offroad` mesh dark blue `[.14, .17, .24]`. Because `offroadChassisMesh()` has no police roof lightbar or police markings, and commandeering it reset its color to `[1, 1, 1]` white, it looked like police cars bugged out and turned into civilian SUVs.
- **3.2 Solution**:
  - **100% of ground police pursuit and roadblock units (`policeUnits`) MUST use `type: 'police'` (`policeChassisMesh()`)** with black-and-white治安局 interceptor livery and red/blue V-shaped roof lightbars. Never substitute `'offroad'` for police units.

### Issue 3: Realistic Wanted System — No Instant Heat on Carjacking; Trigger on Harming NPCs & Severe Building Destruction ("不要一抢车就来，可以改成危害npc，严重破坏建筑")
- **Root Cause**:
  - `enterOrExitVehicle()` immediately called `raiseHeat(1, '街头强征行驶车辆')` every time the player pressed `F` on a street car.
- **3.2 Solution**:
  - **Zero Wanted Stars for Commandeering Civilian Vehicles (`F`)**:
    - Pressing `F` on an AI civilian vehicle does **NOT** call `raiseHeat()`. Instead, if it had an AI driver, spawn/reposition a startled pedestrian (`state: 'flee'`) beside the door shouting a `NPC_CARJACK_LINES` bubble (`"喂！借车好歹说一声啊！"`, `"我的车！！"`). (Stealing an active `'police'` cruiser still raises `1★`).
  - **Trigger 1 — Endangering / Attacking / Ramming Citizens (`危害 NPC`)**:
    - Directly hitting any street NPC with melee/ranged attacks, Esper skills (`Q`), Ultimates (`R`), Plunge Slams, or ramming/clipping an NPC with a vehicle (`speed > 6.5`) triggers/escalates Wanted stars (`1★ -> 5★`, `'危害子午市民安全'`).
  - **Trigger 2 — Severe Building & Urban Infrastructure Destruction (`严重破坏建筑`)**:
    - Add **Building Facade Impact & Destruction Feedback (`damageBuildingFacade(hitX, hitY, hitZ, nx, nz, amount)`)**:
      - When player melee/gun projectiles/skills/ultimates/plunge slams strike a building collider, OR a driven car/helicopter slams into a building at high speed (`impact > 16`):
        - Spawns shattered glass shards, neon electrical sparks, and concrete dust FX on the facade + glass/impact synth audio!
        - Accumulates `G.buildingDamage` (decays slowly at `4/s` when peaceful).
        - `G.buildingDamage >= 35` (first warning): displays `'⚠️ 治安局警告 · 检测到破坏建筑外立面，继续破坏将触发通缉!'` (no stars yet).
        - `G.buildingDamage >= 85` (and each `+80` thereafter): calls `raiseHeat(1, '严重破坏市政建筑与公共设施')` (Ultimate blasts on buildings add `+90`, triggering immediate Wanted!).

### Issue 4: Interactive NPCs + Fear, Dodge & Flee Reactions When Attacked ("npc也能互动，攻击时有害怕、闪避等")
- **Root Cause**:
  - `peds` were passive loopers with no `[E]` dialogue and zero awareness of player weapons, skills, gunfire, or speeding cars.
- **3.2 Solution**:
  - **`[E]` Citizen Dialogue & Floating 3D Speech Bubbles (`#npc-bubbles`)**:
    - Every pedestrian is initialized with `{ role, name, state: 'calm', stateT: 0, y: 0, vy: 0, vx: 0, vz: 0, dodgeDir: 1, bubbleText: '', bubbleT: 0, bubbleKind: '', gifted: false }`.
    - Walking within `2.8m` of a `calm`/`greet` citizen shows **`[E] 交谈 · <市民称谓>`**.
    - Pressing `E` turns the NPC smoothly toward the player (`state = 'greet'`, `stateT = 4.8`), plays a friendly voice chime, displays a floating 3D speech bubble over their head tailored to district/weather/hero/heat, and occasionally (`!ped.gifted`, 35% chance) awards a `+₣ 35` street rumor tip!
  - **Combat Threat Reactions (`notifyNpcThreat(...)`)**:
    - Triggered by `performBasicAttack`, `performSkill`, `performUltimate`, `executePlungeImpact`, player `projectiles`, and high-speed vehicle passes:
      1. **`dodge` (闪避)**: NPCs in or near the attack cone (`dist < 6.5m`) perform an agile lateral sidestep hop (`vy = 4.2`, lateral `vx/vz` perpendicular to attack direction, tilted dodge matrix `m4RZ(0.38 * dodgeDir)`) with bubble `"哇啊！" / "好险！" / "别乱挥武器！"`.
      2. **Direct Hit Knockback**: If struck squarely inside weapon/AoE/car hitbox, NPC tumbles back non-lethally (`vy = 5.0`, `hurtT = 0.35`), cries `"救命！治安局！！"`, and triggers Crime/Wanted (`危害市民`)!
      3. **`cower` (害怕抱头蹲防) & `flee` (惊慌奔逃)**: Witness NPCs within `14m` either drop into a trembling crouched posture (`scaleY * 0.64`, hunched forward pitch `0.42`, shiver jitter, bubble `"别打我！" / "太可怕了！"`) or sprint away at `3.0×` speed leaning forward (`pitch 0.24`). After `6–8s` of safety they return to `'calm'`.

### Issue 5: Spinning Helicopter Rotors + Permanent Rooftop Helipad Spawns ("直升机的螺旋桨转起来，且除了被通缉时有，也能固定刷新在高楼上")
- **Root Cause**:
  - Main rotor blades were baked statically into `helicopterMesh()`, so `R.chopper` flew with frozen blades. Rooftop `"H"` helipads existed visually on skyscrapers, but no helicopters spawned on them.
- **3.2 Solution**:
  - **Separate Spinning Main & Tail Rotor Instanced Meshes**:
    - `part3_models_3d.js`: remove static main blades from `helicopterMesh()`; add `helicopterMainRotorMesh()` (centered at `(0,0,0)`, mounted at `(0, 3.04, -0.15)` with `m4RY(rotorAngle)`) and `helicopterTailRotorMesh()` (centered at `(0,0,0)`, mounted at `(0, 1.98, 5.62)` with `m4RX(rotorAngle * 1.7)`).
    - `part4_city_render.js`: add `R.chopperRotor` & `R.chopperTailRotor` (cap `12`) to `initResources()` and `renderScene()`.
  - **5 Permanent Skyscraper Rooftop Helicopters (`worldHelis`) — Boardable & Pilotable (`[F]`)!**:
    - Guarantee 5 accessible flat-roofed skyscraper helipads (`helipads[]`, including CBD Helipad Tower near `[42, 42]` and 4 district towers `h = 22..58m`), each with an illuminated `"H"` pad and a `[C]` rooftop grapple anchor (`'摩天楼停机坪 · 直升机'`).
    - Spawn 5 `worldHelis` on those helipads with continuous turbine-idle spinning rotors (`12 rad/s` parked -> `34 rad/s` flying; 5★ police `chopper` spins at `34 rad/s`).
    - Climb/wall-run/grapple onto any helipad and press **`[F] 驾驶 · 子午猎鹰天台直升机`** (`G.pilotingHeli`):
      - `Space` 升空 / `C` 或 `Ctrl` 下降 / `W S` 俯仰推进 / `A D` 转向侧倾 / `Shift` 涡轮高速巡航 / `F` 着陆或跳伞下机，同步驱动螺旋桨音效与仪表盘高度/空速显示！

### Issue 6: Frozen Street Vehicles Bug ("这里的几辆车貌似完全没动过")
- **Root Cause**:
  1. In `updateCars(dt)`, player-ahead braking used `latP < 2.3`. Because lane centers are at `±2.45m` and sidewalks start at `±4.7..5.0m` (`4.7 - 2.45 = 2.25m < 2.3m`), **merely standing on the sidewalk looking at traffic caused `targetSpd = 0`**, freezing the entire lane queue indefinitely while the player watched!
  2. Same-lane car spacing checked stale `other.pos` across ALL `cars` without `if (!other.ai)`—so commandeering and abandoning any AI car left a permanent invisible `other.pos` roadblock on that avenue!
  3. Intersection yield checked stationary cars and allowed cars to queue inside intersection boxes, causing 4-way gridlock.
  4. The 5 static `parked: true` starter cars in `initCars()` were placed on/near active road lanes (`[4.5, -24.0]`, `[14.0, -56.0]`), looking like dead traffic.
- **3.2 Solution**:
  - Tighten player-in-lane check to `latP < 1.25 && fwdP > 1.0 && fwdP < 11.0` (strictly inside that car's driving lane).
  - Compute vehicle-to-vehicle spacing using **real 2D world coordinates** (`fwdGap = dx*fx + dz*fz`, `latGap = |dx*rx + dz*rz|`, `fwdGap in (0, 21m)` & `latGap < 1.8m`), and add a smooth lateral passing offset (`car.laneOffset`) around stationary player-abandoned vehicles so traffic NEVER freezes!
  - Add anti-gridlock "don't block the box" check before entering intersections, and only yield to perpendicular vehicles actively moving (`other.speed > 0.6`) inside the intersection box.
  - Move the 5 static `parked: true` starter cars into proper off-street shop/promenade parking bays (`|x - road| > 9.5` and `|z - road| > 9.5`).
  - Smooth `makeStuntRamps()` side curbs from chunky yellow/black stepped blocks into sleek sloped continuous parapets.

---

## 2. Holistic Code Cleanup & Performance Optimization Scope

1. **Eliminate Dead & Duplicate Code**:
   - Remove unused `initAnomalies()` and `spawnRiftGuards()` in `part4_city_render.js` (superseded by `setupAnomalies()` / `spawnRiftGuards3()` in `part5_gameplay_main.js`).
   - Simplify redundant fallback wrappers (`createVehicleEntity` -> direct `makeVehicleEntity`, `resolveEsperReaction` -> direct `getEsperReaction`).
   - Replace hardcoded `/10` stunt jump counters in journal/UI with dynamic `STUNT_RAMPS.length`, and update version banners to `3.2`.
2. **Hot-Loop & WebGL Optimization**:
   - Optimize `selectLights(ax, az)` in `part4_city_render.js` by distance-filtering `R.lightBase` before object allocation and avoiding per-frame `.map()` array allocations.
   - Remove redundant `typeof fn === 'function'` checks inside 60fps `simulate()` / `updateTrafficSignals()` loops where functions are guaranteed core definitions.
   - Reuse DOM bubble elements via object pooling (`npcBubblePool`, matching `enemyBarPool`) so 60fps HUD updates trigger zero DOM thrashing.

---

## 3. Swarm Worker Ownership & Non-Overlapping File Shards (`gemini-4-neon-medium`)

| Worker Name | Owned Files | Deliverables |
|---|---|---|
| `models-data` | `src/part1_head_ui.html`<br>`src/part2_core_shaders.js`<br>`src/part3_models_3d.js` | `#npc-bubbles` DOM/CSS; `HELI_DEF`, `NPC_ARCHETYPES`, `NPC_DIALOGUES`, `CRIME_CONFIG`; decoupled `helicopterMesh()` + `helicopterMainRotorMesh()` + `helicopterTailRotorMesh()`; dead constant/mesh cleanup. |
| `city-entities` | `src/part4_city_render.js` | `helipads[]` + `worldHelis[]` + `initHelicopters()` + `updateHelicopters()` + `R.chopperRotor`/`R.chopperTailRotor`; 2 moored ground-boarding balloons + 4 sky balloons; `characterPose()` for `G.ridingBalloon`, `G.ridingGondola`, `G.pilotingHeli`; traffic deadlock fixes & off-street parked bays; police mesh enforcement; sloped ramp curbs; `updatePeds()` 5-state poses; `selectLights` & dead-code cleanup. |
| `gameplay-systems` | `src/part5_gameplay_main.js` | `boardOrExitBalloon()` + burner/wind controls (`G.ridingBalloon`) + `boardOrExitGondola()`; `enterOrExitHelicopter()` + 3D helicopter flight (`G.pilotingHeli`); 0-heat carjacking + NPC harm & building facade destruction Wanted system (`damageBuildingFacade`); `[E]` NPC dialogue + `#npc-bubbles` pool + `notifyNpcThreat()` dodge/cower/flee reactions; `part5` cleanup. |
| `optimizer-qa` | Cross-module polish, `afterglow.html` build & `scratch/verify_v32.js` | Runs after the 3 parallel module workers finish: audits all cross-file symbols, performs final code organization & micro-optimizations, runs `node src/build_afterglow.js`, and runs headless simulation tests verifying all 6 user requirements + 0 syntax/GLSL/DOM errors. |


---

## 4. v3.2.1 Hotfix Specification (Helicopter Idle Rotor & Balloon Self-Lift / Building Clipping)

1. **Helicopter Rotors Strictly Stationary Until Piloted (`part4_city_render.js` & `part5_gameplay_main.js`)**:
   - `initHelicopters()`: initialize `rotorSpd: 0` on all 5 `worldHelis` (zero rotation while parked).
   - `updateHelicopters(dt)`:
     - When `G.pilotingHeli === h`: `part5` spools `h.rotorSpd` smoothly from `0 -> 34.0`; advance `h.rotorAngle`.
     - When `G.pilotingHeli !== h`: if `!h.parked`, auto-settle `h.y` to `surfY` and set `h.parked = true` on touchdown; when `h.parked`, decelerate `h.rotorSpd = Math.max(0, (h.rotorSpd || 0) - dt * 22.0)` down to `0` (`if (h.rotorSpd < 0.05) h.rotorSpd = 0`). When `h.rotorSpd === 0`, `h.rotorAngle` remains 100% motionless! (Active 5★ airborne police `chopper` continues spinning while `chopper.active`).

2. **Fix Balloon Rocket-Launch Upon Boarding (`part4_city_render.js` & `part5_gameplay_main.js`)**:
   - **Self-Collision Bug Fix**: `groundHeightAt(x, z, curY = 0, ignoreBalloon = null)` and `safeGroundHeight(x, z, curY = 0, ignoreBalloon = null)` MUST skip `b === ignoreBalloon || (typeof G !== 'undefined' && G.ridingBalloon === b)` in the balloon deck loop so a ridden balloon NEVER detects its own gondola floor as terrain beneath itself!
   - **Calm Hover on Boarding**:
     - In `boardOrExitBalloon()`: set `b.vy = 0; b.vx = 0; b.vz = 0; b.boardGraceT = 0.35;` (ignoring residual `Space` held from jumping onto the dock for `0.35s`).
     - In `updatePlayer(dt)` (`G.ridingBalloon`): remove automatic moored liftoff (`if (b.moored && b.y < 11.5) tvy = 3.4`) and remove automatic `1.6 m/s` horizontal drift when `WASD` is idle! Without player input, `tvy = 0`, `tvx = 0`, `tvz = 0`—the balloon stays calmly hovered in place until the player holds `Space` (ascend), `C/Ctrl` (descend), or `WASD` (steer).
   - **`[V]` High-Altitude Safety Guard**: In `summonPersonalCar(typeOverride, autoMount)`, if `!autoMount && (G.ridingBalloon || G.pilotingHeli || G.ridingTram || G.ridingGondola)`, show a notice (`'高空乘坐中无法空投街车 · 请先降落或按 E/F 离开'`) and return without ejecting the player into mid-air!

3. **Zero Building Clipping for Both Unpiloted & Piloted Balloons (`part4_city_render.js` & `part5_gameplay_main.js`)**:
   - Balloon envelope reaches `b.y + 18.0m` with max radius `5.85m` at `b.y + 12.25m`.
   - Implement `resolveBalloonXZ(bx, by, bz, rad = 6.45)`: runs 3 iterations pushing `(bx, bz)` outside every building collider `c` (`c.h > 2.2` when `by < c.h + 0.45`) by `rad = 6.45m` (plus `circleColliders` by `c.r + rad`), preventing the `5.85m` envelope from ever touching or penetrating any skyscraper facade!
   - Roof floor clearance: when computing `minY` for a balloon at `(bx, bz, by)`, check `safeGroundHeight(bx, bz, by + 0.5, b).y` PLUS any building collider `c` (`c.h > 2.2`) whose XZ box expanded by `6.1m` contains `(bx, bz)` when `by >= c.h - 0.4` (`minY = Math.max(minY, c.h + 0.35)`), preventing the wide envelope from sinking into a roof edge from above!
   - Update `initBalloons()` sky-cruising orbits (especially `bal_core`, `bal_old`, `bal_art`, `bal_harbor_e`) to clear tall towers (e.g. `bal_core` cruising high at `baseY = 68` or over open park/harbour airspace) AND call `resolveBalloonXZ(nx, ny, nz, 6.5)` every frame in `updateBalloons(dt)` (and lift high before gliding home during moored return) so unpiloted balloons NEVER clip any building!
