// Cartero de las partidas en línea: pasa mensajes entre los celulares de una misma partida y no guarda la partida.
// Cada celular abre /api/juego?c=CLAVE&id=SUYO (quien la crea usa id=host) y manda {to,d}; el otro recibe {from,d}.
// Si dos celulares caen en copias distintas del servidor, los mensajes pasan por un buzón temporal.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { getCache } from '@vercel/functions';

const rooms = new Map(), TTL = 60, box = getCache({ namespace: 'juego' });
const server = http.createServer((q, r) => { r.writeHead(426, { 'content-type': 'text/plain; charset=utf-8' }); r.end('Aquí se conectan las partidas.'); });
const allowed = o => { try { const u = new URL(o); return u.hostname === 'localhost' || u.hostname === 'dominio-mundial.vercel.app'; } catch { return false; } };
const wss = new WebSocketServer({ server, maxPayload: 65536, verifyClient: ({ origin }) => allowed(origin) });
const ok = (s, w, extra) => { try { s.send(JSON.stringify({ from: w, ...extra })); } catch { } };

wss.on('connection', (ws, req) => {
  const u = new URL(req.url, 'http://x').searchParams, code = u.get('c') || '', id = u.get('id') || '';
  if (!/^[A-Z2-9]{5}$/.test(code) || !/^[a-z0-9]{4,40}$/i.test(id)) return ws.close(4001, 'datos');
  const room = code + (u.get('aparte') || ''); // «aparte» obliga a usar el buzón: solo para pruebas
  if (!rooms.has(room)) rooms.set(room, new Map());
  const here = rooms.get(room); here.get(id)?.close(4000, 'otra');
  if (here.size >= 8 && !here.has(id)) return ws.close(4002, 'llena');
  here.set(id, ws);
  const sent = new Map(), seen = new Map(); let known = [], count = 0, busy = false, turn = 0, last = Date.now(), n = Date.now() * 100;
  const reg = `r:${code}`, alive = () => ws.readyState === 1 && here.get(id) === ws;
  ws.on('message', raw => {
    last = Date.now(); if (++count > 200) return; // tope por segundo
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (typeof m?.to !== 'string' || typeof m.d !== 'string' || m.to.length > 40) return;
    const w = here.get(m.to); if (w?.readyState === 1) return ok(w, id, { d: m.d });
    const l = sent.get(m.to) || []; l.push([++n, m.d]); while (l.length > 24) l.shift(); sent.set(m.to, l);
    box.set(`m:${code}:${m.to}:${id}`, l, { ttl: TTL }).catch(() => { });
  });
  const tick = async () => {
    count = 0; if (!alive() || busy) return; busy = true;
    try {
      if (turn++ % 4 === 0) { // quién está en la partida, también en otras copias
        const now = Date.now(), r = await box.get(reg) || {}; for (const k in r) if (now - r[k] > 40000) delete r[k];
        if (!r[id] || now - r[id] > 8000) { r[id] = now; await box.set(reg, r, { ttl: TTL }); }
        known = Object.keys(r);
      }
      for (const from of known) if (from !== id && !here.has(from)) {
        const l = await box.get(`m:${code}:${id}:${from}`); if (!alive()) break;
        for (const [k, d] of l || []) if (k > (seen.get(from) || 0)) { seen.set(from, k); ok(ws, from, { d }); }
      }
    } catch { } busy = false;
    if (Date.now() - last > 60000) ws.close(4003, 'inactivo');
  };
  const t = setInterval(tick, 700); tick();
  ws.on('close', () => { clearInterval(t); if (here.get(id) === ws) here.delete(id); if (!here.size) rooms.delete(room); });
  ws.on('error', () => { });
});
export default server;
