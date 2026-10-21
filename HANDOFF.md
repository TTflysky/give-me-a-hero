# 交接说明

> 更新时间：2026-10-21
> 工作区：`D:\codex 做小游戏\sanguo-draw`

## 当前状态（2026-10-21 16:04，v1.3.7 待发布）

用户补充反馈：卡顿和黑块出现在**十连结束后的卡片展示阶段**；“武将录”立绘约一半被渐变压暗。

已确认本次不是资源缺失：设备加载 `hotupdate/v16/index.html?android=1&hot=16`，视频 `readyState=4`，卡图路径正确，字体已加载，坏图 0。根因在结果页与 CSS：

1. `refreshResultsPresentation()` 在结果页切换后将 10 张 `.card-art__image` 的背景图清空约两帧，再恢复，直接造成黑块闪烁。
2. 结果页同时持续运行 43 个动画：30 个星火、9 个卡面光晕、3 个背景转光，另加 10 个卡面扫光，导致 WebView 合成器压力过高。
3. 武将录卡片遮罩从 26% 高度就开始压暗，47% 已达到 80% 不透明度，确实遮住了近半立绘。

修复已落在工作区（尚未推送）：

- `openPack()` 在视频演出期间预热并解码全部结果卡图；`showResults()` 不再清空卡图。
- 结果页禁用星火、光晕、卡面扫光等持续动画；隐藏的首页/召唤背景转光暂停；面板入场改为纯透明度过渡。
- 武将录扫光只对视口内卡片启用；遮罩起点下移到 48%，主要文字区从 75% 后才明显压暗。
- 版本提升为 `v1.3.7` / hot versionCode `17`；热更新 ZIP 已生成。

真机验证（用本机 HTTPS 隧道跑同一份 v1.3.7 代码，设备 CDP 操作）：

- 十连结果 10/10 卡图同时存在，逐帧录屏未再出现卡片区域黑块。
- 结果页空闲帧耗时 P50 `18ms`，jank `0%`；修复前同机 P50 `28ms`，jank `81.8%`。
- 武将录已获得列表截图中，面部与上半身完整可见，渐变只覆盖底部信息区。

产物：

```text
update/web-update.zip
versionCode: 17
versionName: 1.3.7
SHA-256: 4519241b31c51299f909729ce63d8b4c30de38dbdd28a9e25d6bfeef975e80a5
```

剩余动作：提交并推送 Gitee `main`，用户冷启动让 v1.3.7 生效后复测十连结果页。

## 版本记录

> APK：`v1.3.5` / versionCode `15`
> 在线热更新：`v1.3.6` / versionCode `16`
> 待发布热更新：`v1.3.7` / versionCode `17`，最低 APK `15`

## 本次卡顿根因

此前在线热更新 `v12` 只包含网页壳文件，但 WebView 直接加载了：

```text
/data/user/0/com.codex.sanguodraw/files/hotupdate/v12/
```

该目录没有 `assets/*`，导致：

- 人物图 404：`assets/cards/lubu-god.webp`
- 召唤视频 404：`assets/vfx/summon-bg.mp4`（`readyState=0`）
- 字体与 UI 纹理缺失
- 视频不可用后回退到重型 CSS/Canvas 演出，表现为卡顿和频闪

APK 内置的同一批资源经 CDP 验证正常。

## 已完成的修复

### 原生热更新

- 热更新启用前校验 8 个必需资源。
- 缺少任何必需资源时，热更新版本返回 `0`，启动直接回退 APK 内置资源。
- 解压新热更新后，递归从 APK `assets/www/assets/*` 补齐缺失文件。
- 不覆盖热更新 ZIP 中自带的同名新资源。
- 损坏版本不再显示为已启用。
- `minAppVersionCode` 提升到 `14`，旧 APK 不会误收依赖新原生代码的更新。

### 网页与游戏

