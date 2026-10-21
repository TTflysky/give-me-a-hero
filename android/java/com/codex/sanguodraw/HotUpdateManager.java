package com.codex.sanguodraw;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceResponse;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

final class HotUpdateManager {
    private static final String MANIFEST_URL = "https://gitee.com/tang-changxu/give-me-a-hero/raw/main/update/update.json";
    private static final String PREFS = "sanguo_hot_update";
    private static final long AUTO_CHECK_INTERVAL_MS = 5L * 60L * 1000L;
    private static final int MAX_MANIFEST_BYTES = 256 * 1024;
    private static final long MAX_ZIP_BYTES = 30L * 1024L * 1024L;
    private static final String[] REQUIRED_HOT_ASSETS = {
            "index.html",
            "app.js",
            "styles.css",
            "assets/vfx/summon-bg.mp4",
            "assets/cards/lubu-god.webp",
            "assets/cards/thumbs/lubu-god.webp",
            "assets/fonts/wenkai-subset.woff2",
            "assets/ui/parchment-dark.jpg"
    };

    interface Callback {
        void onStatus(String message);
        void onResult(String message, boolean success);
        void onDownloaded(String versionName, String notes);
    }

    private final Context context;
    private final SharedPreferences prefs;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final AtomicBoolean checking = new AtomicBoolean(false);

