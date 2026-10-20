# 三国点将录 · 交接文档（HANDOFF）

> 用途：会话因上下文超限反复触发 **413 Payload Too Large** 而陷入循环，本文件用于在新会话中无损接续。
> 最近更新：**2026-10-20 20:00**（第二次交接，追加 413 循环事故说明与 19:00 后的 VFX 进度）
> 首次交接：2026-10-20 17:30（上下文被 10 万硬上限裁剪事故，见"事故时间线"）

---

## 〇、给下一个 agent 的 60 秒上手（先看这段）

1. **不要长聊**。这个项目的会话已经两次死于上下文问题。上来先读本文件 + `README.md`，然后直接干活，定期把进度追加到本文件。
2. 工作区：`D:\codex 做小游戏\sanguo-draw`。当前模型应为 `kimi-k3-1`（1.216M 窗口）；如果看到窗口变成 100000 或收到 413，**立刻停止、把现场写进本文件、让用户换会话**。
3. 当前任务队列（按优先级）见第五节：**P0 真机卡顿 → P0 十连闪烁 → P1 召唤 VFX 仪式升级（进行中，见第四节 19:00 档）**。
4. 打包：`powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1`，产物以 `D:\sanguodraw-android\SanguoDraw-debug.apk` 为准。

---

## 一、一句话现状

网页 Demo 完整可玩，48 武将 × 4 档立绘（192 张 WebP）全部接入，APK 可真机安装运行。
**正在做**：召唤抽卡 VFX 仪式化升级（暗色虚空 + 符文阵 + 次元裂隙），19:00–19:31 已改 `index.html`/`styles.css`/`app.js` 并截了移动端预览图，**尚未真机验证、尚未确认完成**。

## 二、关键路径

