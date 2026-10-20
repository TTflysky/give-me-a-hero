# 给我一个英雄吧 · 三国点将录

手机竖屏优先的三国题材抽卡小游戏。厚卡面、开包演出、仙侠仪式召唤、48 位武将 × 4 档立绘，并带有 Android 原生热更新。

- Gitee：<https://gitee.com/tang-changxu/give-me-a-hero>
- 网页版当前源码版本：`v1.3.2`
- Android 安装包：`v1.2.0`（versionCode 4）；源码与热更新已到 `v1.3.2`，需重新构建 APK 才能带上视频与字体资源
- Android 最低版本：Android 7.0（API 24）
- 目标 SDK：35

![演出总览](docs/screenshots/overview-contact-sheet.jpg)

## 安装 APK

本地构建产物：

```text
D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.2.0.apk
```

安装命令：

```powershell
D:\android-sdk\platform-tools\adb.exe install -r "D:\codex 做小游戏\sanguo-draw\dist\给我一个英雄吧-v1.2.0.apk"
```

也可以把 APK 发到手机后直接安装。安装包使用本地 debug keystore 签名，适合真机测试，不作为正式商店签名。

## 热更新

安装 `v1.2.0` 后：

1. 首次联网启动会在后台检查 Gitee 上的更新清单。
2. 下载 `update/web-update.zip`，校验 SHA-256 后解压到应用私有目录。
3. 状态面板会显示“已下载，下次启动生效”。
4. 再次启动时自动加载 `v1.2.1`，无需重新安装 APK。

游戏内入口：首页 → 虎符 → 军需补给站 → “检查热更新”。

详细机制与发布流程见 [HOT_UPDATE.md](HOT_UPDATE.md)。

## 已实现

- 手机竖屏 / 桌面居中手机画框。
- 单抽、十连、十连 SR+ 保底、90 抽 UR 保底；不再首次十连赠送 UR。
- 未获得武将完全神秘化：首页 UP 与武将录只显示“？”，不泄露姓名、立绘、称号、阵营或列传。
- 稀有度调整为 UR 0.15% / SSR 1.85% / SR 10% / R 88%，十连只在未出 SR+ 时保底一位 SR。
- 48 位武将，每位包含称号、人物志、列传、阵营与兵种。
- 48 × 4 档独立立绘，共 192 张 WebP；另生成 192 张 256px 缩略图。
- 重复武将转将魂、星级成长、点将台等级、虎符恢复、每日补给与军报补给。
- 暗色虚空、双层符文阵、法印、裂隙、金蓝光柱、冲击波、电弧、符牌碎片、凤凰环与白金光环。
- Canvas DPR / 设备内存 / 核心数 / 实时帧间隔自适应画质降级。
- 召唤光效改为预渲染 mp4（`assets/vfx/summon-bg.mp4`，6.7s / 900x1600 / 60fps），硬件解码播放；卡面由 DOM 实时渲染叠加，视频未就绪时自动回退实时 CSS 光效。
- 内置马善政毛笔楷书（标题）与霞鹜文楷（正文）子集，合计约 736KB，均为 OFL 免费商用。
- 武将录扫光改用 transform 平移光带，替代每帧重算 conic-gradient 的金边旋转动画。
- 十连结果防重入和同帧切换，避免结算空白闪烁。
- 武将录懒加载缩略图；Service Worker 只预缓存应用壳，不再一次拉取全部基础立绘。
- Android 热更新：HTTPS 清单、SHA-256 校验、ZIP 路径校验、旧版本清理、失败回退。
- 本地存档、Web Audio 合成音效、震动反馈、PWA 离线与安装。

## 页面预览

| 蓄力 | 爆发 | 揭示 |
|---|---|---|
| ![](docs/screenshots/vfx-charge.jpg) | ![](docs/screenshots/vfx-burst.jpg) | ![](docs/screenshots/vfx-reveal.jpg) |

| 十连结算 | 热更新面板 | 神秘武将录 |
|---|---|---|
| ![](docs/screenshots/ten-pull-results.jpg) | ![](docs/screenshots/hot-update-panel.jpg) | ![](docs/screenshots/mystery-collection.jpg) |

| 神秘 UP | 新概率 |
|---|---|
| ![](docs/screenshots/mystery-home.jpg) | ![](docs/screenshots/new-rates.jpg) |

## 网页运行

```powershell
python -m http.server 4174
```

打开 <http://127.0.0.1:4174/>。

安卓真机网页调试：

```powershell
python -m http.server 4174 --bind 0.0.0.0
ipconfig
```

用手机 Chrome 访问 `http://电脑局域网IP:4174/`。

## 构建 APK

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
```

脚本会把 Android 源码同步到 `D:\sanguodraw-build`，避免 `aapt2` 无法处理中文路径；完成后输出到 `dist\`。

签名文件 `android\sanguodraw-debug.keystore` 不进入仓库。重新克隆后需放入自己的 keystore，或修改脚本使用你的签名配置。

## 发布热更新

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-hot-update.ps1 -VersionCode 5 -VersionName 1.2.1
git add update
git commit -m "release: hot update v1.2.1"
git push
```

脚本会生成：

- `update/web-update.zip`
- `update/update.json`（包含版本、URL、SHA-256 与更新说明）

## 调试 API

浏览器控制台：

```js
SanguoDraw.state()
SanguoDraw.addCurrency(20)
SanguoDraw.resetSave()
```

存档键：`sanguo-draw-demo-v2`

## 目录

```text
app.js                         游戏逻辑、VFX、热更新 UI
styles.css                     界面与召唤演出
index.html                     页面结构
assets/cards/                  192 张立绘
assets/cards/thumbs/           192 张缩略图
android/                       Android 源码
scripts/build-apk.ps1          APK 构建
scripts/build-hot-update.ps1   热更新包构建
update/                        Gitee 在线更新清单与 ZIP
HOT_UPDATE.md                  热更新文档
```

## 真机验收建议

- 低端机开十连，观察蓄力到结果页是否掉帧或闪黑。
- 检查虎符、补给站“检查热更新”的状态文案。
- 确认未获得武将只在武将录显示“？”，首页 UP 也不泄露身份。
- 安装 `v1.2.0` 后联网启动一次，退出再进入，确认版本变为“热更新 v1.2.1”。
- 测试四档立绘在抽卡、武将录、详情页的切换。
- 测试弱网与断网启动：APK 内置资源仍能正常进入游戏。
