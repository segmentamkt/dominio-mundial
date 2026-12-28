package com.dominio.mundial;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private Bluetooth bt;
    private Voice voice;
    private JSONObject waiting; // orden que espera el permiso

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF3A2C1A);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        bt = new Bluetooth(this, e -> runOnUiThread(() -> { if (web != null) web.evaluateJavascript("Net.emit(" + e + ")", null); }));
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void post(String s) {
                runOnUiThread(() -> { try { run(new JSONObject(s)); } catch (JSONException ignored) { } });
            }
        }, "AndroidBT");
        voice = new Voice(this);
        web.addJavascriptInterface(voice, "AndroidVoz");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private String[] permissions() {
        return Build.VERSION.SDK_INT >= 31
            ? new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE}
            : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }
    private boolean allowed() {
        for (String p : permissions()) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }
    private void run(JSONObject c) {
        if (allowed()) { bt.command(c); return; }
        String cmd = c.optString("cmd");
        if (cmd.equals("host") || cmd.equals("scan")) { waiting = c; requestPermissions(permissions(), 1); }
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        JSONObject c = waiting; waiting = null;
        if (c == null) return;
        if (allowed()) bt.command(c); else bt.error("Permite el Bluetooth para jugar con otros celulares");
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("onBack()", r -> { if (!"true".equals(r)) finish(); });
    }
    @Override protected void onDestroy() {
        if (allowed()) bt.stop();
        voice.close();
        web.destroy(); web = null;
        super.onDestroy();
    }
}
