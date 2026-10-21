# Android 热更新说明

当前 APK：`v1.3.4` / versionCode `14`
当前热更新：`v1.3.5` / versionCode `15`
最低兼容 APK：versionCode `14`

## 加载方式

1. APK 启动后先检查私有目录中是否存在完整的已启用热更新。
2. 若存在且必需资源齐全，WebView 直接加载：

   ```text
   file://<应用私有目录>/hotupdate/v<versionCode>/index.html?android=1&hot=<versionCode>
   ```

3. 若热更新缺失资源、目录损坏或版本无效，立即回退到：

   ```text
   file:///android_asset/www/index.html?android=1&hot=0
   ```

4. 应用启动约 1.2 秒后，后台请求 Gitee 清单：

   ```text
   https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json
   ```

5. 若远端版本更高，下载 `web-update.zip`，校验 SHA-256，解压到 `.staging-<code>`。
6. 由于热更新 ZIP 只包含网页壳，原生层会从 APK 的 `assets/www/assets/*` 递归补齐缺少的图片、视频、字体和 UI 资源；已有文件不会被覆盖。
7. 必需资源校验通过后才切换到新版本。下次启动生效，不打断当前抽卡流程。

## 必需资源校验

以下任一文件缺失或为空时，该热更新会被判定为损坏，不会启用：

```text
index.html
app.js
styles.css
assets/vfx/summon-bg.mp4
assets/cards/lubu-god.webp
assets/cards/thumbs/lubu-god.webp
assets/fonts/wenkai-subset.woff2
assets/ui/parchment-dark.jpg
```

这防止出现“热更新版本已显示，但人物图和视频全部 404，随后回退重型特效导致卡顿频闪”的问题。

## 清单格式

`update/update.json`：

```json
{
  "versionCode": 15,
  "versionName": "1.3.5",
  "minAppVersionCode": 14,
  "publishedAt": "2026-10-21T00:00:00Z",
  "zipUrl": "https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/web-update.zip",
  "sha256": "下载包的 SHA-256",
  "notes": "召唤改为特效先行、高潮后翻牌；修复热更新资源路由；固定基础稀有度防升格；测试期虎符无限"
}
```

| 字段 | 作用 |
|---|---|
| `versionCode` | 热更新版本，必须高于当前生效版本 |
| `versionName` | 界面显示版本 |
| `minAppVersionCode` | 允许接收该热更新的最低 APK 版本 |
| `zipUrl` | 更新 ZIP 的 HTTPS 地址 |
| `sha256` | ZIP 完整性校验值 |
| `notes` | 更新说明 |

## 安全限制

- 仅通过 HTTPS 下载。
- 清单最大 256 KB，更新包最大 30 MB。
- 使用 SHA-256 校验 ZIP。
- 拒绝绝对路径和 `..` 目录穿越。
- 每个文件必须落在热更新目录的 canonical path 内。
- 只更新 Web 资源，不加载 DEX、SO 或任何原生可执行文件。
- 旧热更新目录在新版本启用后清理。
- 热更新加载 `file://` 页面时继续使用原存储域，不清空 `localStorage` 存档。

## 游戏内入口

```text
首页 → 虎符 → 军需补给站 → 检查热更新
```

常见状态：

- `正在检查 Gitee…`
- `已是最新版本 v1.3.5`
- `v1.3.5 已下载，下次启动生效`
- `热更新失败：<原因>`

生效后 `CLIENT` 会显示“热更新 1.3.5”。

## 发布新热更新

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-hot-update.ps1 `
  -VersionCode 15 `
  -VersionName 1.3.5 `
  -Notes "召唤改为特效先行、高潮后翻牌；修复热更新资源路由；固定基础稀有度防升格；测试期虎符无限"

git add update
git commit -m "release: hot update v1.3.5"
git push origin main
```

发布后确认 Gitee raw 清单可访问：

```text
https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json
```

修改 Java、Manifest、图标、权限或新增原生能力时，必须重新构建并安装 APK；热更新只能替换 Web 资源。