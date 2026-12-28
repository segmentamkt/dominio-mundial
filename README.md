# Dominio Mundial

Juego de conquista por turnos con tropas y dados, para jugar con amigos desde un enlace (Wi-Fi o datos, iPhone y Android) o por Bluetooth con la app de Android.

## Jugar desde el enlace

1. Abre https://dominio-mundial.vercel.app y toca «Crear partida con amigos».
2. Muestra el código QR o envía el enlace. Los demás entran sin instalar nada.
3. Toca «Empezar» cuando estén todos.

El celular que crea la partida la dirige y debe tener el juego abierto. `servidor/api/juego.js` solo reparte mensajes entre los celulares; se publica junto con la web con `tools/publicar.sh`.

- Mundial por países: 117 territorios, 2 a 6 jugadores.
- Clásico: 42 territorios, 2 a 4 jugadores.
- Todos los países: 199 territorios, 2 a 6 jugadores.

## Descargar

**Android:** [Dominio.apk](https://github.com/segmentamkt/dominio-mundial/releases/latest/download/Dominio.apk). Ábrelo en el celular y permite la instalación.

**iPhone:** la [versión web](https://dominio-mundial.vercel.app) se agrega a la pantalla de inicio y permite jugar con amigos por Wi-Fi o datos. Para el Bluetooth hay que instalar la app con Xcode.

## Probarlo ya en la Mac

    node tools/serve.mjs

Abre http://localhost:8642. Las partidas con amigos usan el servidor publicado. Con `?simulado` se simula el Bluetooth entre dos pestañas.

## Usarlo desde la web

https://dominio-mundial.vercel.app

Sirve para agregarlo a la pantalla de inicio y jugar sin internet en un solo celular (por turnos o contra la máquina). El Bluetooth solo funciona en las apps nativas de abajo.

Después de cambiar algo en `www`, ejecuta `node tools/build-sw.mjs` antes de volver a publicar.

## Instalar en iPhone (Bluetooth)

1. Instala Xcode desde la App Store y ábrelo una vez.
2. Abre `ios/Dominio.xcodeproj`.
3. En *Signing & Capabilities* elige tu Apple ID en *Team*. Si el identificador está ocupado, cambia `com.dominio.mundial` por otro.
4. Conecta el iPhone, activa el modo de desarrollador si lo pide y presiona Run.

Con un Apple ID gratuito la app vence a los 7 días y hay que volver a instalarla. Con la cuenta de desarrollador de pago dura más y se puede repartir por TestFlight.

## Cómo se crea la app de Android

GitHub la compila y publica en cada cambio (`.github/workflows/app.yml`). La firma está en los secretos `LLAVE_B64` y `CLAVE`.

## Jugar

Una persona toca «Crear partida por Bluetooth» y las demás «Unirme por Bluetooth». Ese celular dirige la partida, así que debe quedarse abierto y cerca. Si alguien se desconecta, puede volver a entrar.

## Carpetas

- `www`: el juego (mapa, reglas, interfaz). Lo comparten las dos apps.
- `ios`, `android`: la app de cada sistema y su Bluetooth.
- `tools`: genera los mapas (`build-tableros.mjs`) y prueba las reglas (`test-engine.cjs mundial`, `clasico` o `paises`).

Mapa: Natural Earth (dominio público), mediante world-atlas. El mapa de todos los países incluye los 193 países de la ONU más Vaticano, Palestina, Kosovo, Taiwán, Groenlandia y Sáhara Occidental, para que el tablero quede completo; no es una postura política.
- `tools/voces.mjs` y `tools/voces.py`: graban la voz del juego en GitHub con [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (licencia Apache 2.0) y la guardan en `www/voces.js`.
