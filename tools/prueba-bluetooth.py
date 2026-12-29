"""Prueba en GitHub: dos Android virtuales se conectan por Bluetooth y juegan un turno."""
import json, os, re, subprocess, sys, time, urllib.request, websocket, xml.etree.ElementTree as ET
APK, PKG, HOME = sys.argv[1], 'com.dominio.mundial', os.environ['ANDROID_HOME']
OUT = 'pantallas'; os.makedirs(OUT, exist_ok=True)
IMG = 'system-images;android-34;default;x86_64'
sdk = lambda t: next((p for p in (f'{HOME}/cmdline-tools/latest/bin/{t}', f'{HOME}/emulator/{t}', f'{HOME}/platform-tools/{t}') if os.path.exists(p)), t)
def sh(*a, inp=None, t=300): return subprocess.run(a, input=inp, capture_output=True, text=True, timeout=t)
subprocess.run(f'yes | {sdk("sdkmanager")} --install "emulator" "platform-tools" "{IMG}" > /dev/null', shell=True, check=True)
os.environ['ANDROID_AVD_HOME'] = os.path.abspath('avd'); os.makedirs('avd', exist_ok=True)
A, B = 'emulator-5554', 'emulator-5556'
adb = lambda d, *a, t=60: sh(sdk('adb'), '-s', d, *a, t=t).stdout
procs = {}
for d in (A, B):
    print(sh(sdk('avdmanager'), 'create', 'avd', '-f', '-n', d, '-k', IMG, '-d', 'pixel_5', inp='no\n').stderr[-300:])
    procs[d] = subprocess.Popen([sdk('emulator'), '-avd', d, '-port', d[-4:], '-no-window', *([] if os.environ.get('AUDIO') else ['-no-audio']), '-no-snapshot', '-no-boot-anim', '-memory', '2560', '-gpu', os.environ.get('GPU') or 'swiftshader_indirect'], stdout=open(f'{OUT}/{d}.log', 'w'), stderr=subprocess.STDOUT)
for d in (A, B):
    end = time.time() + 420
    while adb(d, 'shell', 'getprop', 'sys.boot_completed').strip() != '1':
        if time.time() > end or procs[d].poll() is not None: sys.exit(f'{d} no arrancó')
        time.sleep(3)
