# 三国点将录 · SANGUO DRAW

手机竖屏优先的三国题材抽卡网页 Demo。视觉参考 Balatro 的厚卡面、粗描边、满屏数字反馈与开包爽感，但使用朱红、墨黑、鎏金的三国街机语言。

> **接手这个项目前请先读 [HANDOFF.md](./HANDOFF.md)** —— 里面有当前任务优先级、VFX 升级进度、打包脚本说明，以及两次会话"循环"事故的根因与规避纪律。本 README 只描述产品本身，不记录进度。

## 运行

```powershell
python -m http.server 4174
```

打开 `http://127.0.0.1:4174/`。

安卓真机测试时，在电脑上执行：

```powershell
python -m http.server 4174 --bind 0.0.0.0
ipconfig
```

然后用安卓 Chrome 访问 `http://电脑局域网IP:4174/`。通过 HTTPS 部署后可作为 PWA 安装到桌面，当前已经包含 Manifest、Service Worker 与离线缓存。

## 打包 APK

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
D:\android-sdk\platform-tools\adb.exe install -r "D:\sanguodraw-android\SanguoDraw-debug.apk"
```

产物以 `D:\sanguodraw-android\` 为准（工作区 `android\` 下的副本常被占用）。**务必用脚本打包**，aapt2 会压平 assets 路径导致 WebView 启动崩溃，脚本已内置修复。

## Demo 已实现

- 手机竖屏 / 桌面居中手机画框
- 首次十连必出 UR 无双神将「吕布」；单抽 / 十连，十连必得 SR+
- UR、SSR、SR、R 四档稀有度与对应卡面颜色
- UR/SSR 仙侠召唤 VFX：鎏金云纹法阵、金丝粒子聚拢、金红冲击波、玉质卡牌翻转、金凤凰环绕、轮廓扫光、镜头推进、屏幕震动与音效触觉反馈
- **召唤仪式阵升级（进行中）**：暗色虚空 + 双层符文阵（天地风雷火山军破 / 乾坤离坎）+ 次元裂隙，预览见 `preview-ritual\`；验收标准与剩余演出清单见 HANDOFF.md 第四节
- 高 DPI Canvas + requestAnimationFrame 60fps 粒子系统
- 首批 48 位三国武将，每位拥有独立称号、人物志、列传、阵营与兵种
- 重复武将自动转化为将魂，并累计星级
- 卡面鎏金旋转边框、金色闪点与稀有度光效
- 武将录卡面直接展示人物志
- 虎符耗尽后打开军需补给站：每日 +20、军报 +10、每 3 分钟自动恢复 1 枚
- 48 位角色四档独立立绘（凡 / 极品 / 仙品 / 神，共 192 张 WebP）全部生成并接入
- 点将台等级与经验条，升级奖励虎符
- 武将录、稀有度筛选、只看已获得、武将详情
- 点将战报与历史记录
- 本地存档、Web Audio 合成音效、Android PWA 安装与离线缓存

## 调试

浏览器控制台可用：

```js
SanguoDraw.state()
SanguoDraw.addCurrency(20)
SanguoDraw.resetSave()
```

存档键：`sanguo-draw-demo-v1`

## 卡面生图

详见 [CARD_ART_PIPELINE.md](./CARD_ART_PIPELINE.md)。卡面已生成并接入，fallback SVG 仅保留为图片加载失败时的兜底。

## 四档立绘

- 凡卡：`assets/cards/{id}.webp`
- 极品卡：`assets/cards/{id}-excellent.webp`
- 仙品卡：`assets/cards/{id}-immortal.webp`
- 神卡：`assets/cards/{id}-god.webp`

卡牌评级随星级提升，详情页提供四档立绘鉴赏。

## 立绘进度

- 基础立绘：48 / 48
- 神卡形态：48 / 48
- 仙品形态：48 / 48
- 极品形态：48 / 48

## 古风 UI

- 暗古棕做旧羊皮纸纹理 + 细微噪点 + 暗角
- 双层青铜鎏金雕花边框，模块内层细金线
- 标题鎏金大宋字、虎符玉佩、青铜经验条
- 放大版烽火吕布 Banner、火漆 UP、Banner 内倒计时
- 暗红龙纹十连按钮、羊皮纸单抽按钮、青铜保底进度
- 武将录、详情、补给站与底栏统一古风材质

## 协作纪律（防循环，写给下一个 agent）

1. **进度写进 HANDOFF.md，不写进对话。** 每完成一个里程碑就追加，新会话靠文件续接。
2. **改 `app.js`（96.8 KB / 1771 行）前先 `Select-String` 定位行号，局部修改**，禁止整文件重写或整段贴入对话。
3. **看到 `413 Payload Too Large` 或上下文窗口缩到 100000**：立刻停止重试，把现场写进 HANDOFF.md，提醒用户开新会话。
4. 会话文件（`~/.codex/sessions/**/*.jsonl`）超过 ~50 MB 就该主动交接了。
