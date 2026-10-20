# Android 热更新说明

本项目使用 Android 原生层下载并覆盖 Web 资源，不依赖 WebView 跨域，也不下载可执行 DEX/Native 代码。

## 工作方式

1. APK 启动后加载内置入口：

   ```text
   file:///android_asset/www/index.html?android=1&hot=<activeVersion>
   ```

2. `HotUpdateManager` 在后台请求：

   ```text
   https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json
   ```

3. 如果清单版本高于 APK 版本或当前热更新版本，则下载 `web-update.zip`。
4. 使用清单中的 SHA-256 校验下载包。
5. 解压到应用私有目录 `files/hotupdate/v<versionCode>/`。
6. 在同源 `file:///android_asset/www/` 请求上做拦截：
   - 热更新目录存在同名文件时读取新文件；
   - 不存在时回退到 APK 内置资源。
7. 下次启动自动生效，不打断当前抽卡过程。

这样 `localStorage` 仍使用原来的 `file://` 存储域，不会因为切换资源目录而丢档。

## 清单格式

`update/update.json`：

```json
{
  "versionCode": 3,
  "versionName": "1.1.1",
  "minAppVersionCode": 2,
  "publishedAt": "2026-10-20T13:40:13.4678892Z",
  "zipUrl": "https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/web-update.zip",
  "sha256": "下载包的 SHA-256",
  "notes": "更新说明"
}
```

字段说明：

| 字段 | 作用 |
|---|---|
| `versionCode` | 热更新版本，必须大于当前生效版本 |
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
- 热更新资源损坏或不存在时，启动阶段仍可回退到 APK 内置文件。
- 旧热更新目录会在新版本启用后清理。

## 游戏内状态

入口：

```text
首页 → 虎符 → 军需补给站 → 检查热更新
```

状态：

- `正在检查 Gitee…`
- `已是最新版本`
- `v1.1.1 已下载，下次启动生效`
- `热更新失败：<原因>`

热更新生效后，`CLIENT` 一栏会显示“热更新 v1.1.1”。

## 发布新热更新

1. 修改 `index.html`、`app.js`、`styles.css` 等 Web 文件。
2. 提升版本号并生成包：

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\build-hot-update.ps1 `
     -VersionCode 4 `
     -VersionName 1.1.2 `
     -Notes "本次更新说明"
   ```

3. 检查 `update\update.json` 中的版本、URL、SHA-256。
4. 提交并推送：

   ```powershell
   git add update
   git commit -m "release: hot update v1.1.2"
   git push
   ```

5. 在浏览器或手机直接访问 raw 清单，确认 Gitee 能正常返回：

   ```text
   https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json
   ```

6. 安装旧 APK 的玩家下次启动时会自动检查。

## 当前演示版本

- 安装包：`v1.1.0` / versionCode `2`
- 在线热更新：`v1.1.1` / versionCode `3`
- 第一次启动下载，第二次启动生效。

## 重新构建 APK

热更新只替换 Web 资源，不改变 Android 原生代码或权限。如果修改了 Java、Manifest、图标或新增原生能力，必须重新发 APK。

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-apk.ps1
```
