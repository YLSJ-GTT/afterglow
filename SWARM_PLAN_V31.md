# AFTERGLOW 3.1 · 实机精修与体验升级规划契约 (Swarm Execution Spec — Gemini Neon Medium)

## 核心目标
针对玩家实机游玩的 8 张截图反馈与全面代码体检，逐项彻底解决 6 大体验/视觉问题及额外发现的细节瑕疵，最终由 `src/build_afterglow.js` 打包为单文件零依赖（同时完美兼容 `file://` 双击直开与 `http://` 服务）的 `d:\items\try\afterglow.html`。

---

## 六大核心问题 + 额外细节修复清单与技术方案

### 1. 城市巨幅电子屏播放契合游戏主题的真实动态视频（兼容 `file://` 无跨域污染！）
- **根因**：此前仅尝试异步加载静态 `.jpg`，在 `file://` 下还会触发浏览器 Canvas/WebGL 跨域安全拦截（Tainted Canvas），退化为单调紫色同心圆静态贴图（截图 1）。
- **方案**：
  - 由 Nano Banana 生成《异环》× 街头赛车风格 16:9 画面，通过 `ffmpeg` 合成为两支多镜头运动与转场的 **24fps H.264 `.mp4` 真实视频**（`assets/led_drift_gp.mp4` 街头超载赛车改装频道、`assets/led_meridian_live.mp4` 异环电台虚拟主播与古董馆频道）。
  - 在 `src/part1b_videos.js` 中内置两支视频的高压缩 Base64 数据并创建同源 `Blob` (`URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }))`) 绑定至隐藏 `<video muted loop playsInline autoplay>` (`window.__ledVideos = [v0, v1]`)。同源 `Blob` 在 **`file://` 双击直开模式下 100% 不会触发 WebGL 跨域污染**！
  - 在 `part4_city_render.js` 中新增 `updateBillboardVideo(dt)`（约 20~24fps 节流更新 `R.billboardTex` `gl.texSubImage2D`）：将实时播放的双频道 `<video>` 帧绘制到 `1024×512` 离屏画布，并在画面底部叠加实时动态游戏信息（当前车载 FM 电台音频跳动频谱条、游戏内时间，以及当玩家触发 `G.heat >= 2` 通缉或唤醒巨像 Boss 时自动插播闪烁的 **BREAKING // 治安局通缉警报 / 异象领主降临** 动态滚动字幕！若视频首帧尚未就绪，则绘制全动态赛博矢量动画兜底）。

### 2. 彻底消灭悬浮广告牌与悬空霓虹招牌（截图 2）
- **根因**：
  1. `attachBillboards()` 使用了 6 组硬编码坐标（如 `[-12, 14, 169.2]`、`[79.5, 13.5, 31]`），但对应街角建筑高度随机（8~15m）甚至未生成，导致黑底巨幕悬在半空（截图 2）。
  2. `attachSigns()` 中建筑退台（`sections.length > 1`）时上层楼体缩窄，但招牌高度上限用了总高 `info.h - 1.2` 而贴墙位置用了底层宽 `info.w / 2`，导致高处招牌悬在退台外侧；此外 `[-190.82, 11.0, 31]` 硬编码招牌也悬空。
- **方案（`part4_city_render.js`）**：
  - **动态依附真实墙体**：重写 `attachBillboards()`，严禁任何硬编码悬空坐标！直接遍历真实生成的 `buildingInfos`（排除 `landmark` 与 `style === 5`），挑选临街面（`ox !== 0` 或 `oz !== 0`）且底层段 `sec0 = info.sections[0]` 宽度 `>= 11.5m`、高度 `>= 13.5m` 的高楼与街角楼（约 10~12 块巨幕）：
    - 屏幕宽高严格限制在 `sec0` 墙面范围内（`bw <= faceWidth - 1.8`，`y + bh/2 <= sec0.h - 0.9`，`y - bh/2 >= 4.8`），紧贴真实外墙面 `0.18m`，并在背面与上下边缘构建 **3D 钢结构支架、检修走道格栅与顶部射灯** 锚入墙体！
    - 另选 2 栋平顶多层砖楼（`sections.length === 1`），在其屋顶顶面 `y = info.h` 建造 **带双 A 字重型钢桁架支腿的屋顶立式电子屏**，支腿实打实踩在屋顶楼板上！
  - **修正全部霓虹店招**：`attachSigns()` 中所有墙面横招与侧挂刀牌的最高安装位置严格限制在 `sec0.h - 1.0` 以下；移除硬编码悬空招牌；为大型墙面发光字增加深色金属背板框，消除窗户重叠发虚感（截图 7）。

