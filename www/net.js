// Conexión entre celulares. En la app usa Bluetooth nativo; en el navegador, un simulador entre pestañas para pruebas.
// Órdenes a la parte nativa: host{name} scan connect{id} send{peer,data} stop
// Eventos desde la parte nativa (Net.emit): hosting found{id,name} connected{peer} disconnected{peer} message{peer,data} error{msg}
const Net={on(){},emit(e){if(typeof e==='string')e=JSON.parse(e);Net.on(e)},kind:'none',post(){}};
(()=>{
 const ios=window.webkit?.messageHandlers?.bt,droid=window.AndroidBT;
 if(ios||droid){Net.kind='bluetooth';Net.post=c=>ios?ios.postMessage(JSON.stringify(c)):droid.post(JSON.stringify(c))}
 else if('BroadcastChannel'in window&&['localhost','127.0.0.1'].includes(location.hostname)){Net.kind='simulado';const id=Math.random().toString(36).slice(2),ch=new BroadcastChannel('dominio');let host=null,peer=null;const peers=new Set();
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
})();
Net.send=(peer,o)=>Net.post({cmd:'send',peer,data:JSON.stringify(o)});
// Al cerrar la partida se avisa a los demás y se apaga el Bluetooth cuando el aviso alcanzó a salir.
(()=>{let t=null;const raw=Net.post;Net.post=c=>{if(t&&c.cmd!=='send'){clearTimeout(t);t=null;raw({cmd:'stop'})}raw(c)};
Net.bye=ps=>{ps.forEach(p=>Net.send(p,{t:'bye'}));t=setTimeout(()=>{t=null;raw({cmd:'stop'})},700)}})();