time.sleep(25)
def shot(d, n):
    with open(f'{OUT}/{n}-{d[-4:]}.png', 'wb') as f: f.write(subprocess.run([sdk('adb'), '-s', d, 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
def nodes(d):
    adb(d, 'shell', 'uiautomator', 'dump', '/sdcard/u.xml'); x = adb(d, 'shell', 'cat', '/sdcard/u.xml')
    try: return [((n.get('text') or '') + ' ' + (n.get('content-desc') or ''), [int(v) for v in re.findall(r'\d+', n.get('bounds'))]) for n in ET.fromstring(x).iter('node')]
    except ET.ParseError: return []
def wait(d, text, t=60, tap=False):
    end = time.time() + t; last = []
    while time.time() < end:
        last = nodes(d)
        for s, b in last:
            if text in s and b[3] > b[1]:
                if tap: adb(d, 'shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
                print('bien', d, 'pulsa' if tap else 've', text, flush=True); return
        if any("isn't responding" in s for s, _ in last): adb(d, 'shell', 'input', 'keyevent', 'KEYCODE_ENTER')
        time.sleep(1)
    print('EN PANTALLA', d, [s for s, _ in last if s.strip()]); raise RuntimeError(f'{d}: no apareció «{text}»')
def bluetooth():
    for d in (A, B):
        adb(d, 'shell', 'cmd', 'bluetooth_manager', 'enable'); print(sh(sdk('adb'), '-s', d, 'install', '-r', APK, t=180).stdout)
        for p in ('SCAN', 'CONNECT', 'ADVERTISE'): adb(d, 'shell', 'pm', 'grant', PKG, f'android.permission.BLUETOOTH_{p}')
        adb(d, 'logcat', '-c'); adb(d, 'shell', 'am', 'start', '-n', f'{PKG}/.MainActivity')
    for d in (A, B): wait(d, 'Dominio Mundial', 120); shot(d, '1-inicio')
    wait(A, 'Crear partida por Bluetooth', tap=True); wait(A, 'Abrir partida', tap=True); wait(A, 'Esperando jugadores')
    wait(A, 'Invitar jugadores', tap=True); wait(A, 'Enviar enlace'); shot(A, '2-invitar')
    clave = next((m[1] for x, _ in nodes(A) if (m := re.search(r'\b([A-HJKMNP-Z2-9]{5})\s*$', x.strip()))), None); print('clave de la partida', clave)
    if not clave: raise RuntimeError('no se ve la clave de la partida')
    for boton, n in (('Enviar enlace', '2-enlace'), ('Pasar el juego sin internet', '2-app')):
        wait(A, boton, tap=True); time.sleep(5); shot(A, n)
        foco = [l for l in adb(A, 'shell', 'dumpsys', 'window').splitlines() if 'mCurrentFocus' in l]; print(boton, foco)
        if not any('hooser' in l or 'esolver' in l for l in foco): raise RuntimeError(f'no se abrió compartir: {boton}')
        adb(A, 'shell', 'input', 'keyevent', 'KEYCODE_BACK'); time.sleep(2)
    wait(A, 'Cerrar', tap=True); wait(A, 'Esperando jugadores')
    # el invitado abre el enlace: con el juego abierto y con el juego cerrado
    link = lambda: adb(B, 'shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-c', 'android.intent.category.BROWSABLE', '-d', f'dominio://unirme/Jugador.{clave}')
    link(); wait(B, 'Jugador te invitó a jugar', 60); adb(B, 'shell', 'am', 'force-stop', PKG); time.sleep(2)
    link(); wait(B, 'Jugador te invitó a jugar', 90); shot(B, '2-invitado'); wait(B, 'Buscar partidas', tap=True)
    wait(B, 'Estás en la partida', 60); shot(A, '2-sala'); shot(B, '2-sala')
def enlace(): # sin instalar nada: el navegador de prueba de Android abre el enlace oficial
    web = lambda d, u: adb(d, 'shell', f"am start -a android.intent.action.VIEW -n org.chromium.webview_shell/.WebViewBrowserActivity -d '{u}'")
    for d in (A, B): adb(d, 'logcat', '-c')
    print(web(A, WEB)); wait(A, 'Crear partida con amigos', 120); shot(A, '1-inicio')
    wait(A, 'Crear partida con amigos', tap=True); wait(A, 'Abrir partida', tap=True); wait(A, 'Enviar enlace'); shot(A, '2-invitar')
    clave = next((m[1] for x, _ in nodes(A) if (m := re.search(r'\b([A-HJKMNP-Z2-9]{5})\s*$', x.strip()))), None); print('clave de la partida', clave)
    if not clave: raise RuntimeError('no se ve la clave de la partida')
    web(B, f'{WEB}#partida=Jugador.{clave}'); wait(B, 'Jugador te invitó a jugar', 120); shot(B, '2-invitado')
    wait(B, 'Entrar a la partida', tap=True); wait(B, 'Estás en la partida', 60)
    wait(A, 'Cerrar', tap=True); wait(A, 'Jugador 2', 30); shot(A, '2-sala'); shot(B, '2-sala')
def pagina(d, port): # se conecta al juego abierto para leer la partida real, no la pantalla
    end = time.time() + 60
    while time.time() < end:
        for s in sorted(set(re.findall(r'@(\S*webview_devtools_remote_\d+)', adb(d, 'shell', 'cat', '/proc/net/unix')))):
            adb(d, 'forward', f'tcp:{port}', f'localabstract:{s}')
            try:
                for t in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json', timeout=10)):
                    if t.get('type') == 'page' and 'webSocketDebuggerUrl' in t:
                        w = websocket.create_connection(t['webSocketDebuggerUrl'], timeout=40, suppress_origin=True)
                        if js(w, "typeof state!=='undefined'&&!!state"): return w
            except (OSError, ValueError, websocket.WebSocketException) as e: print(d, s, repr(e), flush=True)
        time.sleep(1)
    raise RuntimeError(f'{d}: no se pudo leer el juego')
def js(w, x):
    w.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': x, 'returnByValue': True}}))
    while True:
        r = json.loads(w.recv())
        if r.get('id') == 1:
            if 'exceptionDetails' in r['result']: raise RuntimeError(str(r['result']['exceptionDetails'])[:400])
            return r['result']['result'].get('value')
VER = '({turno:state.turn,yo:me,fase:state.phase,pool:state.pool,tropas:state.troops,duenos:state.owner,quieto:!deal&&!anim&&!gate})'
# un país del invitado que se vea y que ningún botón tape
PAIS = "(()=>{const o=shown.find(o=>state.owner[o.i]===me&&hit(o.x,o.y)===o.i&&document.elementFromPoint(o.x,o.y)===cv);return o&&{i:o.i,n:T[o.i].n,x:o.x*devicePixelRatio,y:o.y*devicePixelRatio}})()"
def jugadas(top): # cada jugada vale solo si el anfitrión la aplica y los dos tableros quedan iguales
    a, b = pagina(A, 9301), pagina(B, 9302); ok = 0; end = time.time() + 300; print('altura del juego', top, flush=True)
    while ok < 3:
        if time.time() > end: shot(A, '5-fallo'); shot(B, '5-fallo'); raise RuntimeError(f'solo {ok} jugadas del invitado confirmadas; invitado {js(b, VER)}')
        v = js(b, VER)
        if v['turno'] != v['yo'] or v['fase'] not in ('setup', 'reinforce') or not v['quieto']: time.sleep(1); continue
        p = js(b, PAIS)
        if not p: print('ningún país libre a la vista'); time.sleep(1); continue
        antes = js(a, VER)['tropas'][p['i']]; t0 = time.time(); adb(B, 'shell', 'input', 'tap', str(round(p['x'])), str(round(p['y'] + top)))
        while time.time() - t0 < 15:
            x, y = js(a, VER), js(b, VER)
            if x['tropas'][p['i']] == antes + 1 and x['tropas'] == y['tropas'] and x['duenos'] == y['duenos']: ok += 1; print(f"jugada {ok}: {p['n']} {antes} a {antes + 1} en los dos, {time.time() - t0:.1f} s", flush=True); break
            time.sleep(.3)
        else: print('sin confirmar', p, antes, x['tropas'][p['i']], y['tropas'][p['i']], x['turno'], flush=True)
    shot(B, '5-jugada'); shot(A, '5-jugada'); print(f'{MODO.upper()} OK: 3 jugadas del invitado aceptadas')
MODO, WEB = os.environ.get('MODO') or 'bluetooth', 'https://dominio-mundial.vercel.app/'
try:
    enlace() if MODO == 'enlace' else bluetooth()
    top = next(int(re.findall(r'\d+', n.get('bounds'))[1]) for n in ET.fromstring(adb(B, 'shell', 'cat', '/sdcard/u.xml')).iter('node') if n.get('class') == 'android.webkit.WebView')
    for _ in range(3): adb(A, 'shell', 'input', 'swipe', '500', '1700', '500', '500', '300')
    end = time.time() + 40
    while True: # «Empezar» exacto
        n = [b for s, b in nodes(A) if s.strip() == 'Empezar' and b[3] > b[1]]
        if n: b = n[0]; adb(A, 'shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2)); break
        if time.time() > end: raise RuntimeError('no está Empezar')
        time.sleep(1)
    time.sleep(4); shot(A, '3-tablero'); shot(B, '3-tablero')
    jugadas(top)
finally:
    for d in (A, B):
        try:
            shot(d, '9-final'); log = adb(d, 'logcat', '-d', t=60); open(f'{OUT}/{d}-logcat.txt', 'w').write(log)
            f = [l for l in log.splitlines() if 'FATAL EXCEPTION' in l or ('chromium' in l and 'CONSOLE' in l)]; print(d, 'errores:', f[:10])
        except subprocess.TimeoutExpired: print(d, 'EL EMULADOR NO RESPONDE', procs[d].poll())
        procs[d].kill()