### 3. 修复角色爬墙斜向穿模与停下仍原地跑步的问题（截图 3、截图 6）
- **根因**：
  1. `findWallClimbHit()` 的 `snapOff` 仅有 `0.42m`，而角色髋部到脚底腿长 `0.92m`，导致双腿半截插进墙体内部，另一条迈出的腿斜伸在墙外，视觉上整个人斜插在墙里（截图 3、6）。
  2. `characterPose()` 中墙面姿态用了 `m4RX(Math.PI * 0.46)` 叠加 `torsoLean = -0.22`，导致身体与墙面只成约 `70°` 斜角而非垂直于墙面站立；且侧向移动（`A/D`）时未根据墙面二维移动方向旋转朝向。
  3. 动画相位直接写了 `const runPhase = t * 14.5;`（绑定全局时间 `state.time` 而非真实移动速度），导致松开按键完全停在墙上时双腿仍在疯狂摆动（截图 6）！
- **方案（`part4_city_render.js` + `part5_gameplay_main.js`）**：
  - **精准贴墙距离**：墙面行走状态下（或 `findWallClimbHit` 返回 `wallSnapX/wallSnapZ`），将角色锚点外推至离墙面 **`0.88m`**（或 `root` 沿 `wallNormal` 精确置于 `0.90m`），使双脚磁靴恰好严丝合缝踩在墙面表层，**零穿模**！
  - **正交墙面基底 + 墙面全向转向**：在 `part5` `updatePlayer` 中记录角色在墙面切平面上的二维速度 `(sideVel, upVel)` 与平滑朝向角 `p.wallMoveAngle`（向上跑为 `0`，向右横跑为 `+PI/2`，向左横跑为 `-PI/2`，向下跑为 `PI`）以及平滑移动权重 `p.wallMoveBlend`（`0..1`）和仅随真实位移累加的步态相位 `p.wallPhase += wallSpeed * dt * 2.35`。
  - **墙面 90° 垂直奔跑 + 静止磁吸待机姿态**：在 `part4` `characterPose()` 中构建精确正交旋转 `m4RY(wallYaw) * m4RX(Math.PI * 0.5) * m4RY(-wallMoveAngle)`（身体主轴严格 90° 垂直于墙面，脸朝墙面实际行进方向！）；当 `wallMoveBlend` 趋近 `0`（停下静止）时，双腿停止摆动，自然过渡为 **双脚微屈稳踩青色磁力网格、呼吸微幅起伏的「重力磁吸驻留」待机姿态**！

### 4. 移出马路中央的突兀斜坡、杜绝 NPC 穿模并修正飞车上坡俯仰角（截图 4、5、7）
- **根因**：
  1. `STUNT_RAMPS` 原先全部放在 `x = 0, 62, ±124`、`z = 0, 62, -124, 186` 主干道正中央，既破坏街道观感，又导致沿 `ROADS` 跑的 NPC 车辆直接穿模而过（截图 4、7）。
  2. `part5` 第 2483 行将斜坡俯仰角写反了符号：`v.pitch = lerp(..., -Math.atan(v.lastRampSlope), ...)`！由于车身车头朝 `-Z`，在 `m4RX(pitch)` 下 **`pitch > 0` 才是抬头（车头向上）**，写负号导致车头扎进斜坡、车尾翘到天上（截图 5）！
- **方案（`part2_core_shaders.js` + `part4_city_render.js` + `part5_gameplay_main.js`）**：
  - **自然城市场景化飞跃坡布局（`part2` `STUNT_RAMPS`）**：将特技飞坡全部移出 NPC 行车线（`|coord - road| > 8.5m`），精选 **8 处与城市场景自然融合的特技飞跃点**：
    1. `港湾东滨木栈飞跃台`（`x: 78, z: 197.8, yaw: -Math.PI/2` — 沿海滨步行观景台飞跃，完全离开 `z=186` 车道）
    2. `港湾西岸观海起飞台`（`x: -68, z: 197.8, yaw: Math.PI/2` — 西侧海滨长廊特技坡）
    3. `新越车行试车起飞道`（`x: 44.0, z: -31.0, yaw: Math.PI/2` — 紧邻新越车行与中央广场南侧试车道，100% 无楼宇阻挡）
    4. `子午广场雕塑景观坡`（`x: 18.0, z: -31.0, yaw: 0` — 融入中央广场石材景观阶梯斜坡）
    5. `中央公园湖畔飞跃坡`（`x: -24.0, z: -154.0, yaw: -Math.PI/2` — 飞跃公园湖面）
    6. `旧码头集装箱装卸坡`（`x: -93.0, z: 168.5, yaw: -Math.PI/2` — 码头货场工业装卸斜坡）
    7. `艺文涂鸦街角滑板坡`（`x: 144.0, z: -93.0, yaw: 0` — 涂鸦广场极限运动看台坡）
    8. `市场拱廊外广场飞坡`（`x: 93.0, z: 46.5, yaw: -Math.PI/2` — 夜市拱廊南广场特技台）
  - **厚重接地建筑感斜坡模型（`part4` `makeStuntRamps`）**：摒弃单薄悬空细杆，改为 **实心楔形混凝土/工业钢构基座直抵地面 + 两侧黑黄警示防撞护栏 + 起飞唇口双全息导向灯柱**，并在斜坡两侧外边缘注册低矮防撞护栏碰撞，同时让行人与车辆路径完全避开。
  - **四轮采样真实贴坡俯仰与侧倾角（`part5` `updateDrivenVehicle`）**：实时采样车辆前轴 `(v.x + nfx * 1.4, v.z + nfz * 1.4)` 与后轴 `(v.x - nfx * 1.4, v.z - nfz * 1.4)`、左右轮距处的 `groundHeightAt` 高度 `hF, hR, hL, hRight`：
    - 斜坡上精确计算 **`slopePitch = +Math.atan2(hF - hR, 2.8)`**（正朝上坡时 `hF > hR` -> `pitch > 0` 车头昂起严丝合缝贴合坡面；倒车或下坡、斜向压坡时同样四轮贴合！），侧倾角叠加地形横坡 `slopeRoll = Math.atan2(hL - hRight, 1.9)`（校验 `m4RZ` 符号确保左右轮紧贴坡面）！

