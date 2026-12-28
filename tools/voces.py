# Graba las frases de tools/voces.json con Kokoro (modelo de voz libre, licencia Apache 2.0) y arma www/voces.js.
import base64, json, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro('kokoro.onnx', 'voices.bin'); out = {}; dur = 0; bad = []
for key, text in json.load(open('tools/voces.json')).items():
    a, sr = k.create(text + '.', voice='em_alex', speed=1.05, lang='es-419' if len(sys.argv) < 2 else sys.argv[1])
    loud = np.where(np.abs(a) > .012)[0]
    if not len(loud): bad.append(key); continue
    a = a[max(0, loud[0] - int(.02 * sr)):loud[-1] + int(.05 * sr)]
    a = a / np.abs(a).max() * .92; n = int(.008 * sr); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); dur += len(a) / sr
    if not .15 < len(a) / sr < 5: bad.append(f'{key} {len(a)/sr:.2f}s')
    sf.write('t.wav', a, sr)
    # un poco más grave y con cuerpo, como voz de mando
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 't.wav', '-af', 'equalizer=f=160:t=q:w=1:g=4,equalizer=f=3200:t=q:w=1:g=3,acompressor=threshold=-18dB:ratio=3:makeup=4dB,alimiter=limit=0.95', '-ar', '24000', '-ac', '1', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', 't.mp3'], check=True)
    out[key] = base64.b64encode(open('t.mp3', 'rb').read()).decode()
open('voces.js', 'w').write('// Voz del juego. La genera tools/voces.py\nconst VOCES=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), 'frases', round(dur), 's', 'raras:', bad)
if len(out) < 300: sys.exit('faltan frases')
