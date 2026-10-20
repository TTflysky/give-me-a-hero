# 三国点将录 / 给我一个英雄吧 · 交接文档

> 最近更新：**2026-10-20 21:45**
> Gitee：<https://gitee.com/tang-changxu/give-me-a-hero>
> 当前源码：`v1.2.1` / versionCode `5`
> 当前可直接安装 APK：`v1.2.0` / versionCode `4`，首次联网后热更新到 `v1.2.1`

---

## 一、当前状态

原优化清单中，除“真实低端安卓设备最终帧率确认”外，其余代码工作均已完成。

- 召唤 VFX 前半段与后半段已接通。
- 十连结果闪烁已改为同帧填充，并加入防重入。
- 自适应粒子、DPR 降级、缩略图和 Service Worker 精简已完成。
- Android 原生热更新已实现并通过编译。
- APK 已构建、签名并通过 `apksigner verify`。
- 浏览器手机尺寸回放无 JS 报错。
- 当前没有连接安卓真机，因此最终真机帧率与热更新落地效果仍需用户设备验收。

## 二、关键路径

| 用途 | 路径 |
|---|---|
| 项目源码 | `D:\codex 做小游戏\sanguo-draw` |
| APK（热更新演示版） | `D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.2.0.apk` |
| APK（通用别名） | `D:\codex 做小游戏\sanguo-draw\dist\SanguoDraw-debug.apk` |
| 热更新清单 | `D:\codex 做小游戏\sanguo-draw\update\update.json` |
| 热更新包 | `D:\codex 做小游戏\sanguo-draw\update\web-update.zip` |
| APK 构建 | `scripts\build-apk.ps1` |
| 热更新构建 | `scripts\build-hot-update.ps1` |
| 热更新说明 | `HOT_UPDATE.md` |
| 演出截图 | `docs\screenshots\` |

## 三、已完成的优化

### 神秘武将与卡池

- 未获得武将不再渲染立绘、姓名、称号、阵营或列传。
- 首页 UP 武将在获得前同样显示“？？？ / 未知”。
- 武将录卡面改为统一的“未识之将”问号卡背。
- 首十必出 UR 已移除。
- 概率调整为 UR 0.15% / SSR 1.85% / SR 10% / R 88%。
- 十连只有在前九抽均未出 SR+ 时，最后一位补 SR。

### VFX

- 暗色虚空、双层符文阵、法印、裂隙、金蓝光柱。
- 蓄力、爆发、揭示、淡出完整时间线。
- 爆发阶段同步触发：
  - `rune-array-release`
  - `rift-tear`
  - `light-pillar-burst`
  - 冲击波、闪白、屏幕震动
- 新增 Canvas 电弧与符牌碎片。
- 新增白金光环和旋转圣印。
- 移除旧 Canvas 三凤凰轮廓，保留 CSS 凤凰环。
- 仪式阵在揭示阶段实际淡至 `0.16`。
- 实测类名与动画：
  - `summon-ritual is-visible is-bursting`
  - `rune-array-release`
  - `rift-tear`
  - `light-pillar-burst`

### 性能

- 192 张 256px WebP 缩略图。
- 武将录只加载缩略图。
- Service Worker 只预缓存应用壳，不预缓存全部基础立绘。
- Canvas DPR 按设备能力限制。
- 粒子数按内存、核心数、DPR分级。
- 运行中根据帧间隔继续降级。
- 合并两个 1 秒计时器。
- 召唤结束取消 RAF 和所有 VFX 定时器。

### 十连结算

- `currentPull.resultsShown` 防重入。
- 结果卡片先填充 DOM，再切换显示。
- 结果页使用 `results-panel-enter` 过渡。
- 不再出现结果卡从 `opacity:0` 等待下一次渲染的空白帧。

## 四、热更新

- 原生 `HotUpdateManager`。
- Gitee 清单：
  `https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json`
- 功能：
  - HTTPS
  - SHA-256
  - ZIP 路径穿越防护
  - 30 MB 上限
  - 私有目录版本化
  - 旧版本清理
  - 内置资源回退
  - 同源 `file://` 拦截，保留 localStorage
  - 下次启动生效
- 游戏内入口：虎符 → 军需补给 → 检查热更新。
- APK `v1.2.0` 首次启动会下载 `v1.2.1`，第二次启动生效。

## 五、待用户真机验收

1. 安装 `dist\给我一个英雄吧-v1.2.0.apk`。
2. 首次联网启动，进入军需补给，确认显示热更新下载状态。
3. 退出并重新打开，确认 CLIENT 显示“热更新 v1.2.1”。
4. 跑十连，观察低端机帧率与结尾切换。
5. 检查音效、触觉、四档立绘切换和断网启动。

连接手机后可用：

```powershell
D:\android-sdk\platform-tools\adb.exe devices -l
D:\android-sdk\platform-tools\adb.exe install -r "D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.2.0.apk"
```

## 六、构建

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\build-hot-update.ps1
```

`aapt2` 对中文路径不稳定，APK 脚本会自动同步到 `D:\sanguodraw-build`。

## 七、已知注意项

1. `android\sanguodraw-debug.keystore` 不入库，正式发布前替换正式签名。
2. 热更新只改 Web 资源；修改 Java/Manifest/原生能力必须重新发 APK。
3. Gitee raw 地址必须在仓库公开且 `main` 分支已推送后才能访问。
4. 改 Web 资源后必须重新运行 `build-hot-update.ps1`，否则 SHA-256 不匹配。
5. 资源图片继续更新时，应同步重新生成 `assets\cards\thumbs`。