### 5. 真实红绿灯三色动态切换与 NPC 车辆严格“红灯停、绿灯行”（截图 7）
- **根因**：
  1. `makeTrafficSignals()` 把红、黄、绿三个球全部做成常亮高发光静态网格，导致三个灯永远同时亮着（截图 7）！且每个路口只有朝 X 的两个灯头，缺少南北/东西四向独立灯号。
  2. `updateCars()` 刹车检测距离仅 `9.5m`，车速快时 `0.5s` 就冲过 `distToStop = 0.4` 阈值，一旦越过阈值立刻恢复全速闯红灯！前车排队间距也过小导致追尾叠车。
- **方案（`part4_city_render.js`）**：
  - **真实 24 秒四相位信号周期 `getTrafficLightState(ns)`**：
    - `0.0 ~ 9.2s`：南北 **绿灯 (`green`)** / 东西 **红灯 (`red`)**
    - `9.2 ~ 11.0s`：南北 **黄灯 (`yellow`)** / 东西 **红灯 (`red`)**
    - `11.0 ~ 12.0s`：**全红清空安全期 (`red` / `red`)**（确保路口中央车辆完全驶离）
    - `12.0 ~ 21.2s`：东西 **绿灯 (`green`)** / 南北 **红灯 (`red`)**
    - `21.2 ~ 23.0s`：东西 **黄灯 (`yellow`)** / 南北 **红灯 (`red`)**
    - `23.0 ~ 24.0s`：**全红清空安全期 (`red` / `red`)**
  - **四向悬臂信号灯架 + 动态实时单灯亮灭 (`R.signalBulbs` + `updateTrafficSignals()`)**：
    - 在主要十字路口四角建造规范的 **南北向 & 东西向悬臂信号灯杆与深色遮光灯箱**（灯箱内三枚暗色底座透镜不常亮）；
    - 新增实例化灯芯 `R.signalBulbs`：每帧根据 `getTrafficLightState(ns)` **仅点亮当前生效的那一颗红灯、黄灯或绿灯高发光球体**（其余两颗保持熄灭暗态），让玩家远远就能清晰看到红黄绿灯真实交替切换！
  - **严格停止线与防追尾排队 AI (`updateCars`)**：
    - 覆盖全部路口 `ROADS` (`[-186, -124, -62, 0, 62, 124, 186]`)，停止线设在斑马线前 `stopPos = inter - car.dir * 8.8`。
    - 当信号为 **`red`**（或 **`yellow`** 且距停止线 `> 2.5m`）时，在 `distToStop ∈ [-0.6, 26.0]` 范围内平滑减速，当 `distToStop <= 0.9` 时强制 **`targetSpd = 0` 且钳制 `car.pos` 不越过停止线**，彻底杜绝闯红灯！已越过停止线进入路口的车辆则在黄灯/全红期正常加速清空路口。
    - 同车道前车跟车检测扩大至 `24m`，最小静止车距拉大至 `7.8m`（大车身 SUV 也不贴脸穿模），并加入路口横向冲突车避让检测，真正实现井然有序的**红灯排队停在斑马线后、绿灯依次平顺起步**！