| 用途 | 路径 |
|---|---|
| 工作区（源） | `D:\codex 做小游戏\sanguo-draw` |
| 安卓工程（构建用） | `D:\sanguodraw-android` |
| Android SDK | `D:\android-sdk`（build-tools 35.0.0 / platforms android-35 / platform-tools\adb.exe） |
| 产物 APK | `D:\sanguodraw-android\SanguoDraw-debug.apk`（工作区 `android\` 下的副本常被占用，以 D 盘为准） |
| 一键打包脚本 | `scripts\build-apk.ps1` |
| 立绘 | `assets\cards\{id}.webp`、`{id}-excellent.webp`、`{id}-immortal.webp`、`{id}-god.webp` |
| VFX 仪式预览截图 | `preview-ritual\mobile-*.png`（19:31 拍摄，新版仪式阵移动端效果） |
| 上版 VFX 录屏 | `vfx-preview\current-vfx-cinematic.mp4`、`current-vfx-full.mp4`（19:13，旧版） |

### 前端入口

- `index.html`（21.7 KB，19:19 改过）—— 新增 `.summon-ritual` 仪式阵 DOM（241 行起）：`.void-warp` 虚空、双层 `.rune-array` 符文阵（外圈"天地风雷火山军破"、内圈"乾坤离坎"）、`.ritual-seal`、`.rift` 裂隙
- `app.js`（96.8 KB，1771 行，19:29 改过）—— 全部逻辑。VFX 关键函数：`showReveal()`（1239 行）、`startSummonVFX(rank)`（1292 行）、`stopSummonVFX()`（1407 行）、`showResults()`（1417 行）
- `styles.css`（93.8 KB，19:28 改过）+ `theme-ornate.css`（20 KB）
- `sw.js` + `manifest.webmanifest` PWA 离线
- 存档键：`sanguo-draw-demo-v1`

### 调试 API（浏览器控制台）

```js
SanguoDraw.state()
SanguoDraw.addCurrency(20)
SanguoDraw.resetSave()
```

## 三、怎么跑

**网页**

```powershell
cd "D:\codex 做小游戏\sanguo-draw"
python -m http.server 4174
# 打开 http://127.0.0.1:4174/
```

**APK（已脚本化，实测通过）**

```powershell
cd "D:\codex 做小游戏\sanguo-draw"
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
D:\android-sdk\platform-tools\adb.exe install -r "D:\sanguodraw-android\SanguoDraw-debug.apk"
```

脚本做的事：同步网页资源 → aapt2 编译/链接 → javac + d8 → **手工注入 dex 与 assets（强制正斜杠）** → zipalign → apksigner 签名 → 回填工作区。

## 四、已完成（含 19:00 档 VFX 进度）

### 基础功能（17:30 前完成，已验证）

- 手机竖屏为主、桌面居中的手机画框
- 单抽 / 十连，首次十连必出 UR 吕布，十连保底 SR+
- 四档评级：凡卡 / 极品 / 仙品 / 神卡，随星级提升
- **48 位武将 × 4 档独立立绘 = 192 张 WebP**，全部 gpt-image-2 生成
- 每位武将：称号、人物志、列传、阵营、兵种；武将录筛选 / 详情 / 四档鉴赏
- 重复武将转将魂累计星级；虎符经济与补给站（每日 +20 / 军报 +10 / 3 分钟 +1）
- 点将台等级经验条；古风 UI 全套；PWA 离线 + 安装；APK 自签名 26.9 MB 真机可装

### 召唤 VFX 仪式升级（19:00–19:31，进行中 ⚠️）

用户 08:49 的原始需求（原文保留）：

> 仪式召唤特效，暗色虚空背景，画面中心浮现古战场风格圆形点将符文阵，符文依次亮起，星尘粒子从四周螺旋向中心汇聚；召唤阵高速旋转，多层能量光环持续扩张蓄力，空间轻微扭曲；中心炸裂打开次元裂隙，金蓝交织光柱喷涌而出，环形冲击波向外扩散，符牌碎片、流光光轨、电弧粒子四散涌动；随后裂隙缓缓闭合，巨大白金光环铺展，圣印光纹悬浮，粒子缓缓飘散，史诗仪式感，电影级实时渲染，体积光，柔和辉光，动态模糊，粒子系统，3A游戏技能特效，高细节，干净构图，**全程不出现人物、卡牌原画、字幕文字**

19:00 档已落地的部分（以磁盘文件为准）：

- `index.html`：`.summon-ritual` 完整 DOM 结构（虚空扭曲 + 双层符文阵 + 裂隙），见 241–269 行
- `styles.css`：仪式阵 / 裂隙样式（93.8 KB，较 17:30 的 74 KB 明显增大）
- `app.js`：`showReveal()` 中高稀有度走 `is-cinematic` 分支，`summonRitual.classList.add("is-visible")` + `startSummonVFX(rank)`，时序：蓄力 2050ms → 爆发 → 2320ms 揭示 → 6500ms 进结果页
- `preview-ritual\mobile-*.png`：6 张移动端仪式阵截图（3300/2920/2660/2420/1750/950 时间点）

**未验证 / 可能未完成**：

- 金蓝光柱、电弧粒子、符牌碎片、裂隙闭合 + 白金光环铺展等**后半段演出**是否已实现——截图只到蓄力/符文阵阶段，需要跑一遍确认
- 与 `startSummonVFX()` 里旧的金凤凰 / 金丝粒子 canvas 演出是否已整合或替换
- 真机性能未测（低端机上 120 粒子 + 多层 DOM 动画很可能掉帧）

## 五、未完成 / 下一步（按优先级）

### P0 真机卡顿

- 192 张 WebP 约 26 MB 全量打包，WebView 一次性解码压力大 → 懒加载 / 首屏只解码可见卡 / 生成 256px 缩略图
- `app.js` 96.8 KB 单文件；VFX 粒子数应按 `devicePixelRatio` 与实测帧率自适应降级
- 排查 `setInterval` / `requestAnimationFrame` 泄漏、十连列表重复渲染

### P0 十连结果结束时闪烁

- 查 `showResults()`（app.js 1417 行）与结算面板的挂载/卸载时序：双重渲染、动画结束后重新 append
- 关注 `reveal-stage`、`reveal-particles`、`summon-ritual`（`.is-visible`/`.is-revealed`）、`summon-vfx` canvas 的显隐切换

### P1 完成 VFX 仪式升级

- 先跑一遍当前版本（`python -m http.server 4174`），对照第四节需求清单逐项核对后半段演出是否落地
- 缺什么补什么，补完截 `preview-ritual\` 新图 + 真机走查帧率
- 每完成一项就追加到本文件，**别等最后一次性交接**

### P2 其它

- 四档立绘在抽卡、武将录、详情页的切换真机走查
- 音效与触觉反馈打磨
- 上架准备：正式签名、WebView 调试开关、资源分包

## 六、事故时间线（两次"循环"，根因不同，教训相同）

### 事故 1（17:20）：上下文硬裁剪 → 失忆循环

WB Hub 把上游上下文写死 10 万 token，超限后**直接丢弃旧消息（不压缩）**，助手每轮都"忘记"自己做过什么，从头规划、重复跑同一条命令。
修复：`config.toml` 换 `kimi-k3-1`（1.216M 窗口）并删除 `model_context_window` / `model_auto_compact_token_limit` 两行。详见根目录 `HANDOFF-20261020-session1-restore.md`。

### 事故 2（19:30–19:50）：413 Payload Too Large → 请求循环

症状：左侧会话列表显示「报错：unexpected status 413 Payload Too Large」，会话反复重试同一超限请求，用户切模型后恢复。
机制：会话历史持续增长（会话文件 70 MB / 5834 行，累计消耗 token 已超 2.8 亿），即使窗口是 1.216M，**上游中转（127.0.0.1:8788）或后端对单次请求体积另有限制**，超限即 413；客户端自动重试 → 再 413 → 表现为死循环。
教训：

1. **超长会话必须拆分**。一个会话做到 ~70 MB jsonl 就已经在悬崖边上，别赌。
2. 每个里程碑主动更新本 HANDOFF，新会话靠文件续接，不靠记忆。
3. 看到 413 第一反应：停止重试 → 把现场写进 HANDOFF → 开新会话。
4. 大文件（app.js 97 KB）避免整段贴进对话，用行号定位 + 局部修改。

## 七、已知的坑（务必先看）

1. **aapt2 会把 assets 路径压平**导致 WebView 找不到 `index.html`。`build-apk.ps1` 已内置修复（`-A` 指向空目录 + 手工写正斜杠 ZIP 路径），别绕过脚本。
2. 工作区 `android\SanguoDraw-debug.apk` 常被占用，回填失败可忽略，以 `D:\sanguodraw-android\` 产物为准。
3. `app.js` 是 96.8 KB / 1771 行单文件，改动前先 `Select-String` 定位函数段，**禁止整文件重写**（既是质量要求，也是防上下文爆炸）。
4. 生图服务为第三方中转（key 未入库），重新生成立绘见 `CARD_ART_PIPELINE.md`。
5. `小小武将` 目录是空的，别进去找代码；真正项目在 `sanguo-draw`。

## 八、新会话开场白（可直接复制）

> 接着做 `D:\codex 做小游戏\sanguo-draw` 的三国点将录抽卡项目，先读 `HANDOFF.md` 和 `README.md`。
> 按 HANDOFF 第五节优先级来：P0 真机卡顿、P0 十连闪烁，然后完成 P1 召唤 VFX 仪式升级（第四节有 19:00 档进度和验收清单）。
> 打包用 `scripts\build-apk.ps1`。每完成一项就把进度追加进 HANDOFF.md，别长聊。
