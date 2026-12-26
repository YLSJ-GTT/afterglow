# AFTERGLOW · MERIDIAN OVERDRIVE 3.3 — Police Tactics, Chopper Fix & 3D Prison Gameplay Plan

> **Execution Rule**: Coordinator performs planning ONLY. All code changes, build (`node src/build_afterglow.js`), and verification (`verify_v33.js`) MUST be executed by **Gemini Neon (Medium)** (`gemini-4-neon-medium`) workers. `d:\items\try\index.html` is strictly read-only.

---

## 1. Root Cause of "Missing" Pursuit Helicopter & Fix

- **Why It Seemed Gone**:
  1. `updateWantedAndPolice(dt)` in `part5_gameplay_main.js` gated `chopper.active = true` at **`G.heat >= 5`** (`5★` maximum only!). Under 3.2's realistic crime system + `2.4s` heat-raise cooldown, `1★–4★` chases never spawned any aerial helicopter.
  2. Even at `5★`, `chopper.y = 38.0` at `r = 28m` sat at a `53.6°` elevation angle—above the top edge of the default driving/walking camera frustum!
- **3.3 Solution**:
  - **Deploy `chopper.active = true` starting at `2★` (`G.heat >= 2`)**! Announce `' · 空勤追捕直升机已升空锁定!'` as soon as Wanted reaches `2★`.
  - **Camera-Visible Forward Skyline Positioning**: Fly `chopper` at `y = Math.max((G.player.y || 0) + 19.5, 21.5) + Math.sin(state.time * 1.5) * 1.4` and orbit in the player's **forward camera hemisphere** (`-G.cam.yaw` forward arc `±0.85 rad`, distance `32m`) so the helicopter, its spinning main/tail rotors, and its volumetric ground searchlight cone are clearly visible in front of the player!
  - At `4★–5★`, the helicopter also fires dodgable aerial suppression pulse shots (`9 HP`, `23 m/s`, every `2.4s`).

---

## 2. Dismounting Police Officers: Tactical Warning -> Balanced Combat

- **3D Sculpted Mesh (`policeOfficerMesh()` in `part3_models_3d.js` -> `R.policeOfficers` VAO)**:
  - Dark-navy Metro Tactical Police Enforcer (`y = 0` boots, faces `-Z`): armored tactical vest with white/cyan治安局 badge panels, riot helmet with glowing cyan visor, red & blue shoulder strobe LEDs, and forward-aimed Tactical Pulse Carbine + Stun Baton.
- **Cruiser Dismount Logic (`policeOfficers[]`)**:
  - When `G.heat >= 1` and a `policeUnits` cruiser comes within `17m` of the player (when player speed `< 15 m/s` or `dist < 11m`), the cruiser brakes to an angled tactical stop (`pol.deployed = true`) and deploys `1–2` officers (`max` active street officers = `Math.min(6, 1 + G.heat)`). Distant officers (`> 56m`) despawn so cruisers ahead can redeploy.
- **Two-Stage AI (`warn` -> `attack`)**:
  1. **Warning Phase (`off.state = 'warn'`, `2.5s` at `1★–2★`, `1.4s` at `3★+`)**:
     - Officer aims weapon at player, plays police whistle/radio chirp, and shows a floating `#npc-bubbles` `.npc-bubble.police` megaphone bubble (`"治安局警告！立刻放下武器束手就擒！"`).
     - Walking within `3.8m` of a warning officer offers `[E] 放弃抵抗 · 投案入狱 (轻判减免 1 项劳改)` for voluntary surrender.
     - If the player attacks any officer, refuses to back off when `warnT <= 0`, or is breaking out of prison, officers enter **`state = 'attack'`**.
  2. **Balanced Combat (`off.state = 'attack'`, "攻击力不能太高也不能太低")**:
     - Gate passive player HP regen (`+2.2 HP/s`) behind `G.combat.hurtQuietT <= 0` (`3.5s` cooldown after taking damage) so hits matter during combat.
     - **Ranged Pulse Bolt** (`2.8m..26m`): `9 HP` damage (`10 HP` at `4★+`), projectile speed `20.5 m/s` (dodgable!), fire interval `1.45s` staggered per officer. (Inside an enclosed car, shots spark off armor and deal `3 HP` chip damage only within `< 14m` when car speed `< 8 m/s`).
     - **Close Stun Baton** (`< 2.8m`): `11 HP` damage, `0.45s` golden-ring `parryable: true` telegraph (can be Perfect-Parried!), cooldown `1.35s`.
     - **Player Counter-Combat**: Officers have `hp: 90` (`115` at `4★+`), show HP bars in `#enemy-bars`, and can be hit by melee, guns, skills, ultimates, plunge slams, parries, and car ramming (knocking out an officer spawns stun FX and raises `+1★` `'袭警拒捕'`).

---

## 3. Arrest (`0 HP` While Wanted) -> 3D Offshore Prison + `劳改出狱` & `逃狱`