### 6. 精致建筑铆接空中连廊 + 全新可钩锁/可登乘「暮色观光热气球」（截图 8）
- **根因**：此前 `makeSkybridges()` 使用 4 组硬编码坐标，未检查两端是否真有足够高度的大楼，导致整座天桥悬空飘在半空（截图 8），且结构仅有粗糙平板。
- **方案（`part3_models_3d.js` + `part4_city_render.js` + `part5_gameplay_main.js`）**：
  - **A. 严丝合缝嵌接双塔的精雕空中连廊 (`makeSkybridges`)**：
    - 自动扫描 `buildingInfos`，仅挑选 **隔街正对、X 或 Z 投影重叠宽度 `>= 5.5m`、且两侧底层主体 `sections[0].h >= bridgeY + 4.5m`** 的真实高楼对（生成 2~3 座位置绝对合理的跨街连廊），桥体两端精确延伸 **嵌入两侧大楼外墙内部 `0.8m`**，彻底消灭任何悬空缝隙！
    - **大幅丰富连廊 3D 建筑细节**：两端加装 **重型混凝土/金属穿墙门套法兰与 45° 斜向钢结构承重牛腿斜撑**（向下锚入两侧大楼外墙 5.5m）；桥底增设 **沃伦式立体钢桁架（Warren Truss）交叉腹杆与管线桥架**；桥身采用 **分段式拱形金属肋框、双层通透落地玻璃幕墙、室内暖光吸顶灯带、防滑步道边线与中段观景外挑凸窗**！
  - **B. 全新 3D「子午城暮色观光热气球」(`hotAirBalloonMesh()` + `balloons` 动态巡航与钩锁登乘)**：
    - 在 `part3_models_3d.js` 全新精雕 **`hotAirBalloonMesh()`**：多瓣饱满水滴形条纹气囊（暖橙琥珀/赛博青粉拼色纬向饰带）、气囊口实时跳动暖光燃烧器火焰球、8 根钢索吊绳、精巧藤编/黄铜观景吊篮（配四角暖光小灯笼、配重沙袋与观景护栏）！
    - 在 `part4_city_render.js` 实例化 **6 只观光热气球 (`R.balloons`)**，优雅漂浮巡航在 **中央公园高空、港湾摩天轮海湾、艺文区与子午广场** 上空（高度 `20m ~ 44m`，缓慢环形漫游与呼吸起伏）！
    - **可钩锁 & 可站立漫游**：每只热气球吊篮既是实时移动的 **`[C]` 异能折跃钩锁锚点**（抬头对准热气球即可显示 `[C] 折跃 · 暮色观光热气球`），也在 `groundHeightAt` / `updatePlayer` 中支持站在吊篮观景甲板上随热气球升空俯瞰整座霓虹子午城！

### 7. 额外主动优化的实机细节
- **精修角色背后弧盘大小与亮度**：将 `characterPose()` 中 `arcDisc` 缩放调整为 `0.52×`、贴近后背肩胛后方 `z = +0.26` 并柔和化发光强度，不再像巨大刺眼白圈遮挡角色与准星（截图 4、7）。
- **修复驾驶仪表盘文字裁切**：在 `part1_head_ui.html` 拓宽 `#drive-hud` 信息栏并为 `#drv-name` / `#drv-radio` 加入弹性布局与省略号保护，彻底消除右侧文字截断（截图 5）。

---

## 模块分工（`Gemini Neon (Medium)` Swarm 节点，零文件冲突）
1. **`art-ui` (`gemini-4-neon-medium`)** — 负责 `src/part1_head_ui.html`（修复 `#drive-hud` 宽度裁切与视频元素辅助样式）与 `src/part3_models_3d.js`（新增精雕 `hotAirBalloonMesh()` 热气球模型、动态交通信号灯芯 `signalBulbMesh()`，以及柔和精致化的 `arcDiscMesh()`）。
2. **`city-traffic` (`gemini-4-neon-medium`)** — 负责 `src/part2_core_shaders.js`（更新移出车道的 8 处自然场景 `STUNT_RAMPS` 数据）与 `src/part4_city_render.js`（双频道实时 `<video>` + 动态播报 `updateBillboardVideo`、100% 贴墙无悬浮 `attachBillboards` & `attachSigns`、正交墙面姿态与静止待机 `characterPose`、厚重接地斜坡 `makeStuntRamps`、四向动态红黄绿灯 `R.signalBulbs` + 严格红灯停绿灯行排队 `updateCars`、双塔实接精雕连廊 `makeSkybridges` + 6 只动态巡航热气球 `R.balloons`/`updateBalloons`）。
3. **`physics- traversal` (`gemini-4-neon-medium`)** — 负责 `src/part5_gameplay_main.js`（爬墙 `0.88m` 贴墙零穿模 + `wallMoveAngle`/`wallMoveBlend`/`wallPhase` 全向移动与静止驻留、飞车前后左右四点地形采样精准贴坡俯仰角 `+Math.atan2(hF - hR, ...)` 与横滚角、热气球动态钩锁折跃与吊篮随动站立乘坐、以及在 `simulate` 中驱动 `updateBalloons` / `updateTrafficSignals` / `updateBillboardVideo`）。
