// Conexión entre celulares. En la app usa Bluetooth nativo; en la web, internet (servidor/api/juego.js). Con ?simulado en localhost, un simulador entre pestañas.
// Órdenes a la parte nativa: host{name} scan connect{id} send{peer,data} stop
// Eventos desde la parte nativa (Net.emit): hosting found{id,name} connected{peer} disconnected{peer} message{peer,data} error{msg}
const Net={on(){},emit(e){if(typeof e==='string')e=JSON.parse(e);Net.on(e)},kind:'none',post(){}};
(()=>{
 const ios=window.webkit?.messageHandlers?.bt,droid=window.AndroidBT;
 if(ios||droid){Net.kind='bluetooth';Net.post=c=>ios?ios.postMessage(JSON.stringify(c)):droid.post(JSON.stringify(c))}
 else if('BroadcastChannel'in window&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/simulado/.test(location.search)){Net.kind='simulado';const id=Math.random().toString(36).slice(2),ch=new BroadcastChannel('dominio');let host=null,peer=null;const peers=new Set();
  Net.post=c=>{const out=(to,ev,x)=>ch.postMessage({to,from:id,ev,...x});
   if(c.cmd==='host'){host=c.name;out('*','here',{name:host});Net.on({ev:'hosting'})}
   if(c.cmd==='scan')out('*','who');if(c.cmd==='connect'){peer=c.id;out(c.id,'hi')}
   if(c.cmd==='send')out(c.peer,'msg',{data:c.data});
   if(c.cmd==='stop'){for(const p of peers)out(p,'bye');if(peer)out(peer,'bye');peers.clear();host=peer=null}};
  ch.onmessage=({data:m})=>{if(m.to!=='*'&&m.to!==id)return;const r=(ev,x)=>ch.postMessage({to:m.from,from:id,ev,...x});
   if(m.ev==='who'&&host)r('here',{name:host});if(m.ev==='here')Net.on({ev:'found',id:m.from,name:m.name});
   if(m.ev==='hi'&&host){peers.add(m.from);r('ok');Net.on({ev:'connected',peer:m.from})}if(m.ev==='ok')Net.on({ev:'connected',peer:m.from});
   if(m.ev==='msg')Net.on({ev:'message',peer:m.from,data:m.data});if(m.ev==='bye'){peers.delete(m.from);Net.on({ev:'disconnected',peer:m.from})}};
  addEventListener('pagehide',()=>Net.post({cmd:'stop'}))}
 // Internet: host{code} join{code} send{peer,data} stop. La línea se renueva sola; «line» avisa si hay conexión.
 else if(/^https?:$/.test(location.protocol)&&'WebSocket'in window){Net.kind='internet';const URL_='wss://dominio-mundial.vercel.app/api/juego';let ws=null,next=null,room=null,wait=500,timer=null,renew=null;
  const open=()=>{clearTimeout(timer);if(!room||next)return;const mine=room,w=next=new WebSocket(`${URL_}?c=${room.code}&id=${room.id}`),limit=setTimeout(()=>w.close(),9000);
   w.onopen=()=>{clearTimeout(limit);if(room!==mine)return w.close();const old=ws;ws=w;next=null;wait=500;old?.close();clearTimeout(renew);renew=setTimeout(open,240000);Net.on({ev:'line',ok:true})}; // el servidor corta a los 5 minutos: se cambia antes
   w.onmessage=e=>{if(room!==mine)return;let m;try{m=JSON.parse(e.data)}catch{return}Net.on({ev:'message',peer:m.from,data:m.d})};
   w.onclose=e=>{clearTimeout(limit);if(next===w)next=null;else if(ws!==w)return;if(ws===w)ws=null;if(room!==mine)return;
    if(e.code===4000&&!next||e.code===4001||e.code===4002){room=null;clearTimeout(renew);return Net.on({ev:'closed',code:e.code})}
    if(!ws&&!next){Net.on({ev:'line',ok:false});timer=setTimeout(open,wait);wait=Math.min(wait*1.7,6000)}}};
  const stop=()=>{room=null;clearTimeout(timer);clearTimeout(renew);const a=ws,b=next;ws=next=null;a?.close();b?.close()};
  Net.post=c=>{if(c.cmd==='host'||c.cmd==='join'){stop();wait=500;room={code:c.code,id:c.cmd==='host'?'host':'j'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)};open()}
   if(c.cmd==='send'&&ws?.readyState===1)ws.send(JSON.stringify({to:c.peer,d:c.data}));if(c.cmd==='stop')stop();
   if(c.cmd==='wake'&&room){wait=500;if(ws&&c.fresh){const w=ws;ws=null;w.close()}if(!ws&&!next)open()}};
  addEventListener('online',()=>Net.post({cmd:'wake',fresh:true}))}
})();
Net.send=(peer,o)=>Net.post({cmd:'send',peer,data:JSON.stringify(o)});
// Al cerrar la partida se avisa a los demás y se apaga el Bluetooth cuando el aviso alcanzó a salir.
(()=>{let t=null;const raw=Net.post;Net.post=c=>{if(t&&c.cmd!=='send'){clearTimeout(t);t=null;raw({cmd:'stop'})}raw(c)};
Net.bye=ps=>{ps.forEach(p=>Net.send(p,{t:'bye'}));t=setTimeout(()=>{t=null;raw({cmd:'stop'})},700)}})();