- **Physical 3D Meridian Bay Detention Compound (`makePrisonCompound()` at West Harbor `cx = -152, cz = 231`)**:
  - Zero overlap with any existing city object (`32m × 34m` offshore concrete sea-wall island `x ∈ [-168, -136], z ∈ [214, 248]`, joined to West Harbor Promenade `z = 200` by a `6.4m`-wide Fortified Causeway Bridge at `x = -152, z ∈ [199.5, 215.2]`).
  - `6.2m` non-climbable security perimeter walls + 4 corner `9.6m` floodlit watchtowers + South open-bar cellblock (`spawn: [-152, 0.15, 241.5]`).
  - **Dynamic Red Laser Security Gate (`[-152, 215.2]`)**: 3 horizontal red laser beams + `prisonGateCollider` (`h = 6.0` when locked, `h = 0` when `G.prison.gateOpen`).
  - **3 Courtyard Labor Workstations (`劳改工位`)**:
    1. `[-161, 232]`: `检修市政异能电芯`
    2. `[-152, 228]`: `锻压回收装甲钢板`
    3. `[-143, 232]`: `校准港湾航道信标`
  - **Prison Break Props (`逃狱设施`)**:
    1. **High-Voltage Gate Transformer (`[-141.5, 218.5]`, `HP: 120`)**: press `[E] 强行撬毁门禁高压配电箱 (越狱!)` OR destroy it with weapons/skills to blow open the Red Laser Gate!
    2. **East-Wall 3-Step Parkour Crate Stack (`[-139.0, 230.0]` `h=1.8m` -> `[-138.6, 226.5]` `h=3.6m` -> `[-138.4, 223.0]` `h=5.3m`)**: jump step-by-step over the `6.2m` East wall onto an outer catwalk (`[-134.8, 222.0]`) bypassing the front gate!
  - **2 Courtyard Prison Wardens (`warden: true` in `policeOfficers`)**: patrol peacefully and bark reform reminders while compliant; turn hostile (`'attack'`) immediately upon breakout!
- **Arrest Trigger**:
  - In `damagePlayer()`, if `G.player.hp <= 0` while `G.heat > 0 || (G.prison && G.prison.jailed)`, call `arrestPlayerToPrison(false)` (if `G.heat === 0` outside prison, keep standard Esper shield revival).
  - While `G.prison.jailed` is true, disable `G` free-flight and phone/map fast-travel so the player genuinely escapes via **劳改出狱** or **逃狱**!
- **Two Escape Loops**:
  1. **Path A — 劳改出狱 (Legal Release)**: Complete `quotaReq = clamp(2 + stars, 2, 6)` quick `[E]` workstation tasks -> Red Laser Gate opens (`gateOpen = true`), `jailed = false`, Wanted stars `0★`, awards `+₣ 120` labor subsidy, walk freely across the causeway (or `[E]` shuttle back to CBD)!
  2. **Path B — 逃狱 (Prison Break)**: Sabotage/destroy the Gate Transformer (`[-141.5, 218.5]`), attack a Warden, or vault the East wall via the crate stack -> `breakingOut = true`, sirens blare, `#prison-hud` turns crimson, Wardens attack, `2★` pursuit spawns at mainland bridgehead, and reaching mainland `z < 193` (`> 50m` from prison center) completes **`✦ 越狱成功!`**!

---

## 4. Swarm Module Shards (`gemini-4-neon-medium`)

| Worker | Owned Files | Key Deliverables |
|---|---|---|
| `police-models-ui` | `src/part1_head_ui.html`<br>`src/part2_core_shaders.js`<br>`src/part3_models_3d.js` | `#prison-hud` DOM/CSS + `.npc-bubble.police`; `PRISON_CFG`, `POLICE_OFFICER_CFG`, police/warden lines; sculpted `policeOfficerMesh()`. |
| `prison-city-render` | `src/part4_city_render.js` | `policeOfficers[]`, `prisonGateCollider`, `makePrisonCompound()` (island, bridge, walls, watchtowers, 3 workstations, transformer, parkour crates), `R.policeOfficers` VAO, red laser gate & workstation beacons in `updateFxBuffer()`, `updatePoliceOfficersVisuals()`. |
| `police-prison-gameplay` | `src/part5_gameplay_main.js` | `2★+` camera-visible pursuit `chopper`; cruiser officer dismount + `warn` -> balanced `attack` AI + counter-combat; `arrestPlayerToPrison()`, `#prison-hud` live updates, `劳改出狱` workstation loop & `逃狱` transformer/parkour breakout loop; solid-land bounds for prison island & causeway. |
| `integrator-v33` | Cross-module integration, `afterglow.html` build & `scratch/verify_v33.js` | Audits cross-module wiring + minimap prison rendering, builds `afterglow.html`, and runs headless simulation verifying `2★` chopper, officer warning/attack DPS, arrest at `0 HP`, full Labor Reform release, and full Prison Break escape. |