- `TEST_MODE = true`，虎符显示 `∞`，单抽、十连、再来一包均不扣虎符。
- 补给站显示测试期无限供应，不再提示领取补给。
- 概率：UR `0.10%` / SSR `0.90%` / SR `5%` / R `94%`。
- 已移除十连 SR+ 额外保底，仅保留 90 抽神将保底。
- 稀有度固定为卡池基础品阶；重复武将只提升星级，不再把凡卡/良将升级显示成 UR/SSR。
- 未获得武将仍完全神秘化，不泄露姓名、立绘、阵营、称号或列传。
- 视频就绪时只使用硬件解码视频，不启动 Canvas/CSS 重型光效。
- 进入结果页、跳过演出、关闭抽卡时暂停并复位视频。
- CSS/JS 查询版本统一为 `1.3.4`，Service Worker 缓存同步升级。

## 关键文件

| 用途 | 路径 |
|---|---|
| 热更新原生实现 | `android/java/com/codex/sanguodraw/HotUpdateManager.java` |
| WebView 入口 | `android/java/com/codex/sanguodraw/MainActivity.java` |
| 游戏逻辑 | `app.js` |
| Android 清单 | `android/AndroidManifest.xml` |
| APK 构建 | `scripts/build-apk.ps1` |
| 热更新构建 | `scripts/build-hot-update.ps1` |
| 热更新说明 | `HOT_UPDATE.md` |

## 构建

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
```

预期产物：

```text
dist\给我一个英雄吧-v1.3.4.apk
dist\SanguoDraw-debug.apk
```

安装时保留存档：

```powershell
D:\android-sdk\platform-tools\adb.exe install -r `
  "D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.3.4.apk"
```

## 真机验收结果（2026-10-21）

设备：`HUAWEI ALN-AL00` / `2VD0224130000177`
安装方式：`adb install -r`，未清数据。

### APK `v1.3.4` / versionCode `14`

- 首次启动自动拒绝损坏的 `hotupdate/v12`，加载 `file:///android_asset/www/index.html?android=1&hot=0`。
- 人物图：`lubu-god.webp` 为 `640×960`；缩略图为 `256×384`。
- 视频：`readyState=4`，内置资源路径正常。
- 单抽、十连均不扣虎符；`state.currency` 保持 `120`，界面显示 `∞`。
- 单抽验证：典韦 `SR`，结果页 1 张卡，视频结束后正确暂停复位。
- 十连验证：结果包含 4 张 SR + 6 张 R；所有 10 张立绘加载成功。
- 稀有度固定为基础品阶；5 星重复卡仍显示原品阶。
- 武将录锁定卡全部只显示“？ / 未识之将”，不含姓名、立绘、阵营或列传。

### 热更新 `v1.3.5` / versionCode `15`

- 公网清单与 ZIP 均从 Gitee 返回 `200`，远端 ZIP SHA-256 匹配。
- 游戏内下载成功，状态显示“v1.3.5 已下载，下次启动生效”。
- 重启后加载：

```text
file:///data/user/0/com.codex.sanguodraw/files/hotupdate/v15/index.html?android=1&hot=15
```

- 热更新目录内人物图、缩略图、字体、视频均由 APK 自动补齐。
- 热更新视频：`readyState=4`，路径为 `hotupdate/v15/assets/vfx/summon-bg.mp4`。
- 十连演出：`.is-video-mode=true`、`.is-cinematic=false`、Canvas `display:none`。
- 热更新后十连实测为 10 张 R，视频结束正常切换结果页。
- 重启前后存档一致：`totalPulls=224`、`owned=31`、`currency=120`、`pity=67`。

## 发布信息

- Gitee：<https://gitee.com/tang-changxu/give-me-a-hero>
- 修复提交：`d083cca`
- 热更新提交：`22fb37f`
- APK SHA-256：`8b4b8de054337605101b1759f56d59e0e443411d6fefcd399c52c5c14cb8ba39`
- 热更新 ZIP SHA-256：`41771ea0d6add19bfdb182f958ce6eeb261e0bbd3ad08cc8bc9812da06c52424`

## 验收截图

```text
screen-v1.3.4.png
screen-v1.3.4-video.png
screen-v1.3.5-results-fresh.png
screen-v1.3.4-collection.png
screen-v1.3.5-hot-update.png
screen-v1.3.5-contact-sheet.jpg
```