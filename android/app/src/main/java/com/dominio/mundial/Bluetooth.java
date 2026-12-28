package com.dominio.mundial;

import android.annotation.SuppressLint;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONException;
import org.json.JSONObject;

/** Mismo protocolo que ios/Dominio/Bluetooth.swift: 4 bytes de longitud + UTF-8, partido en trozos. */
@SuppressLint("MissingPermission") // MainActivity comprueba los permisos antes de cada orden
@SuppressWarnings("deprecation")   // las variantes antiguas funcionan en todas las versiones desde Android 8
class Bluetooth {
    interface Emit { void send(JSONObject e); }

    static final UUID SERVICE = UUID.fromString("7B1E0001-5A0D-4C5B-9C53-6D2F6E1A9D10");
    static final UUID TO_CLIENT = UUID.fromString("7B1E0002-5A0D-4C5B-9C53-6D2F6E1A9D10");
    static final UUID TO_HOST = UUID.fromString("7B1E0003-5A0D-4C5B-9C53-6D2F6E1A9D10");
    static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    static final int MAX = 65536;

    /** Un celular conectado. Todo se usa desde el hilo principal. */
    private static class Link {
        final BluetoothDevice device; int mtu = 23; boolean busy, ready;
        byte[] in = new byte[0], out = new byte[0];
        Link(BluetoothDevice d) { device = d; }
        void queue(String s) {
            byte[] b = s.getBytes(StandardCharsets.UTF_8);
            out = join(out, ByteBuffer.allocate(4 + b.length).putInt(b.length).put(b).array());
        }
        byte[] chunk() {
            int n = Math.min(out.length, Math.max(20, Math.min(500, mtu - 3)));
            byte[] c = Arrays.copyOf(out, n); out = Arrays.copyOfRange(out, n, out.length); return c;
        }
        /** Mensajes completos, o null si el flujo está dañado. */
        List<String> receive(byte[] b) {
            in = join(in, b); List<String> r = new ArrayList<>();
            while (in.length >= 4) {
                int n = ByteBuffer.wrap(in).getInt();
                if (n < 0 || n > MAX) { in = new byte[0]; return null; }
                if (in.length < 4 + n) break;
                r.add(new String(in, 4, n, StandardCharsets.UTF_8)); in = Arrays.copyOfRange(in, 4 + n, in.length);
            }
            return r;
        }
        static byte[] join(byte[] a, byte[] b) { byte[] r = Arrays.copyOf(a, a.length + b.length); System.arraycopy(b, 0, r, a.length, b.length); return r; }
    }

    private final Context ctx; private final Emit emit; private final BluetoothManager manager;
    private final Handler main = new Handler(Looper.getMainLooper());
    // Anfitrión
    private BluetoothGattServer server; private BluetoothGattCharacteristic notify; private BluetoothLeAdvertiser advertiser;
    private final Map<String, Link> guests = new HashMap<>(); private String hostName;
    // Invitado
    private BluetoothLeScanner scanner; private final Map<String, BluetoothDevice> seen = new HashMap<>(); private final Map<String, String> names = new HashMap<>();
    private BluetoothGatt gatt; private Link host; private BluetoothGattCharacteristic writeTo;

    Bluetooth(Context c, Emit e) { ctx = c; emit = e; manager = (BluetoothManager) c.getSystemService(Context.BLUETOOTH_SERVICE); }

    private void event(String ev, String... kv) {
        try { JSONObject o = new JSONObject().put("ev", ev); for (int i = 0; i < kv.length; i += 2) o.put(kv[i], kv[i + 1]); emit.send(o); } catch (JSONException ignored) { }
    }
    void error(String m) { event("error", "msg", m); }

    void command(JSONObject c) {
        switch (c.optString("cmd")) {
            case "host": stop(); if (on()) host(c.optString("name", "Partida")); break;
            case "scan": stop(); if (on()) scan(); break;
            case "connect": connect(c.optString("id")); break;
            case "stop": stop(); break;
            case "send":
                String peer = c.optString("peer"), data = c.optString("data"); Link g = guests.get(peer);
                if (g != null && g.ready) { g.queue(data); flush(g); }
                else if (host != null && host.ready && host.device.getAddress().equals(peer)) { host.queue(data); writeNext(); }
                break;
            default:
        }
    }
    private boolean on() {
        BluetoothAdapter a = manager == null ? null : manager.getAdapter();
        if (a == null) { error("Este celular no tiene Bluetooth compatible"); return false; }
        if (!a.isEnabled()) { error("Enciende el Bluetooth y vuelve a intentarlo"); return false; }
        return true;
    }
    void stop() {
        BluetoothAdapter a = manager == null ? null : manager.getAdapter(); boolean on = a != null && a.isEnabled();
        if (advertiser != null && on) advertiser.stopAdvertising(advertising);
        if (scanner != null && on) scanner.stopScan(scanning);
        if (server != null) { for (Link g : guests.values()) server.cancelConnection(g.device); server.close(); }
        if (gatt != null) { gatt.disconnect(); gatt.close(); }
        advertiser = null; scanner = null; server = null; notify = null; gatt = null; host = null; writeTo = null; hostName = null;
        guests.clear(); seen.clear(); names.clear();
    }

