package com.dominio.mundial;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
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
        setContentView(web);
        String from = b == null ? invitedBy(getIntent()) : null;
        web.loadUrl("file:///android_asset/index.html" + (from == null ? "" : "#unirme=" + Uri.encode(from)));
    }

    // Enlace de invitación: dominio://unirme/Nombre
    private static String invitedBy(Intent i) {
        Uri u = i == null || !Intent.ACTION_VIEW.equals(i.getAction()) ? null : i.getData();
        if (u == null) return null;
        String n = u.getLastPathSegment(); return n == null ? "" : n;
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String from = invitedBy(i);
        if (from != null && web != null) web.evaluateJavascript("invited(" + JSONObject.quote(from) + ")", null);
    }
    private void share(Intent i, String title) {
        try { startActivity(Intent.createChooser(i.setAction(Intent.ACTION_SEND), title)); } catch (RuntimeException e) { bt.error("No se pudo abrir el menú de compartir"); }
    }
    private void shareApp() {
        Intent i = new Intent().setType(AppProvider.TYPE).putExtra(Intent.EXTRA_STREAM, AppProvider.APP).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("Dominio.apk", AppProvider.APP));
        share(i, "Pasar el juego");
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
        String cmd = c.optString("cmd");
        if (cmd.equals("invite")) { share(new Intent().setType("text/plain").putExtra(Intent.EXTRA_TEXT, c.optString("text")), "Invitar"); return; }
        if (cmd.equals("app")) { shareApp(); return; }
        if (allowed()) { bt.command(c); return; }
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
        web.destroy(); web = null;
        super.onDestroy();
    }
}
