package com.codex.sanguodraw;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView webView;
    private HotUpdateManager hotUpdateManager;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        hotUpdateManager = new HotUpdateManager(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(9, 6, 4));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new HotUpdateBridge(), "AndroidHotUpdate");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse hot = hotUpdateManager.interceptRequest(request.getUrl());
                return hot != null ? hot : super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !"file".equals(uri.getScheme());
            }
        });
        setContentView(webView);
        getWindow().getDecorView().post(new Runnable() {
            @Override
            public void run() { hideSystemUi(); }
        });
        int activeVersion = hotUpdateManager.getActiveVersionCode();
        // 热更新落地修复：shouldInterceptRequest 在 Chromium WebView 里对 file:// 并不可靠，
        // 导致版本号变了但资源仍是 APK 内置的旧文件。改为直接把加载根目录指向已解压的热更新目录；
        // 没有可用热更新时回退到 APK 内置 assets。
        java.io.File hotRoot = hotUpdateManager.getActiveRoot();
        String baseUrl = hotRoot != null
                ? "file://" + hotRoot.getAbsolutePath()
                : "file:///android_asset/www";
        webView.loadUrl(baseUrl + "/index.html?android=1&hot=" + activeVersion);

        HotUpdateManager.Callback callback = createUpdateCallback();
        webView.postDelayed(new Runnable() {
            @Override
            public void run() { hotUpdateManager.checkForUpdates(false, callback); }
        }, 1200L);
    }

    private HotUpdateManager.Callback createUpdateCallback() {
        return new HotUpdateManager.Callback() {
            @Override
            public void onStatus(String message) {
                callHotUpdateJs("onStatus", message);
            }

            @Override
            public void onResult(String message, boolean success) {
                callHotUpdateJs("onResult", message, String.valueOf(success));
            }

            @Override
            public void onDownloaded(String versionName, String notes) {
                callHotUpdateJs("onDownloaded", versionName, notes);
            }
        };
    }

    private void callHotUpdateJs(String method, String... args) {
        if (webView == null) return;
        StringBuilder script = new StringBuilder("window.SanguoDrawHotUpdate&&window.SanguoDrawHotUpdate.")
                .append(method).append('(');
        for (int i = 0; i < args.length; i += 1) {
            if (i > 0) script.append(',');
            script.append(JSONObject.quote(args[i] == null ? "" : args[i]));
        }
        script.append(");");
        webView.evaluateJavascript(script.toString(), null);
    }

    private final class HotUpdateBridge {
        @JavascriptInterface
        public int getHotVersionCode() {
            return hotUpdateManager.getActiveVersionCode();
        }

        @JavascriptInterface
        public String getHotVersionName() {
            return hotUpdateManager.getActiveVersionName();
        }

        @JavascriptInterface
        public void checkForUpdates() {
            hotUpdateManager.checkForUpdates(true, createUpdateCallback());
        }
    }

    private void hideSystemUi() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            );
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (hotUpdateManager != null) hotUpdateManager.shutdown();
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidHotUpdate");
            webView.destroy();
        }
        super.onDestroy();
    }
}