    // ---------- Anfitrión ----------
    private void host(String name) {
        hostName = name; server = manager.openGattServer(ctx, serverEvents);
        if (server == null) { error("No se pudo abrir la partida"); return; }
        notify = new BluetoothGattCharacteristic(TO_CLIENT, BluetoothGattCharacteristic.PROPERTY_NOTIFY, BluetoothGattCharacteristic.PERMISSION_READ);
        notify.addDescriptor(new BluetoothGattDescriptor(CCCD, BluetoothGattDescriptor.PERMISSION_READ | BluetoothGattDescriptor.PERMISSION_WRITE));
        BluetoothGattService s = new BluetoothGattService(SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY);
        s.addCharacteristic(notify);
        s.addCharacteristic(new BluetoothGattCharacteristic(TO_HOST, BluetoothGattCharacteristic.PROPERTY_WRITE, BluetoothGattCharacteristic.PERMISSION_WRITE));
        server.addService(s);
    }
    private void advertise() {
        if (hostName == null) return;
        advertiser = manager.getAdapter().getBluetoothLeAdvertiser();
        if (advertiser == null) { error("Este celular no puede crear partidas. Que la cree otro y únete."); return; }
        // En la respuesta caben 13 bytes para el nombre; se corta sin partir una letra.
        String n = hostName; while (n.getBytes(StandardCharsets.UTF_8).length > 13) n = n.substring(0, n.offsetByCodePoints(n.length(), -1));
        ParcelUuid id = new ParcelUuid(SERVICE);
        advertiser.startAdvertising(
            new AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY).setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH).setConnectable(true).build(),
            new AdvertiseData.Builder().addServiceUuid(id).build(),
            new AdvertiseData.Builder().addServiceData(id, n.getBytes(StandardCharsets.UTF_8)).build(), advertising);
    }
    private final AdvertiseCallback advertising = new AdvertiseCallback() {
        @Override public void onStartSuccess(AdvertiseSettings s) { main.post(() -> event("hosting")); }
        @Override public void onStartFailure(int code) { main.post(() -> error("No se pudo anunciar la partida (" + code + ")")); }
    };
    private final BluetoothGattServerCallback serverEvents = new BluetoothGattServerCallback() {
        @Override public void onServiceAdded(int status, BluetoothGattService s) { main.post(Bluetooth.this::advertise); }
        @Override public void onConnectionStateChange(BluetoothDevice d, int status, int st) {
            main.post(() -> {
                if (server == null) return; String id = d.getAddress();
                if (st == BluetoothProfile.STATE_CONNECTED) guests.put(id, new Link(d));
                else { Link g = guests.remove(id); if (g != null && g.ready) event("disconnected", "peer", id); }
            });
        }
        @Override public void onMtuChanged(BluetoothDevice d, int mtu) { main.post(() -> { Link g = guests.get(d.getAddress()); if (g != null) g.mtu = mtu; }); }
        @Override public void onDescriptorReadRequest(BluetoothDevice d, int req, int off, BluetoothGattDescriptor x) {
            main.post(() -> { if (server == null) return; Link g = guests.get(d.getAddress());
                server.sendResponse(d, req, BluetoothGatt.GATT_SUCCESS, 0, g != null && g.ready ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE); });
        }
        @Override public void onDescriptorWriteRequest(BluetoothDevice d, int req, BluetoothGattDescriptor x, boolean prep, boolean resp, int off, byte[] v) {
            main.post(() -> {
                if (server == null) return; if (resp) server.sendResponse(d, req, BluetoothGatt.GATT_SUCCESS, 0, null);
                String id = d.getAddress(); Link g = guests.get(id); if (g == null) return;
                boolean want = v != null && v.length > 0 && v[0] == 1;
                if (want && !g.ready) { g.ready = true; event("connected", "peer", id); }
                else if (!want && g.ready) { g.ready = false; event("disconnected", "peer", id); }
            });
        }
        @Override public void onCharacteristicWriteRequest(BluetoothDevice d, int req, BluetoothGattCharacteristic c, boolean prep, boolean resp, int off, byte[] v) {
            main.post(() -> {
                if (server == null) return; if (resp) server.sendResponse(d, req, BluetoothGatt.GATT_SUCCESS, off, v);
                String id = d.getAddress(); Link g = guests.get(id); if (g == null || v == null) return;
                List<String> l = g.receive(v); if (l != null) for (String m : l) event("message", "peer", id, "data", m);
            });
        }
        @Override public void onNotificationSent(BluetoothDevice d, int status) { main.post(() -> { Link g = guests.get(d.getAddress()); if (g != null) { g.busy = false; flush(g); } }); }
    };
    private void flush(Link g) {
        if (server == null || g.busy || g.out.length == 0) return;
        byte[] rest = g.out, c = g.chunk(); boolean ok;
        if (Build.VERSION.SDK_INT >= 33) ok = server.notifyCharacteristicChanged(g.device, notify, false, c) == BluetoothStatusCodes.SUCCESS;
        else { notify.setValue(c); ok = server.notifyCharacteristicChanged(g.device, notify, false); }
        if (ok) g.busy = true; else { g.out = rest; main.postDelayed(() -> { if (guests.get(g.device.getAddress()) == g) flush(g); }, 50); }
    }

    // ---------- Invitado ----------
    private void scan() {
        scanner = manager.getAdapter().getBluetoothLeScanner(); if (scanner == null) return;
        scanner.startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SERVICE)).build()),
            new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scanning);
    }
    private final ScanCallback scanning = new ScanCallback() {
        @Override public void onScanResult(int type, ScanResult r) {
            main.post(() -> {
                if (scanner == null || r.getScanRecord() == null) return;
                String id = r.getDevice().getAddress(); byte[] b = r.getScanRecord().getServiceData(new ParcelUuid(SERVICE));
                String n = b != null ? new String(b, StandardCharsets.UTF_8) : r.getScanRecord().getDeviceName();
                if (n == null) n = names.containsKey(id) ? names.get(id) : "alguien cerca";
                seen.put(id, r.getDevice()); if (n.equals(names.put(id, n))) return;
                event("found", "id", id, "name", n);
            });
        }
        @Override public void onScanFailed(int code) { main.post(() -> error("No se pudo buscar (" + code + ")")); }
    };
    private void connect(String id) {
        BluetoothDevice d = seen.get(id); if (d == null) return;
        if (scanner != null) { scanner.stopScan(scanning); scanner = null; }
        host = new Link(d); gatt = d.connectGatt(ctx, false, clientEvents, BluetoothDevice.TRANSPORT_LE);
    }
    private void lost(BluetoothGatt g) {
        if (g != gatt || host == null) return;
        String id = host.device.getAddress(); g.disconnect(); g.close(); gatt = null; host = null; writeTo = null; event("disconnected", "peer", id);
    }
    private void got(BluetoothGatt g, byte[] v) {
        main.post(() -> { if (g != gatt || host == null || v == null) return; List<String> l = host.receive(v);
            if (l == null) { lost(g); return; } String id = host.device.getAddress(); for (String m : l) event("message", "peer", id, "data", m); });
    }
    private final BluetoothGattCallback clientEvents = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt g, int status, int st) {
            main.post(() -> { if (g != gatt) return; if (st == BluetoothProfile.STATE_CONNECTED && status == 0) { if (!g.requestMtu(517)) g.discoverServices(); } else if (st == BluetoothProfile.STATE_DISCONNECTED || status != 0) lost(g); });
        }
        @Override public void onMtuChanged(BluetoothGatt g, int mtu, int status) { main.post(() -> { if (g != gatt || host == null) return; if (status == 0) host.mtu = mtu; if (writeTo == null) g.discoverServices(); }); }
        @Override public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (g != gatt || writeTo != null) return; BluetoothGattService s = g.getService(SERVICE); if (s == null) { lost(g); return; }
                writeTo = s.getCharacteristic(TO_HOST); BluetoothGattCharacteristic n = s.getCharacteristic(TO_CLIENT);
                BluetoothGattDescriptor d = n == null ? null : n.getDescriptor(CCCD); if (writeTo == null || d == null) { lost(g); return; }
                g.setCharacteristicNotification(n, true); d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); if (!g.writeDescriptor(d)) lost(g);
            });
        }
        @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) { main.post(() -> { if (g != gatt || host == null) return; if (status != 0) { lost(g); return; } host.ready = true; event("connected", "peer", host.device.getAddress()); }); }
        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { byte[] v = c.getValue(); got(g, v == null ? null : v.clone()); }
        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] v) { got(g, v); }
        @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) { main.post(() -> { if (g != gatt || host == null) return; host.busy = false; if (status != 0) lost(g); else writeNext(); }); }
    };
    private void writeNext() {
        if (gatt == null || host == null || writeTo == null || host.busy || host.out.length == 0) return;
        writeTo.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT); writeTo.setValue(host.chunk());
        if (gatt.writeCharacteristic(writeTo)) host.busy = true; else lost(gatt);
    }
}
