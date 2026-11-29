package com.zach.nufe435;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;

/**
 * WebView 外壳：完全离线加载 android_asset/www 里的「南财保险 435」。
 * 不申请任何权限、不联网；背诵记录存在 WebView 的 localStorage。
 * 额外提供备份导出/导入（系统文件选择器），以及返回键回到「背诵」页。
 */
public class MainActivity extends Activity {

    private static final int REQ_OPEN = 2001;
    private static final int REQ_SAVE = 2002;
    private WebView webView;
    private String pendingSave = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        webView.setBackgroundColor(Color.parseColor("#F6F4EE"));
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new Bridge(), "NufeNative");
        webView.loadUrl("file:///android_asset/www/index.html");
        setContentView(webView);
    }

    private final class Bridge {
        @JavascriptInterface
        public void saveBackup(final String json) {
            pendingSave = json;
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("application/json");
                        i.putExtra(Intent.EXTRA_TITLE, "南财保险435-记录.json");
                        startActivityForResult(i, REQ_SAVE);
                    } catch (Exception e) {
                        toast("导出失败：" + e.getMessage());
                    }
                }
            });
        }

        @JavascriptInterface
        public void pickBackup() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("*/*");
                        startActivityForResult(i, REQ_OPEN);
                    } catch (Exception e) {
                        toast("打开失败：" + e.getMessage());
                    }
                }
            });
        }

        @JavascriptInterface
        public void toastMsg(final String msg) {
            toast(msg);
        }
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (requestCode == REQ_SAVE) {
            try {
                OutputStream os = getContentResolver().openOutputStream(uri);
                os.write((pendingSave == null ? "" : pendingSave).getBytes("UTF-8"));
                os.close();
                toast("已导出备份");
            } catch (Exception e) {
                toast("导出失败");
            }
            pendingSave = null;
        } else if (requestCode == REQ_OPEN) {
            try {
                InputStream is = getContentResolver().openInputStream(uri);
                BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line).append('\n');
                br.close();
                final String raw = sb.toString();
                runOnUiThread(new Runnable() {
                    public void run() {
                        webView.evaluateJavascript("window.__nufeImport && window.__nufeImport(" + JSONObject.quote(raw) + ")", null);
                    }
                });
            } catch (Exception e) {
                toast("读取失败");
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("(window.__nufeBack && window.__nufeBack()) ? 1 : 0", new ValueCallback<String>() {
            public void onReceiveValue(String v) {
                if (!"1".equals(v)) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("NufeNative");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
