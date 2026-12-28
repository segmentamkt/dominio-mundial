import Foundation
import CoreBluetooth

// Bluetooth de baja energía. El anfitrión anuncia un servicio y los demás se conectan a él.
// Cada mensaje viaja como 4 bytes de longitud (big endian) + texto UTF-8, partido en trozos.
final class Bluetooth: NSObject {
    static let service = CBUUID(string: "7B1E0001-5A0D-4C5B-9C53-6D2F6E1A9D10")
    static let toClient = CBUUID(string: "7B1E0002-5A0D-4C5B-9C53-6D2F6E1A9D10")
    static let toHost = CBUUID(string: "7B1E0003-5A0D-4C5B-9C53-6D2F6E1A9D10")
    static let maxMessage = 65536

    var emit: ([String: Any]) -> Void = { _ in }

    private struct Inbox {
        var data = Data()
        // Devuelve los mensajes completos, o nil si el flujo está dañado.
        mutating func add(_ chunk: Data) -> [String]? {
            data.append(chunk)
            var out: [String] = []
            while data.count >= 4 {
                let n = data.prefix(4).reduce(0) { $0 << 8 | Int($1) }
                guard n <= Bluetooth.maxMessage else { return nil }
                guard data.count >= 4 + n else { break }
                out.append(String(decoding: data.dropFirst(4).prefix(n), as: UTF8.self))
                data = Data(data.dropFirst(4 + n))
            }
            return out
        }
    }
    private static func frame(_ s: String) -> Data {
        let body = Data(s.utf8), n = UInt32(body.count)
        return Data([UInt8(n >> 24 & 255), UInt8(n >> 16 & 255), UInt8(n >> 8 & 255), UInt8(n & 255)]) + body
    }

    // Anfitrión
    private final class Guest { let central: CBCentral; var inbox = Inbox(); var out = Data(); init(_ c: CBCentral) { central = c } }
    private var server: CBPeripheralManager?
    private var notify: CBMutableCharacteristic?
    private var guests: [String: Guest] = [:]
    private var hostName: String?
    // Invitado
    private var central: CBCentralManager?
    private var seen: [String: (CBPeripheral, String)] = [:]
    private var host: CBPeripheral?
    private var writeTo: CBCharacteristic?
    private var inbox = Inbox(), out = Data(), writing = false, wantsScan = false, ready = false

    func command(_ c: [String: Any]) {
        switch c["cmd"] as? String {
        case "host":
            stop(); hostName = c["name"] as? String ?? "Partida"
            if server == nil { server = CBPeripheralManager(delegate: self, queue: .main) } else { startHosting() }
        case "scan":
            stop(); wantsScan = true
            if central == nil { central = CBCentralManager(delegate: self, queue: .main) } else { startScan() }
        case "connect":
            guard let id = c["id"] as? String, let p = seen[id]?.0 else { return }
            central?.stopScan(); host = p; p.delegate = self; central?.connect(p)
        case "send":
            guard let peer = c["peer"] as? String, let text = c["data"] as? String else { return }
            if let g = guests[peer] { g.out.append(Self.frame(text)); flush(g) }
            else if ready, host?.identifier.uuidString == peer { out.append(Self.frame(text)); writeNext() }
        case "stop": stop()
        default: break
        }
    }

    private func stop() {
        hostName = nil; server?.stopAdvertising()
        if server?.state == .poweredOn { server?.removeAllServices() }
        guests = [:]; notify = nil; wantsScan = false
        if central?.state == .poweredOn { central?.stopScan(); if let h = host { central?.cancelPeripheralConnection(h) } }
        resetClient(); seen = [:]
    }
    private func resetClient() { host = nil; writeTo = nil; inbox = Inbox(); out = Data(); writing = false; ready = false }
    private func lostHost() {
        guard let h = host else { return }
        resetClient(); emit(["ev": "disconnected", "peer": h.identifier.uuidString])
    }
    private func fail(_ s: CBManagerState) {
        if s == .poweredOff { emit(["ev": "error", "msg": "Enciende el Bluetooth"]) }
        if s == .unauthorized { emit(["ev": "error", "msg": "Permite el Bluetooth en Ajustes"]) }
        if s == .unsupported { emit(["ev": "error", "msg": "Este equipo no tiene Bluetooth compatible"]) }
    }
}

