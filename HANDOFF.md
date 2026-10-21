# 交接说明

> 更新时间：2026-10-21
> 工作区：`D:\codex 做小游戏\sanguo-draw`
> 源码 / APK：`v1.3.3` / versionCode `13`
> 热更新：`v1.3.4` / versionCode `14`，最低 APK `13`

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
- `minAppVersionCode` 提升到 `13`，旧 APK 不会误收依赖新原生代码的更新。

### 网页与游戏

- `TEST_MODE = true`，虎符显示 `∞`，单抽、十连、再来一包均不扣虎符。
- 补给站显示测试期无限供应，不再提示领取补给。
- 概率：UR `0.10%` / SSR `0.90%` / SR `5%` / R `94%`。
- 已移除十连 SR+ 额外保底，仅保留 90 抽神将保底。
- 稀有度固定为卡池基础品阶；重复武将只提升星级，不再把凡卡/良将升级显示成 UR/SSR。
- 未获得武将仍完全神秘化，不泄露姓名、立绘、阵营、称号或列传。
- 视频就绪时只使用硬件解码视频，不启动 Canvas/CSS 重型光效。
- 进入结果页、跳过演出、关闭抽卡时暂停并复位视频。
- CSS/JS 查询版本统一为 `1.3.3`，Service Worker 缓存同步升级。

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
dist\给我一个英雄吧-v1.3.3.apk
dist\SanguoDraw-debug.apk
```

安装时保留存档：

```powershell
D:\android-sdk\platform-tools\adb.exe install -r `
  "D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.3.3.apk"
```

## 真机验收清单

1. 首次启动不再加载损坏的 `hotupdate/v12`。
2. 首页、武将录、单抽、十连、结果页可正常滚动和切换。
3. 人物图 `naturalWidth > 0`。
4. 召唤视频 `readyState >= 2`。
5. 十连开包后出现 `.is-video-mode`，播放期间 Canvas 不运行帧循环。
6. 虎符显示 `∞`，连续抽取不减少。
7. 未获得英雄仍全部为问号。
8. 热更新下载 `v14` 后重启，资源仍完整，存档不丢失。

## 当前设备状态

ADB 曾识别设备：

- 型号：`HUAWEI ALN-AL00`
- 序列号：`2VD0224130000177`

若 `adb devices -l` 为空，需要重新连接 USB 并确认已开启 USB 调试。