    HotUpdateManager(Context context) {
        this.context = context.getApplicationContext();
        this.prefs = this.context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    int getActiveVersionCode() {
        int version = storedActiveVersionCode();
        if (version <= 0 || !isHotUpdateComplete(versionDir(version))) return 0;
        try {
            // 安装新版 APK 后优先使用 APK 内置资源，避免同版本或旧热更新继续覆盖。
            if (version <= installedVersionCode()) return 0;
        } catch (Exception ignored) {
            // 包信息读取失败时保持现有安全校验结果。
        }
        return version;
    }

    String getActiveVersionName() {
        return getActiveVersionCode() > 0 ? prefs.getString("active_version_name", "") : "";
    }

    File getActiveRoot() {
        int version = getActiveVersionCode();
        return version > 0 ? versionDir(version) : null;
    }

    private int storedActiveVersionCode() {
        return prefs.getInt("active_version_code", 0);
    }

    private static boolean isHotUpdateComplete(File root) {
        if (root == null || !root.isDirectory()) return false;
        for (String relativePath : REQUIRED_HOT_ASSETS) {
            File required = new File(root, relativePath);
            if (!required.isFile() || required.length() <= 0L) return false;
        }
        return true;
    }

    WebResourceResponse interceptRequest(Uri uri) {
        if (uri == null || !"file".equals(uri.getScheme())) return null;
        String path = uri.getPath();
        String prefix = "/android_asset/www/";
        if (path == null || !path.startsWith(prefix)) return null;
        String relative = path.substring(prefix.length());
        if (relative.isEmpty() || relative.contains("..") || relative.startsWith("/")) return null;
        File root = getActiveRoot();
        if (root == null) return null;
        try {
            File candidate = new File(root, relative);
            String canonicalRoot = root.getCanonicalPath() + File.separator;
            String canonicalFile = candidate.getCanonicalPath();
            if (!canonicalFile.startsWith(canonicalRoot) || !candidate.isFile()) return null;
            InputStream stream = new BufferedInputStream(new FileInputStream(candidate));
            String mime = mimeType(relative);
            WebResourceResponse response = new WebResourceResponse(mime, "UTF-8", stream);
            response.setStatusCodeAndReasonPhrase(200, "OK");
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache, no-store, must-revalidate");
            headers.put("Pragma", "no-cache");
            response.setResponseHeaders(headers);
            return response;
        } catch (IOException ignored) {
            return null;
        }
    }

    void checkForUpdates(boolean force, Callback callback) {
        long now = System.currentTimeMillis();
        long last = prefs.getLong("last_check", 0L);
        if (!force && last > 0L && now - last < AUTO_CHECK_INTERVAL_MS) {
            result(callback, "已是最新版本", true);
            return;
        }
        if (!checking.compareAndSet(false, true)) {
            result(callback, "热更新正在检查中", true);
            return;
        }
        status(callback, "正在检查 Gitee…");
        executor.execute(new Runnable() {
            @Override
            public void run() {
                performUpdateCheck(callback);
            }
        });
    }

    private void performUpdateCheck(Callback callback) {
        File tempZip = null;
        try {
            JSONObject manifest = fetchManifest();
            int remoteCode = manifest.getInt("versionCode");
            String remoteName = manifest.optString("versionName", "#" + remoteCode);
            int minAppVersion = manifest.optInt("minAppVersionCode", 0);
            String notes = manifest.optString("notes", "");
            int installedCode = installedVersionCode();
            int activeCode = getActiveVersionCode();
            if (minAppVersion > installedCode) {
                result(callback, "此更新需要先安装新版 APK", false);
                return;
            }
            if (remoteCode <= Math.max(installedCode, activeCode)) {
                prefs.edit().putLong("last_check", System.currentTimeMillis()).apply();
                result(callback, "已是最新版本 v" + remoteName, true);
                return;
            }

            String zipUrl = manifest.getString("zipUrl");
            String expectedHash = manifest.getString("sha256").toLowerCase(Locale.US);
            tempZip = new File(context.getCacheDir(), "hot-update-" + remoteCode + ".zip");
            downloadFile(zipUrl, tempZip);
            String actualHash = sha256(tempZip);
            if (!actualHash.equalsIgnoreCase(expectedHash)) {
                throw new IOException("热更新校验失败");
            }

            File target = versionDir(remoteCode);
            File staging = new File(context.getFilesDir(), "hotupdate/.staging-" + remoteCode);
            deleteRecursive(staging);
            if (!staging.mkdirs() && !staging.isDirectory()) throw new IOException("无法创建热更新目录");
            extractZip(tempZip, staging);
            // 热更新 ZIP 只携带网页脚本；人物图、视频、字体等大资源从当前 APK 补齐。
            // 仅复制缺失文件，绝不覆盖更新包中的新版本资源。
            copyMissingAssets("www/assets", new File(staging, "assets"));
            if (!isHotUpdateComplete(staging)) throw new IOException("热更新资源不完整");
            deleteRecursive(target);
            if (!staging.renameTo(target)) throw new IOException("无法启用热更新");
            prefs.edit()
                    .putInt("active_version_code", remoteCode)
                    .putString("active_version_name", remoteName)
                    .putString("active_notes", notes)
                    .putLong("last_check", System.currentTimeMillis())
                    .apply();
            cleanupOldVersions(remoteCode);
            downloaded(callback, remoteName, notes);
        } catch (Exception error) {
            result(callback, "热更新失败：" + safeMessage(error), false);
        } finally {
            if (tempZip != null && tempZip.exists()) tempZip.delete();
            checking.set(false);
        }
    }

    void shutdown() {
        executor.shutdownNow();
    }

    private JSONObject fetchManifest() throws Exception {
        HttpURLConnection connection = null;
        try {
            connection = openConnection(MANIFEST_URL);
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
            byte[] payload = readLimited(connection.getInputStream(), MAX_MANIFEST_BYTES);
            return new JSONObject(new String(payload, StandardCharsets.UTF_8));
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void downloadFile(String sourceUrl, File target) throws Exception {
        HttpURLConnection connection = null;
        try {
            connection = openConnection(sourceUrl);
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) throw new IOException("下载失败 HTTP " + code);
            long length = connection.getContentLengthLong();
            if (length > MAX_ZIP_BYTES) throw new IOException("热更新包过大");
            File parent = target.getParentFile();
            if (parent != null && !parent.exists() && !parent.mkdirs()) throw new IOException("无法创建下载目录");
            try (InputStream input = new BufferedInputStream(connection.getInputStream());
                 FileOutputStream output = new FileOutputStream(target)) {
                byte[] buffer = new byte[16 * 1024];
                long total = 0L;
                int read;
                while ((read = input.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_ZIP_BYTES) throw new IOException("热更新包过大");
                    output.write(buffer, 0, read);
                }
            }
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private HttpURLConnection openConnection(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(30000);
        connection.setInstanceFollowRedirects(true);
        connection.setRequestProperty("User-Agent", "SanguoDraw-HotUpdate/1.0");
        connection.setRequestProperty("Accept", "application/json, application/zip, */*");
        return connection;
    }

    private void extractZip(File zipFile, File destination) throws IOException {
        try (ZipInputStream zip = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            byte[] buffer = new byte[16 * 1024];
            while ((entry = zip.getNextEntry()) != null) {
                String name = entry.getName().replace('\\', '/');
                if (name.startsWith("/") || name.contains("..")) throw new IOException("非法更新路径");
                File output = new File(destination, name);
                String rootPath = destination.getCanonicalPath() + File.separator;
                if (!output.getCanonicalPath().startsWith(rootPath)) throw new IOException("非法更新路径");
                if (entry.isDirectory()) {
                    if (!output.mkdirs() && !output.isDirectory()) throw new IOException("无法创建目录");
                } else {
                    File parent = output.getParentFile();
                    if (parent != null && !parent.exists() && !parent.mkdirs()) throw new IOException("无法创建目录");
                    try (BufferedOutputStream stream = new BufferedOutputStream(new FileOutputStream(output))) {
                        int read;
                        while ((read = zip.read(buffer)) != -1) stream.write(buffer, 0, read);
                    }
                }
                zip.closeEntry();
            }
        }
    }

    private void copyMissingAssets(String assetPath, File destination) throws IOException {
        if (!destination.exists() && !destination.mkdirs() && !destination.isDirectory()) {
            throw new IOException("无法创建热更新资源目录");
        }
        String[] children = context.getAssets().list(assetPath);
        if (children == null) return;
        for (String child : children) {
            if (child == null || child.isEmpty()) continue;
            String childAssetPath = assetPath + "/" + child;
            File destinationChild = new File(destination, child);
            String[] nested = context.getAssets().list(childAssetPath);
            if (nested != null && nested.length > 0) {
                if (destinationChild.exists() && !destinationChild.isDirectory()) continue;
                copyMissingAssets(childAssetPath, destinationChild);
            } else if (!destinationChild.exists()) {
                File parent = destinationChild.getParentFile();
                if (parent != null && !parent.exists() && !parent.mkdirs()) {
                    throw new IOException("无法创建热更新资源目录");
                }
                try (InputStream input = new BufferedInputStream(context.getAssets().open(childAssetPath));
                     BufferedOutputStream output = new BufferedOutputStream(new FileOutputStream(destinationChild))) {
                    byte[] buffer = new byte[16 * 1024];
                    int read;
                    while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
                }
            }
        }
    }

    private void cleanupOldVersions(int activeVersion) {
        File base = new File(context.getFilesDir(), "hotupdate");
        File[] children = base.listFiles();
        if (children == null) return;
        for (File child : children) {
            if (!child.isDirectory()) continue;
            if (child.getName().equals("v" + activeVersion) || child.getName().startsWith(".staging-")) continue;
            deleteRecursive(child);
        }
    }

    private File versionDir(int versionCode) {
        return new File(context.getFilesDir(), "hotupdate/v" + versionCode);
    }

    private int installedVersionCode() throws Exception {
        PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
        return (int) info.versionCode;
    }

    private static String mimeType(String path) {
        int dot = path.lastIndexOf('.');
        String extension = dot >= 0 ? path.substring(dot + 1).toLowerCase(Locale.US) : "";
        String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
        if ("js".equals(extension)) return "text/javascript";
        if ("css".equals(extension)) return "text/css";
        if ("webmanifest".equals(extension)) return "application/manifest+json";
        if ("webp".equals(extension)) return "image/webp";
        return mime != null ? mime : "application/octet-stream";
    }

    private static byte[] readLimited(InputStream input, int maxBytes) throws IOException {
        try (InputStream stream = input; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int total = 0;
            int read;
            while ((read = stream.read(buffer)) != -1) {
                total += read;
                if (total > maxBytes) throw new IOException("响应过大");
                output.write(buffer, 0, read);
            }
            return output.toByteArray();
        }
    }

    private static String sha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream input = new BufferedInputStream(new FileInputStream(file))) {
            byte[] buffer = new byte[16 * 1024];
            int read;
            while ((read = input.read(buffer)) != -1) digest.update(buffer, 0, read);
        }
        StringBuilder hex = new StringBuilder();
        for (byte value : digest.digest()) hex.append(String.format(Locale.US, "%02x", value & 0xff));
        return hex.toString();
    }

    private static void deleteRecursive(File file) {
        if (file == null || !file.exists()) return;
        if (file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) for (File child : children) deleteRecursive(child);
        }
        file.delete();
    }

    private static String safeMessage(Exception error) {
        String message = error.getMessage();
        return message == null || message.isEmpty() ? error.getClass().getSimpleName() : message;
    }

    private void status(Callback callback, String message) {
        if (callback != null) mainHandler.post(new Runnable() {
            @Override public void run() { callback.onStatus(message); }
        });
    }

    private void result(Callback callback, String message, boolean success) {
        if (callback != null) mainHandler.post(new Runnable() {
            @Override public void run() { callback.onResult(message, success); }
        });
    }

    private void downloaded(Callback callback, String versionName, String notes) {
        if (callback != null) mainHandler.post(new Runnable() {
            @Override public void run() { callback.onDownloaded(versionName, notes); }
        });
    }
}