extension Bluetooth: CBPeripheralManagerDelegate {
    private func startHosting() {
        guard let s = server, s.state == .poweredOn, hostName != nil else { return }
        let n = CBMutableCharacteristic(type: Self.toClient, properties: .notify, value: nil, permissions: .readable)
        let w = CBMutableCharacteristic(type: Self.toHost, properties: .write, value: nil, permissions: .writeable)
        let sv = CBMutableService(type: Self.service, primary: true)
        sv.characteristics = [n, w]; notify = n; s.add(sv)
    }
    func peripheralManagerDidUpdateState(_ p: CBPeripheralManager) {
        if p.state == .poweredOn { startHosting(); return }
        fail(p.state)
        for id in guests.keys { emit(["ev": "disconnected", "peer": id]) }
        guests = [:]
    }
    func peripheralManager(_ p: CBPeripheralManager, didAdd service: CBService, error: Error?) {
        guard error == nil, let name = hostName else { emit(["ev": "error", "msg": "No se pudo abrir la partida"]); return }
        p.startAdvertising([CBAdvertisementDataServiceUUIDsKey: [Self.service], CBAdvertisementDataLocalNameKey: name])
    }
    func peripheralManagerDidStartAdvertising(_ p: CBPeripheralManager, error: Error?) {
        emit(error == nil ? ["ev": "hosting"] : ["ev": "error", "msg": "No se pudo anunciar la partida"])
    }
    func peripheralManager(_ p: CBPeripheralManager, central c: CBCentral, didSubscribeTo ch: CBCharacteristic) {
        let id = c.identifier.uuidString
        guests[id] = Guest(c); emit(["ev": "connected", "peer": id])
    }
    func peripheralManager(_ p: CBPeripheralManager, central c: CBCentral, didUnsubscribeFrom ch: CBCharacteristic) {
        let id = c.identifier.uuidString
        if guests.removeValue(forKey: id) != nil { emit(["ev": "disconnected", "peer": id]) }
    }
    func peripheralManager(_ p: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]) {
        guard let first = requests.first else { return }
        p.respond(to: first, withResult: .success)
        for r in requests {
            let id = r.central.identifier.uuidString
            guard let g = guests[id], let v = r.value else { continue }
            if let msgs = g.inbox.add(v) { for m in msgs { emit(["ev": "message", "peer": id, "data": m]) } } else { g.inbox = Inbox() }
        }
    }
    func peripheralManagerIsReady(toUpdateSubscribers p: CBPeripheralManager) { guests.values.forEach(flush) }
    private func flush(_ g: Guest) {
        guard let s = server, let n = notify else { return }
        let size = max(20, min(500, g.central.maximumUpdateValueLength))
        while !g.out.isEmpty {
            let chunk = Data(g.out.prefix(size))
            guard s.updateValue(chunk, for: n, onSubscribedCentrals: [g.central]) else { return }
            g.out = Data(g.out.dropFirst(chunk.count))
        }
    }
}

extension Bluetooth: CBCentralManagerDelegate, CBPeripheralDelegate {
    private func startScan() {
        guard wantsScan, let c = central, c.state == .poweredOn else { return }
        c.scanForPeripherals(withServices: [Self.service], options: [CBCentralManagerScanOptionAllowDuplicatesKey: true])
    }
    func centralManagerDidUpdateState(_ c: CBCentralManager) {
        if c.state == .poweredOn { startScan() } else { fail(c.state); lostHost() }
    }
    func centralManager(_ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData ad: [String: Any], rssi: NSNumber) {
        let id = p.identifier.uuidString
        let fromAndroid = (ad[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data])?[Self.service].map { String(decoding: $0, as: UTF8.self) }
        let name = fromAndroid ?? ad[CBAdvertisementDataLocalNameKey] as? String ?? seen[id]?.1 ?? "alguien cerca"
        if seen[id]?.1 == name { return }
        seen[id] = (p, name); emit(["ev": "found", "id": id, "name": name])
    }
    func centralManager(_ c: CBCentralManager, didConnect p: CBPeripheral) { p.discoverServices([Self.service]) }
    func centralManager(_ c: CBCentralManager, didFailToConnect p: CBPeripheral, error: Error?) { if p == host { lostHost() } }
    func centralManager(_ c: CBCentralManager, didDisconnectPeripheral p: CBPeripheral, error: Error?) { if p == host { lostHost() } }
    func peripheral(_ p: CBPeripheral, didModifyServices gone: [CBService]) {
        if gone.contains(where: { $0.uuid == Self.service }) { central?.cancelPeripheralConnection(p) }
    }
    func peripheral(_ p: CBPeripheral, didDiscoverServices error: Error?) {
        guard let s = p.services?.first(where: { $0.uuid == Self.service }) else { central?.cancelPeripheralConnection(p); return }
        p.discoverCharacteristics([Self.toClient, Self.toHost], for: s)
    }
    func peripheral(_ p: CBPeripheral, didDiscoverCharacteristicsFor s: CBService, error: Error?) {
        writeTo = s.characteristics?.first { $0.uuid == Self.toHost }
        guard writeTo != nil, let n = s.characteristics?.first(where: { $0.uuid == Self.toClient }) else { central?.cancelPeripheralConnection(p); return }
        p.setNotifyValue(true, for: n)
    }
    func peripheral(_ p: CBPeripheral, didUpdateNotificationStateFor ch: CBCharacteristic, error: Error?) {
        guard error == nil, ch.isNotifying else { central?.cancelPeripheralConnection(p); return }
        ready = true; emit(["ev": "connected", "peer": p.identifier.uuidString])
    }
    func peripheral(_ p: CBPeripheral, didUpdateValueFor ch: CBCharacteristic, error: Error?) {
        guard p == host, let v = ch.value else { return }
        if let msgs = inbox.add(v) { for m in msgs { emit(["ev": "message", "peer": p.identifier.uuidString, "data": m]) } }
        else { central?.cancelPeripheralConnection(p) }
    }
    private func writeNext() {
        guard !writing, !out.isEmpty, let p = host, let ch = writeTo else { return }
        // El límite «sin respuesta» equivale al paquete real y evita escrituras largas, que Android trata distinto.
        let size = max(20, min(500, p.maximumWriteValueLength(for: .withoutResponse)))
        let chunk = Data(out.prefix(size)); out = Data(out.dropFirst(chunk.count)); writing = true
        p.writeValue(chunk, for: ch, type: .withResponse)
    }
    func peripheral(_ p: CBPeripheral, didWriteValueFor ch: CBCharacteristic, error: Error?) {
        writing = false
        if error != nil { central?.cancelPeripheralConnection(p) } else { writeNext() }
    }
}
