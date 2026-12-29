const $=s=>document.querySelector(s);
const COLORS=[['#d8382c','#fff','#e98f84'],['#e9cf1d','#241c00','#ecdf83'],['#3f9f3a','#fff','#9acb8d'],['#2f74c9','#fff','#90b6e2'],['#8b45b5','#fff','#c39fd8'],['#ece8dd','#241c00','#fbf9f2']];
const WEB='https://dominio-mundial.vercel.app/';
const APK='https://github.com/segmentamkt/dominio-mundial/releases/latest/download/Dominio.apk';
const TYPES=['Infantería','Caballería','Artillería','Comodín'],SAVE='partida3';
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
const myId=(Net.kind==='simulado'||/^localhost$/.test(location.hostname)&&/otro/.test(location.search)?null:store.get('id'))||(()=>{const i=Date.now().toString(36)+Math.random().toString(36).slice(2,8);store.set('id',i);return i})();
const online=Net.kind==='internet';
let mode=null,state=null,me=0,sel=null,dst=null,lobby=null,hostPeer=null,botTimer=null,peers={},found={};
let E,MAP,T,G,byArea,contP,decor,art,tan;
let anim=false,deal=null,placing=null,mvKey='',autoTimer=null,auto=true; // batalla en curso, reparto inicial y selector de tropas
// Crea elementos sin interpretar HTML: los nombres llegan de otros celulares.
function h(tag,p={},...kids){const e=document.createElement(tag);for(const k in p){if(k==='class')e.className=p[k];else if(k==='style')e.style.cssText=p[k];else if(k in e)e[k]=p[k];else e.setAttribute(k,p[k])}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
const btn=(t,f,c='',p={})=>h('button',{class:c,onclick:f,...p},t);
let tt;function toast(m){const e=$('#toast');e.textContent=m;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',2400)}
const clean=(s,d='Jugador')=>String(s??'').replace(/[\u0000-\u001f]/g,'').trim().slice(0,14)||d;
const dot=i=>h('span',{class:'dot',style:`background:${COLORS[i][0]}`});
// Los nombres escritos no se pueden grabar: la voz llama a cada uno por su color.
const who=p=>'Jugador '+['rojo','amarillo','verde','azul','morado','blanco'][state.players[p].color];
const troops=(n,t)=>Voice.has(n)?['Tienes',n,t]:['Tienes tropas nuevas'];
const col=p=>COLORS[state.players[p].color];
function icon(k,c,px=64){const s=Art.sprite(k,c,px),v=h('canvas',{width:px*2,height:px*2});v.getContext('2d').drawImage(s,0,0);return v}

/* ---------- Tablero ---------- */
const cv=$('#map'),cx=cv.getContext('2d'),cam={x:0,y:0,z:1},view={l:0,t:0,r:0,b:0};let VW=0,VH=0,dirty=true,shown=[],lay=null,settleT=null,dealt=-1;
const geo={};
function setMap(k){if(MAP===MAPS[k])return;E=Engines[k];MAP=MAPS[k];T=MAP.terr;
 const g=geo[k]??=(()=>({G:T.map(t=>({p:new Path2D(t.d),b:t.b})),byArea:T.map((_,i)=>i).sort((a,b)=>T[b].a-T[a].a),contP:Object.values(MAP.continents).filter(c=>c.d).map(c=>({...c,p:new Path2D(c.d)})),decor:new Path2D(MAP.decor)}))();
 ({G,byArea,contP,decor}=g);art=g.art;lay=null;if(!art)setTimeout(()=>{if(MAP!==MAPS[k])return;art=g.art??=Art.board(MAP,G,contP);for(const o in geo)if(o!==k)delete geo[o].art;dirty=true},50);fit()} // el fondo se pinta después de mostrar los botones
const CX=()=>(view.l+VW-view.r)/2,CY=()=>(view.t+VH-view.b)/2,aw=()=>Math.max(80,VW-view.l-view.r),ah=()=>Math.max(80,VH-view.t-view.b);
const minZ=()=>Math.min(aw()/MAP.W,ah()/(MAP.bot-MAP.top));
function insets(){view.l=view.t=view.r=view.b=0;if(!$('#side').hidden){if(innerWidth>innerHeight)view.l=$('#side').offsetWidth;else{view.t=$('#players').offsetHeight;view.b=Math.min($('#panel').offsetHeight,innerHeight*.3)}}}
function resize(){const r=Math.min(devicePixelRatio||1,2);lay=null;VW=innerWidth;VH=innerHeight;cv.width=VW*r;cv.height=VH*r;insets();fit()}
function fit(){insets();cam.z=innerWidth>innerHeight||MAP.classic!==true&&state==null?minZ():Math.max(minZ(),ah()/(MAP.bot-MAP.top)*.8);if(!MAP.classic&&state)cam.z=Math.max(cam.z,ah()/(MAP.bot-MAP.top));cam.x=MAP.W/2;cam.y=(MAP.top+MAP.bot)/2;clampCam()}
function clampCam(){cam.z=Math.max(minZ(),Math.min(MAP.classic?4:90,cam.z));const hw=aw()/2/cam.z,hh=ah()/2/cam.z,c=(v,lo,hi,k)=>lo+k>hi-k?(lo+hi)/2:Math.max(lo+k,Math.min(hi-k,v));cam.x=c(cam.x,0,MAP.W,hw);cam.y=c(cam.y,MAP.top,MAP.bot,hh);dirty=true}
const sx=x=>(x-cam.x)*cam.z+CX(),sy=y=>(y-cam.y)*cam.z+CY();
function focus(i,z){if(z)cam.z=Math.max(cam.z,z);cam.x=T[i].x;cam.y=T[i].y;clampCam()}
function targets(){if(!state||sel==null||!mine())return new Set();if(state.phase==='attack')return new Set(T[sel].adj.filter(j=>!E.ally(state,state.owner[j],state.turn)));if(state.phase==='fortify')return E.reach(state,sel);return new Set()}
// Territorios desde donde se puede atacar o mover: los demás se oscurecen, como en el original.
function usable(){const s=state,o=new Set();if(mine()&&(s.phase==='attack'||s.phase==='fortify'))s.owner.forEach((p,i)=>{if(p===s.turn&&s.troops[i]>1&&T[i].adj.some(j=>s.phase==='attack'?!E.ally(s,s.owner[j],p):s.owner[j]===p))o.add(i)});return o}
const DEAL=3400,hidden=i=>deal&&deal.rank[i]*DEAL/E.N>Date.now()-deal.t;
function startDeal(){const o=T.map((_,i)=>i).sort(()=>Math.random()-.5),rank=[];o.forEach((i,k)=>rank[i]=k);deal={t:Date.now(),rank};Sound.play('reparto');setTimeout(()=>{deal=null;dirty=true;if(state)refresh()},DEAL+250)}
// El terreno se dibuja en un lienzo más grande que la pantalla. Al mover el mapa solo se desliza esa imagen; se rehace si cambia la partida, se sale del borde o termina un acercamiento.
function terrain(cx,r,z,ox,oy,w,h,tg,dim,lit){const W=MAP.W,top=MAP.top,H=MAP.bot-top;
 cx.setTransform(r,0,0,r,0,0);cx.fillStyle=cx.createPattern(tan??=Art.rough(256,[184,148,88],60,5),'repeat');cx.fillRect(0,0,w,h);cx.fillStyle='rgba(120,72,10,.38)';cx.fillRect(0,0,w,h);
 cx.setTransform(r*z,0,0,r*z,r*ox,r*oy);cx.imageSmoothingQuality='high';cx.drawImage(art.bg,0,top,W,H);cx.lineJoin='round';
 const L=-ox/z,R=(w-ox)/z,U=-oy/z,D=(h-oy)/z,vis=i=>{const b=G[i].b;return b[2]>L&&b[0]<R&&b[3]>U&&b[1]<D};
 // rutas por mar: curva punteada con su sombra
 const sea=new Path2D(),arc=(a,b,c,d)=>{const k=Math.hypot(c-a,d-b)*.12,m=Math.hypot(c-a,d-b)||1;sea.moveTo(a,b);sea.quadraticCurveTo((a+c)/2+(d-b)/m*k,(b+d)/2-(c-a)/m*k,c,d)};for(const[,,a,b,c,d]of MAP.sea){arc(a,b,c,d);if(c<0||c>W){const w=c<0?W:-W;arc(a+w,b,c+w,d)}}
 cx.setLineDash([7/z,4.5/z]);cx.strokeStyle='rgba(0,0,0,.3)';cx.lineWidth=3.4/z;cx.translate(1.5/z,2.5/z);cx.stroke(sea);cx.translate(-1.5/z,-2.5/z);cx.strokeStyle='#120c04';cx.lineWidth=1.7/z;cx.stroke(sea);cx.setLineDash([]);
 const hp=cx.createPattern(Art.hatch(),'repeat');hp.setTransform(new DOMMatrix().scale(.5/z));
 for(const i of byArea)if(vis(i)){cx.fillStyle=state&&!hidden(i)?col(state.owner[i])[2]:'#cfcdc8';cx.fill(G[i].p,'evenodd')}
 cx.drawImage(art.sh,0,top,W,H);
 for(const i of byArea)if(vis(i)){const p=G[i].p;cx.fillStyle=hp;cx.fill(p,'evenodd');if(dim&&i!==sel&&!lit.has(i)){cx.fillStyle='rgba(24,16,4,.52)';cx.fill(p,'evenodd')}cx.strokeStyle='rgba(22,15,6,.9)';cx.lineWidth=1.2/z;cx.stroke(p)}
 cx.globalAlpha=1;const cw=Math.max(2.4,Math.min(5.5,z*10));for(const c of contP){cx.strokeStyle='rgba(12,7,2,.8)';cx.lineWidth=(cw+2)/z;cx.stroke(c.p);cx.strokeStyle=c.color;cx.lineWidth=cw/z;cx.stroke(c.p);cx.strokeStyle='rgba(255,255,255,.38)';cx.lineWidth=cw*.28/z;cx.stroke(c.p)}
}
function render(){requestAnimationFrame(render);if(deal){const k=Math.floor((Date.now()-deal.t)/140);if(k!==dealt){dealt=k;dirty=true}}if(!dirty||anim||!art)return;dirty=false;
 const r=cv.width/VW,z=cam.z,now=performance.now(),tg=targets(),dim=!!state&&mine()&&!deal&&(state.phase==='attack'||state.phase==='fortify'),lit=dim&&sel==null?usable():tg;
 const sig=[MAP.id,state?.owner.join(''),deal?dealt:'',dim,dim?sel:'',[...lit]].join('/'),ox=CX()-cam.x*z,oy=CY()-cam.y*z,mx=Math.round(VW/4),my=Math.round(VH/4),w=VW+2*mx,h=VH+2*my;
 const place=()=>{const k=z/lay.z;return[ox-lay.ox*k,oy-lay.oy*k,w*k,h*k]};let b=lay&&place();const out=b&&(b[0]>.5||b[1]>.5||b[0]+b[2]<VW-.5||b[1]+b[3]<VH-.5),zoomed=lay&&lay.z!==z,calm=now-(lay?.zt??0)>130;
 if(!lay||lay.sig!==sig||(out||zoomed&&(lay.settle||z/lay.z>1.8))&&calm){const c=lay?.c||document.createElement('canvas');if(!lay){c.width=w*r;c.height=h*r}lay={c,sig,z,ox:ox+mx,oy:oy+my,zt:now};terrain(c.getContext('2d'),r,z,lay.ox,lay.oy,w,h,tg,dim,lit);b=place()}
 else if(out||zoomed){clearTimeout(settleT);settleT=setTimeout(()=>{if(lay)lay.settle=true;dirty=true},140)}
 cx.setTransform(r,0,0,r,0,0);cx.globalAlpha=1;if(b[0]>.5||b[1]>.5||b[0]+b[2]<VW-.5||b[1]+b[3]<VH-.5){cx.fillStyle='#8f6f3c';cx.fillRect(0,0,VW,VH);cx.drawImage(art.bg,ox,oy+MAP.top*z,MAP.W*z,(MAP.bot-MAP.top)*z)}
 cx.drawImage(lay.c,Math.round(b[0]*r)/r,Math.round(b[1]*r)/r,b[2],b[3]);
 if(state&&(sel!=null||tg.size)){cx.setTransform(r*z,0,0,r*z,r*ox,r*oy);cx.lineJoin='round';cx.strokeStyle='#fff';cx.lineWidth=2.4/z;for(const i of tg)cx.stroke(G[i].p);if(sel!=null){cx.strokeStyle='#fff7a8';cx.lineWidth=4/z;cx.stroke(G[sel].p)}}
 cx.setTransform(r,0,0,r,0,0);shown=[];cx.textAlign='center';cx.textBaseline='middle';
 for(const c of contP){const x=sx(c.at[0]),y=sy(c.at[1]),k=Math.max(.75,Math.min(1.25,z*2.6)),w=42*k,q=30*k;cx.fillStyle='rgba(35,25,12,.82)';cx.strokeStyle=c.color;cx.lineWidth=2;cx.beginPath();cx.roundRect(x-w/2,y-q/2,w,q,4);cx.fill();cx.stroke();cx.fillStyle='#fff';cx.font=`700 ${10*k}px system-ui,sans-serif`;cx.fillText('Bonus',x,y-7*k);cx.font=`800 ${13*k}px system-ui,sans-serif`;cx.fillText('+'+c.bonus,x,y+6*k)}
 if(!state)return;MAP.classic?soldiers(z,tg,false,r):badges(z,tg,false,r)}
function balloon(i,x,y,q,hot,ax,ay){const c=col(state.owner[i]),s=String(state.troops[i]);q=s.length>2?q*1.25:q;cx.fillStyle=c[0];cx.strokeStyle=hot?'#fff':'#1d1408';cx.lineWidth=hot?2.2:1.2;if(ax!=null){cx.beginPath();cx.moveTo(x-q*.45,y+q*.6);cx.lineTo(ax,ay);cx.lineTo(x+q*.25,y+q*.8);cx.fill();cx.stroke()}cx.beginPath();cx.arc(x,y,q,0,7);cx.fill();cx.stroke();if(q>6){const g=cx.createRadialGradient(x-q*.35,y-q*.45,q*.05,x,y,q);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(0,0,0,.34)');cx.fillStyle=g;cx.fill()}cx.fillStyle=c[1];cx.font=`800 ${q*1.25}px system-ui,sans-serif`;cx.fillText(s,x,y+q*.06)}
function label(i,x,y){cx.font='700 12px system-ui,sans-serif';cx.lineWidth=3.5;cx.strokeStyle='#1d1408';cx.strokeText(T[i].n,x,y);cx.fillStyle='#fff';cx.fillText(T[i].n,x,y)}
function soldiers(z,tg,dim,r){const S=Math.max(17,Math.min(60,z*(MAP.dense?72:62))),big=i=>MAP.dense?Math.max(17,Math.min(S,T[i].r*z*1.9)):S,dots=[],on=(x,y)=>x>-60&&x<VW+60&&y>-60&&y<VH+60,X=i=>sx(T[i].x),Y=i=>sy(T[i].y),hot=i=>i===sel||i===dst||tg.has(i);
 // En mapas con muchos países, los que se ven muy pequeños muestran solo el número; al acercar aparece el soldado.
 const small=i=>MAP.dense&&T[i].r*z<8.5,all=T.map((_,i)=>i).filter(i=>on(X(i),Y(i))&&!hidden(i)),free=(x,y,k)=>!shown.some(o=>Math.hypot(o.x-x,o.y-y)<o.q+k);
 for(const i of all.filter(i=>!small(i)).sort((a,b)=>T[a].y-T[b].y)){const x=X(i),y=Y(i),s=big(i),q=Math.max(7.5,Math.min(15,s*.36));cx.globalAlpha=dim&&!hot(i)?.55:1;const m=Art.sprite(Art.kind(state.troops[i]),col(state.owner[i])[0],Math.round(s*r));cx.drawImage(m,x-s-q*.3,y+s*.55-s*1.85,s*2,s*2);balloon(i,x+q*.9,y-s*.62,q,hot(i),x-q*.1,y-s*.1);shown.push({i,x:x+q*.9,y:y-s*.62,q})}
 for(const i of all.filter(small).sort((a,b)=>hot(b)-hot(a)||T[b].r-T[a].r)){const x=X(i),y=Y(i);if(!hot(i)&&!free(x,y,7.5)){dots.push(i);continue}cx.globalAlpha=dim&&!hot(i)?.55:1;balloon(i,x,y,8,hot(i));shown.push({i,x,y,q:8})}
 cx.globalAlpha=1;for(const i of dots){cx.beginPath();cx.arc(X(i),Y(i),3,0,7);cx.fillStyle=col(state.owner[i])[0];cx.fill();cx.strokeStyle='#1d1408';cx.lineWidth=1;cx.stroke()}
 const boxes=[],lab=(i,must)=>{const x=X(i),y=Y(i)+(small(i)?17:big(i)*.55+9),w=T[i].n.length*3.4+3;if(!must&&(boxes.some(b=>Math.abs(b[0]-x)<b[2]+w&&Math.abs(b[1]-y)<14)||shown.some(o=>o.i!==i&&Math.abs(o.x-x)<o.q+w&&Math.abs(o.y-y)<o.q+7)))return;boxes.push([x,y,w]);label(i,x,y)},zl=MAP.dense?.42:.62;if(z>zl)for(const i of [...all].sort((a,b)=>T[b].a-T[a].a))if(i!==sel&&i!==dst&&(!MAP.dense||T[i].r*z>13))lab(i);for(const i of new Set([sel,dst]))if(i!=null)lab(i,true)}
function badges(z,tg,dim){const dots=[];for(const i of new Set([dst,sel,...tg,...byArea].filter(i=>i!=null))){const x=sx(T[i].x),y=sy(T[i].y);if(x<-20||x>VW+20||y<-20||y>VH+20||hidden(i))continue;const q=state.troops[i]>99?14:11;if(shown.some(o=>Math.hypot(o.x-x,o.y-y)<o.q+q+1)){dots.push([i,x,y]);continue}shown.push({i,x,y,q})}
 for(const[i,x,y]of dots)if(T[i].r*z<5){cx.beginPath();cx.arc(x,y,3,0,7);cx.fillStyle=col(state.owner[i])[0];cx.fill();cx.strokeStyle='#1d1408';cx.lineWidth=1;cx.stroke()}
 for(const{i,x,y,q}of shown){const hot=i===sel||i===dst||tg.has(i);cx.globalAlpha=dim&&!hot?.55:1;balloon(i,x,y,Math.min(q,11),hot);if(z>6&&T[i].r*z>16||i===sel||i===dst)label(i,x,y+q+9)}cx.globalAlpha=1}
function hit(x,y){const near=()=>{let b=null,d=1e9;for(const o of shown){const e=Math.hypot(o.x-x,o.y-y);if(e<o.q+3&&e<d){d=e;b=o.i}}return b};let b=MAP.classic?null:near();if(b!=null)return b;
 const wx=(x-CX())/cam.z+cam.x,wy=(y-CY())/cam.z+cam.y;cx.save();cx.setTransform(1,0,0,1,0,0);for(let k=byArea.length-1;k>=0;k--)if(cx.isPointInPath(G[byArea[k]].p,wx,wy,'evenodd')){b=byArea[k];break}cx.restore();if(b!=null)return b;b=near();if(b!=null)return b;
 let bd=26;T.forEach((t,i)=>{const d=Math.hypot(sx(t.x)-x,sy(t.y)-y);if(d<bd){bd=d;b=i}});return b}
const ptr=new Map();let moved=0,pinch=0,holdT=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);if(!ptr.size)moved=0;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size>1)moved=99;pinch=0;clearTimeout(holdT);const x=e.clientX,y=e.clientY;holdT=setTimeout(()=>{if(ptr.size===1&&moved<=8&&hold(hit(x,y)))moved=99},480)});
cv.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(ptr.size===1){moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(moved>8){cam.x-=(n[0]-o[0])/cam.z;cam.y-=(n[1]-o[1])/cam.z;clampCam()}}ptr.set(e.pointerId,n);if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d}});
const up=e=>{clearTimeout(holdT);if(ptr.delete(e.pointerId)&&!ptr.size&&moved<=8&&e.type==='pointerup')tap(hit(e.clientX,e.clientY));pinch=0};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.002))},{passive:false});
function zoomAt(x,y,k){const wx=(x-CX())/cam.z+cam.x,wy=(y-CY())/cam.z+cam.y;cam.z*=k;clampCam();cam.x=wx-(x-CX())/cam.z;cam.y=wy-(y-CY())/cam.z;clampCam()}

/* ---------- Turnos ---------- */
const cur=()=>state.players[state.turn],humans=()=>state.players.filter(p=>!p.bot&&p.alive).length;
let gate=false; // en un solo celular con varias personas: espera a que lo reciba el siguiente
const mine=()=>state&&state.phase!=='over'&&!cur().bot&&!gate&&(mode==='local'||state.turn===me);
function send(a){if(!mine())return;if(mode==='client'){const m={t:'act',a,n:++actN};if(online)pend.push({m,t:Date.now()});return Net.send(hostPeer,m)}const e=E.apply(state,state.turn,a);if(e)return toast(e);changed()}
let deadline=0,turnKey='';
let lastTick=Date.now();
function clockCheck(){if(!state||mode==='client')return;const k=`${state.turn}/${state.round}/${state.phase==='setup'}`;if(k!==turnKey){turnKey=k;deadline=Date.now()+state.clock*1000+(deal?DEAL:0);if(mode==='local'&&!cur().bot&&humans()>1&&state.phase!=='over'){gate=true;deal?setTimeout(()=>state&&gate&&passPhone(),DEAL):passPhone()}}}
setInterval(()=>{const gap=Date.now()-lastTick;lastTick+=gap;if(gap>3000&&mode!=='client'){deadline+=gap;for(const p in heard)heard[p]+=gap} // el celular estuvo dormido: ese tiempo no cuenta
 if(!state||!state.clock||state.phase==='over')return;const e=$('.plate.on small');if(e&&!cur().bot){const x=gate?'':Math.max(0,Math.min(state.clock,Math.ceil((deadline-Date.now())/1000)))+' s';if(e.textContent!==x){e.textContent=x;const n=parseInt(x);if(n<=10&&n>0&&mine()&&!anim){Sound.play('reloj');if(n===10)Voice.say('Quedan diez segundos')}}}if(mode!=='client'&&!gate&&!cur().bot&&Date.now()>deadline){toast(`Se acabó el tiempo de ${cur().name}`);if($('#modal').dataset.k==='cards')closeModal();E.timeout(state);changed()}},250);
function passPhone(){modal('gate',h('h2',{},`Turno de ${cur().name}`),h('p',{},'Pásale el celular. El tiempo empieza al tocar el botón.'),btn('Empezar turno',()=>{gate=false;deadline=Date.now()+state.clock*1000;closeModal();refresh()},'main'))}
// Ritmo del original: espera, giran los dados, pelean y quedan unos segundos para parar o retirarse.
const T_FIRST=1900,T_SPIN=560,T_FIRE=420,T_FALL=480,T_NEXT=1750,T_ROLL=T_SPIN+T_FIRE+T_FALL;
const boring=b=>state.players[b.p??state.turn].bot&&state.players[b.q].bot; // máquina contra máquina: se resuelve sin ventana
let clockV=-1;
function changed(){clockCheck();if(mode!=='client'){const l=state.last;
  if(state.v!==clockV){clockV=state.v;if(l?.type==='battle')deadline+=T_ROLL+(l.end?600:T_NEXT);else if(l?.type==='attack')deadline+=T_FIRST} // la batalla no gasta el tiempo del turno
  if(state.phase==='over')store.del(SAVE);else store.set(SAVE,{mode,state,seats:lobby?.seats,code:lobby?.code});if(mode==='host')broadcast();clearTimeout(botTimer);
  if(state.phase!=='over'&&cur().bot){const fight=state.battle||(l?.type==='battle'&&l),seen=fight&&!boring(fight);
   const d=deal?DEAL+500:state.phase==='battle'?(seen?(state.battle.A.length?T_ROLL+T_NEXT:T_FIRST):90):l?.type==='battle'&&seen?T_ROLL+2400:state.phase==='setup'?60:320;
   botTimer=setTimeout(()=>{const e=E.apply(state,state.turn,E.bot(state));if(e)console.error('bot',e);changed()},d)}}
 refresh()}
let prev={turn:-1,phase:'',v:-1},stage='';
function refresh(){const l=state.last,fresh=state.v!==prev.v;if(fresh&&l?.type==='battle'&&prev.v>=0&&!boring(l)){prev.v=state.v;return roll(l)}if(!anim)settle(fresh)}
function settle(fresh){const l=state.last;
 if(state.turn!==prev.turn||state.phase!==prev.phase&&state.phase!=='battle'){sel=dst=null;placing=null}
 if(fresh&&l&&prev.v>=0){const k={place:'colocar',trade:'cartas',fortify:'mover',occupy:'mover',retreat:'retirada'}[l.type];if(k)Sound.play(k,90);if(l.type==='attack'&&state.battle&&!boring(state.battle)){Sound.play('ataque');Voice.say([T[l.from].n,'ataca a',T[l.to].n],true)}if(l.type==='retreat')Voice.say('Retirada',true);if(l.type==='trade')Voice.say([l.n,'tropas nuevas'])}
 if(fresh&&l?.type==='trade'&&!mine())toast(`${state.players[l.p].name} cambió cartas por ${l.n} tropas`);
 if(state.phase==='over'&&prev.phase!=='over')setTimeout(()=>state?.phase==='over'&&winner(),l?.type==='battle'?1500:300);
 prev={turn:state.turn,phase:state.phase,v:state.v};
 if(sel!=null&&mine()&&state.owner[sel]!==state.turn)sel=null;if(dst!=null&&!targets().has(dst))dst=null;if(placing!=null&&(!mine()||!state.pool||state.owner[placing]!==state.turn))placing=null;
 // Anuncios grandes al cambiar de etapa.
 if(mine()&&!deal){const ph=['battle','occupy'].includes(state.phase)?'attack':state.phase,k=`${state.turn}/${state.round}/${ph}`;if(k!==stage){stage=k;const n=cur().name;if(ph==='setup'||ph==='reinforce')Sound.play('turno');else if(state.phase==='attack')Sound.play('marcha');
  ({setup:()=>banner(n,`Tienes ${state.pool} tropas nuevas`,[who(state.turn),...troops(state.pool,'tropas nuevas')]),reinforce:()=>banner(n,`Tienes ${state.pool} tropas para colocar`,[who(state.turn),...troops(state.pool,'tropas para colocar')]),attack:()=>state.phase==='attack'&&banner(n,'comienza a atacar',[who(state.turn),'comienza a atacar']),fortify:()=>banner(n,'Moviliza tus tropas para fortificar',['Moviliza tus tropas para fortificar'])})[ph]?.()}}
 drawPlates();drawPanel();drawBattle();drawMover();dirty=true}
let bq=[],bt=null;
function banner(a,b,say=[],ms=1500){bq.push([a,b,ms,say]);if(bq.length>3)bq.splice(1,1);if(!bt)nextBanner()}
function nextBanner(){const B=$('#banner'),x=bq.shift();if(!x){bt=null;B.hidden=true;return}B.hidden=false;Voice.say(x[3]);B.style.setProperty('--ms',x[2]+'ms');B.replaceChildren(h('div',{},h('small',{},x[0]),x[1]&&h('strong',{},x[1])));bt=setTimeout(nextBanner,x[2])}
function clearShow(){Voice.stop();clearTimeout(bt);bt=null;bq=[];$('#banner').hidden=$('#battle').hidden=$('#mover').hidden=true;clearTimeout(autoTimer);clearTimeout(warTimer);clearInterval(spinT);anim=false;war=null;deal=null;placing=null;mvKey='';stage='';clockV=-1}
function hold(i){if(i==null||!state||deal||!mine()||!['setup','reinforce'].includes(state.phase)||state.owner[i]!==state.turn||cur().cards.length>=5)return false;sel=placing=i;refresh();return true}
function tap(i){if(!state||gate||deal||anim)return;if(i==null){sel=dst=null;return refresh()}
 if(!mine()){sel=i;return refresh()}const own=state.owner[i]===state.turn,ph=state.phase;
 if(ph==='battle'||ph==='occupy')return;
 if(ph==='setup'||ph==='reinforce'){sel=own?i:null;if(!own){toast('Coloca tropas solo en tus territorios');return refresh()}if(cur().cards.length>=5)return cardsModal();return send({type:'place',t:i,n:1})}
 if(sel!=null&&targets().has(i)){if(ph==='attack')return send({type:'attack',from:sel,to:i});dst=i}else if(i===sel){sel=dst=null}else{sel=own?i:null;dst=null;if(!own)toast(`${T[i].n}: ${state.players[state.owner[i]].name}, ${state.troops[i]} ${state.troops[i]===1?'tropa':'tropas'}`);else if(state.troops[i]<2)toast(ph==='attack'?'Necesitas al menos dos tropas para atacar':'Aquí no hay tropas de sobra')}
 refresh()}

/* ---------- Información y acciones ---------- */
function drawPlates(){$('#side').hidden=false;const s=state;$('#players').replaceChildren(...s.players.map((p,i)=>{const pc=Math.round(E.count(s,i)/E.N*100),n=Array.isArray(p.cards)?p.cards.length:p.cards,on=i===s.turn&&s.phase!=='over';
 return h('button',{class:`plate ${on?'on':''} ${p.alive?'':'dead'}`,onclick:()=>playerInfo(i)},h('i',{style:`background:${COLORS[p.color][2]}`},icon(0,COLORS[p.color][0],30)),h('span',{},p.name),h('small',{},on&&s.clock&&!p.bot?'':`${n} 🂠`),h('div',{class:'bar'},h('b',{style:`width:${pc}%;background:${COLORS[p.color][0]}`}),h('em',{},pc+' %')))}))}
// Selector de tropas entre dos lugares: colocar varias, ocupar lo conquistado o fortificar.
function drawMover(){const M=$('#mover'),s=state;let o=null;
 if(mine()&&s.phase==='occupy'){const{from,to,max}=s.occupy;o={dim:1,a:'Moviliza tus tropas al territorio conquistado.',b:`${T[from].n} y ${T[to].n}`,l:T[from].n,r:T[to].n,L:s.troops[from]+1,R:0,max,ok:n=>send({type:'occupy',n})}}
 else if(mine()&&placing!=null)o={dim:1,a:'Colocando tropas en',b:T[placing].n,l:'Reservas',r:T[placing].n,L:s.pool,R:s.troops[placing],max:s.pool,ok:n=>{const t=placing;placing=null;send({type:'place',t,n})},no:()=>{placing=null;refresh()}};
 else if(mine()&&s.phase==='fortify'&&dst!=null&&s.troops[sel]>1)o={l:T[sel].n,r:T[dst].n,L:s.troops[sel],R:s.troops[dst],max:s.troops[sel]-1,ok:n=>send({type:'fortify',from:sel,to:dst,n}),no:()=>{dst=null;refresh()}};
 if(!o){M.hidden=true;mvKey='';return}const k=`${s.v}/${s.phase}/${placing}/${sel}/${dst}`;if(k===mvKey)return;mvKey=k;M.hidden=false;if(s.phase==='occupy')Voice.say(['Territorio conquistado','Moviliza tus tropas'],true);M.className=o.dim?'dim':'';let n=o.max;
 const c=p=>`background:${col(s.turn)[0]};color:${col(s.turn)[1]}`,x=h('b',{class:'ball',style:c()}),y=h('b',{class:'ball',style:c()}),paint=()=>{x.textContent=o.L-n;y.textContent=o.R+n},bar=h('input',{type:'range',min:1,max:o.max,value:n,'aria-label':'Tropas que pasan',oninput:e=>{n=+e.target.value;paint()}}),step=d=>()=>{n=Math.max(1,Math.min(o.max,n+d));bar.value=n;paint()};paint();
 M.replaceChildren(o.a?h('div',{class:'say'},h('small',{},o.a),h('strong',{},o.b)):'',h('div',{class:'move'},h('div',{class:'ends'},h('span',{},o.l),h('span',{},o.r)),h('div',{class:'track'},x,btn('−',step(-1),'',{'aria-label':'Una menos'}),bar,btn('+',step(1),'',{'aria-label':'Una más'}),y),h('div',{class:'row'},btn('Aceptar',()=>o.ok(n),'green grow'),o.no&&btn('Cancelar',o.no,'red grow'))))}
const place=i=>`${T[i].n} (${state.troops[i]})`;
const stamp=c=>h('span',{class:'stamp'},E.cardType(c)===3?'🌍':icon(E.cardType(c),'#7a6038',27));
function handOf(){if(mode==='local'){return cur().bot?(humans()===1?state.players.find(p=>!p.bot).cards:[]):gate?[]:cur().cards}return state.players[me].cards}
function lastText(){const l=state.last;if(!l)return'';const n=state.players[l.p].name;return{place:()=>`${n} colocó ${l.n} en ${T[l.t].n}`,battle:()=>l.won?`${n} conquistó ${T[l.to].n}`:`${T[l.from].n} atacó ${T[l.to].n}`,attack:()=>`${n} ataca ${T[l.to].n} desde ${T[l.from].n}`,retreat:()=>`${n} se retiró de ${T[l.to].n}`,fortify:()=>`${n} movió ${l.n} a ${T[l.to].n}`,occupy:()=>`${n} ocupó ${T[l.to].n} con ${l.n}`,trade:()=>`${n} cambió cartas por ${l.n} tropas`,timeout:()=>`A ${n} se le acabó el tiempo`}[l.type]?.()||''}
function drawPanel(){const P=$('#panel'),s=state,k=[],hand=handOf(),add=(...x)=>k.push(...x);
 const cards=h('button',{class:'slots',onclick:cardsModal,'aria-label':'Ver cartas'},hand.length?hand.map(stamp):'Sin cartas');
 if(s.phase==='over')add(h('h2',{},'Fin de la partida'),btn('Ver resultado',winner,'main'));
 else if(!mine())add(h('h2',{},`Juega ${cur().name}`),h('p',{},sel!=null?`${T[sel].n}: ${s.players[s.owner[sel]].name}, ${s.troops[sel]} tropas`:lastText()||'Esperando su jugada'));
 else if(s.phase==='setup'||s.phase==='reinforce'){const must=cur().cards.length>=5;add(h('h2',{},must?'Debes cambiar cartas':`Te quedan ${s.pool} tropas`));if(must)add(btn('Cambiar cartas',cardsModal,'main'));else{add(h('p',{},'Toca un territorio tuyo para colocar una. Mantén presionado para elegir cuántas.'));if(sel!=null)add(btn(`Colocar varias en ${T[sel].n}`,()=>hold(sel),'main'));if(s.phase==='reinforce'&&E.findSet(cur().cards))add(btn(`Cambiar cartas por ${E.setValue(s.sets)}`,cardsModal))}}
 else if(s.phase==='attack'){if(sel==null)add(h('h2',{},'Etapa de ataque'),h('p',{},'Toca un territorio tuyo con dos tropas o más y luego el que quieres atacar.'));
  else add(h('h2',{},place(sel)),h('p',{},s.troops[sel]<2?'Necesita al menos dos tropas.':targets().size?'Toca el territorio que vas a atacar.':'No limita con enemigos.'));
  add(btn('Pasar ataque',()=>send({type:'endAttack'}),'red'))}
 else if(s.phase==='battle')add(h('h2',{},'En batalla'));
 else if(s.phase==='occupy')add(h('h2',{},'Territorio conquistado'),h('p',{},'Elige cuántas tropas pasan.'));
 else{add(h('h2',{},'Fortificación'),h('p',{},sel==null?'Mueve tropas una vez: toca el origen.':dst!=null?`De ${T[sel].n} a ${T[dst].n}`:s.troops[sel]>1&&targets().size?`${place(sel)}: toca el destino.`:`${T[sel].n} no puede mover tropas.`));add(btn('Pasar fortificación',()=>send({type:'endTurn'}),'red'))}
 const left=s.turns?Math.max(0,s.turns-s.round+1):0;
 k.push(cards,h('div',{class:'note'},h('span',{},`3 cartas = ${E.setValue(s.sets)} tropas`),h('span',{},s.phase==='setup'?'Colocación':s.turns?(left===1?'Último turno':`Quedan ${left} turnos`):`Turno ${s.round}`)));
 P.replaceChildren(...k.filter(Boolean));const o=view.b+view.t+view.l;insets();if(o!==view.b+view.t+view.l)clampCam()}

/* ---------- Batalla ---------- */
let war=null,warTimer=null,spinT=null;
const PIPS={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const die=(n,c,a=0)=>h('span',{class:'die',style:`background:${c[0]};transform:rotate(${a}deg)`,role:'img','aria-label':'Dado '+n},...Array.from({length:9},(_,i)=>h('u',{style:PIPS[n].includes(i)?`background:${c[1]}`:''})));
// Una tirada completa: giran, el ganador de cada pareja salta al centro, disparan y caen las bajas.
function roll(l){clearTimeout(autoTimer);clearTimeout(warTimer);clearInterval(spinT);anim=true;const R=n=>1+Math.floor(Math.random()*n);
 war={p:l.p,q:l.q,from:l.from,to:l.to,A:l.A,D:l.D,nA:l.ta+l.la,nD:l.td+l.ld,step:'spin'};Sound.play('dados');
 const spin=()=>{war.fa=l.A.map(()=>[R(6),R(90)-45]);war.fd=l.D.map(()=>[R(6),R(90)-45]);drawDice()};spin();drawBattle();spinT=setInterval(spin,80);
 warTimer=setTimeout(()=>{clearInterval(spinT);war.step='fire';drawBattle();Sound.play('golpe');Sound.play(Math.max(war.nA,war.nD)>=10?'canon':'disparo');warTimer=setTimeout(()=>{Object.assign(war,{step:'fall',nA:l.ta,nD:l.td,la:l.la,ld:l.ld});drawBattle();Sound.play('caida');
  warTimer=setTimeout(()=>{if(!l.end){anim=false;war.step='wait';return settle(true)}war.step='end';drawBattle();warTimer=setTimeout(()=>{anim=false;war=null;ended(l);settle(true)},500)},T_FALL)},T_FIRE)},T_SPIN)}
function ended(l){const S=state.players,hum=i=>mode==='local'?!S[i].bot:i===me,to=T[l.to].n;
 if(l.won){Sound.play(hum(l.q)&&!(mode==='local'&&hum(l.p))?'perdida':'conquista');if(hum(l.q))banner('Te han conquistado',to,['Te han conquistado',to]);else if(hum(l.p)&&state.phase!=='occupy')banner('Territorio conquistado',to,['Territorio conquistado']);if(l.out)banner(S[l.p].name,`eliminó a ${S[l.q].name}`,[who(l.q),'queda eliminado'])}
 else if(Sound.play('retirada'),hum(l.p)||hum(l.q))banner(`${T[l.from].n} no tiene tropas para atacar ${to}`,'',[T[l.from].n,'no tiene tropas para atacar',to])}
// Casillas de dados: atacante a la izquierda, bola o ganador en el centro, defensor a la derecha.
function drawDice(){const D=$('#dice');if(!D||!war)return;const a=col(war.p),d=col(war.q),w=war,hole=(...k)=>h('span',{class:'hole'},...k),ball=()=>h('span',{class:'orb'});
 if(!w.A.length)return D.replaceChildren(h('div',{class:'extra'}),h('div',{class:'line'},hole(die(3,a,-8)),hole(ball()),hole(die(4,d,8))),h('div',{class:'extra'}));
 const spin=w.step==='spin',back=w.step==='wait'&&!auto&&mine(),n=Math.min(w.A.length,w.D.length),fa=i=>spin?die(w.fa[i][0],a,w.fa[i][1]):die(w.A[i],a),fd=i=>spin?die(w.fd[i][0],d,w.fd[i][1]):die(w.D[i],d);
 D.replaceChildren(h('div',{class:'extra'},w.A.slice(n).map((_,i)=>fa(n+i))),h('div',{class:'lines'},Array.from({length:n},(_,i)=>{if(spin||back)return h('div',{class:'line'},hole(fa(i)),hole(ball()),hole(fd(i)));const win=w.A[i]>w.D[i];return h('div',{class:'line'},win?hole():hole(fa(i)),h('span',{class:'hole win'},win?fa(i):fd(i)),win?hole(fd(i)):hole())})),h('div',{class:'extra'},w.D.slice(n).map((_,i)=>fd(n+i))))}
function drawBattle(){const B=$('#battle'),s=state,b=s.battle;
 if(!anim){clearTimeout(autoTimer);if(!b||boring(b)){war=null;B.hidden=true;return}
  if(!war||war.from!==b.from||war.to!==b.to){auto=true;war={A:b.A,D:b.D};clearTimeout(bt);bt=null;bq=[];$('#banner').hidden=true}
  Object.assign(war,{p:s.turn,q:b.q,from:b.from,to:b.to,nA:s.troops[b.from],nD:s.troops[b.to],step:'wait',la:0,ld:0,sent:false});
  if(mine()&&auto)autoTimer=setTimeout(()=>act({type:'roll'}),b.A.length?T_NEXT:T_FIRST)}
 if(!war)return;const w=war,P=s.players,a=col(w.p),d=col(w.q),f=[h('canvas'),h('canvas')],me1=mode==='local'?!P[w.p].bot:w.p===me,me2=mode==='local'?!P[w.q].bot:w.q===me,off=w.step!=='wait'||!!w.sent||!mine(),tot=w.nA+w.nD||1;
 const face=(p,c)=>h('div',{class:'face'},h('span',{},P[p].name),h('i',{style:`background:${c[2]}`},icon(0,c[0],44))),B1=(t,f,c)=>btn(t,f,c,{disabled:off});
 B.hidden=false;B.replaceChildren(h('div',{class:'war'},h('div',{class:'power'},h('span',{},T[w.from].n),h('b',{class:'ball',style:`background:${a[0]};color:${a[1]}`},w.nA),h('div',{},h('u',{style:`width:${w.nA/tot*100}%;background:${a[0]}`}),h('u',{style:`flex:1;background:${d[0]}`})),h('b',{class:'ball',style:`background:${d[0]};color:${d[1]}`},w.nD),h('span',{},T[w.to].n)),
  h('div',{class:'fields'},...f,h('div',{style:`background:${a[0]};color:${a[1]}`},'ATACANTES'),h('div',{style:`background:${d[0]};color:${d[1]}`},'DEFENSORES')),
  h('div',{class:'roll'},face(w.p,a),h('div',{id:'dice'}),face(w.q,d)),
  me1?auto?h('div',{class:'cmd'},B1('Parar auto-ataque',()=>{auto=false;clearTimeout(autoTimer);drawBattle()},'red'),h('span',{},'Ataque automático'),B1('Retirada',()=>act({type:'retreat'}),'gray'))
   :h('div',{class:'cmd four'},[3,2,1].map(k=>btn(`Atacar con ${k} ${k>1?'dados':'dado'}`,()=>act({type:'roll',dice:k}),'red',{disabled:off||w.nA-1<k})),B1('Retirada',()=>act({type:'retreat'}),'gray'))
   :h('div',{class:'cmd'},h('span',{},me2?'Estás siendo atacado':'Eres espectador en esta batalla'))));
 drawDice();const fire=w.step==='fire',fall=w.step==='fall';Art.field(f[0],a[0],w.nA,false,fire,fall?w.la:0);Art.field(f[1],d[0],w.nD,true,fire,fall?w.ld:0)}
function act(a){if(!war||war.sent||!mine())return;clearTimeout(autoTimer);war.sent=true;send(a);if(war?.sent&&!anim)document.querySelectorAll('.cmd button').forEach(b=>b.disabled=true)}

/* ---------- Ventanas ---------- */
function modal(kind,...k){const m=$('#modal');m.hidden=false;m.dataset.k=kind;const g=kind==='gate';m.replaceChildren(h('div',{class:'box',role:'dialog'},...k,!g&&btn('Cerrar',closeModal,'plain')));m.onclick=e=>{if(e.target===m&&!g)closeModal()}}
function closeModal(){$('#modal').hidden=true;$('#modal').dataset.k=''}
function cardsModal(){const c=handOf();let pick=E.findSet(c)||[];const can=()=>state.phase==='reinforce'&&mine()&&E.validSet(pick);
 const go=btn('',()=>{if(can()){send({type:'trade',cards:pick});closeModal()}},'main'),grid=h('div',{class:'cards'});
 const paint=()=>{go.textContent=`Cambiar por ${E.setValue(state.sets)} tropas`;go.disabled=!can();grid.replaceChildren(...c.map(x=>h('button',{class:'card '+(pick.includes(x)?'on':''),onclick:()=>{pick=pick.includes(x)?pick.filter(y=>y!==x):[...pick,x].slice(-3);paint()}},E.cardType(x)===3?h('span',{class:'w'},'🌍'):icon(E.cardType(x),'#7a6038',44),TYPES[E.cardType(x)])))};paint();
 modal('cards',h('h2',{},'Tus cartas'),h('p',{},c.length?'Cambia tres iguales o tres diferentes al colocar tropas. El comodín reemplaza a cualquiera.':'Recibes una carta al pasar el turno si conquistaste al menos un territorio.'),grid,c.length?go:null)}
function playerInfo(i){const p=state.players[i],n=Array.isArray(p.cards)?p.cards.length:p.cards;
 modal('player',h('h2',{},p.name),h('p',{},`${E.count(state,i)} de ${E.N} territorios, ${E.troopsOf(state,i)} tropas y ${n} cartas. Recibe ${E.income(state,i)} tropas por turno.`),state.teams&&h('p',{},`Pareja: ${state.players[(i+2)%4].name}`),
  mode!=='client'&&p.alive&&!(mode==='host'&&i===0)&&state.phase!=='over'?btn(p.bot?'Devolver a una persona':'Que juegue la máquina',()=>{p.bot=!p.bot;turnKey='';gate=false;closeModal();changed()}):null)}
function continents(){const s=state;modal('cont',h('h2',{},'Continentes'),h('p',{},'Quien tiene un continente completo recibe tropas extra al empezar su turno.'),h('table',{},h('tr',{},h('th',{},'Continente'),h('th',{},'Va ganando'),h('th',{},'Bonus')),E.CONT.map(k=>{const L=E.byCont[k],c=s.players.map((_,p)=>L.filter(i=>s.owner[i]===p).length),m=Math.max(...c);return h('tr',{},h('td',{},MAP.continents[k].name),h('td',{},`${s.players[c.indexOf(m)].name} ${m}/${L.length}`),h('td',{},'+'+MAP.continents[k].bonus))})))}
function rules(){modal('rules',h('h2',{},'¿Cómo jugar?'),h('ul',{},...[['Inicio','los territorios se reparten al azar. Con 2, 3 o 4 jugadores recibes 40, 35 o 30 tropas y colocas las que sobran.'],['Colocación','recibes 1 tropa por cada 3 territorios (mínimo 3), más el bonus de tus continentes y el cambio de cartas.'],['Ataque','toca un territorio tuyo con dos tropas o más y luego un vecino enemigo. Los dados se tiran solos; con «Parar auto-ataque» eliges atacar con 3, 2 o 1 dados.'],['Dados','se compara el mayor de cada uno y luego el segundo. El que gana pasa al centro y el otro pierde una tropa; el empate lo gana quien defiende.'],['Conquista','decides cuántas tropas pasan al territorio, mínimo una.'],['Fortificación','mueve tropas una sola vez entre territorios tuyos conectados.'],['Cartas','una por turno si conquistaste algo. Los cambios dan 4, 6, 8, 10, 15, 20 y así hasta 60 tropas. Con cinco cartas es obligatorio.'],['Final','gana quien elimine a todos o tenga más territorios al acabarse los turnos.']].map(([a,b])=>h('li',{},h('b',{},a+': '),b))))}
function winner(){if($('#modal').dataset.k!=='win'){Sound.play('victoria',3000);const w=state.winner.map(who);Voice.say(!w.length?'Empate':[...w.flatMap((x,i)=>i?['y',x]:[x]),w.length>1?'ganan la partida':'gana la partida'],true)}const r=E.ranking(state),w=state.winner.map(p=>state.players[p].name);modal('win',h('h2',{},!w.length?'Empate':w.length>1?`Ganaron ${w.join(' y ')}`:`Ganó ${w[0]}`),h('table',{},h('tr',{},h('th',{},'Jugador'),h('th',{},'Territorios'),h('th',{},'Tropas')),r.map(g=>h('tr',{},h('td',{},g.ps.map(p=>state.players[p].name).join(' y ')),h('td',{},g.n),h('td',{},g.a)))),btn('Volver al inicio',leave,'main'))}
const soundBtn=()=>{const t=()=>Sound.on?'Quitar sonido':'Activar sonido',b=btn(t(),()=>{Sound.toggle();b.textContent=t()});return b};
const voiceBtn=()=>{const t=()=>Voice.on?'Quitar voces':'Activar voces',b=btn(t(),()=>{Voice.toggle();b.textContent=t()});return b};
addEventListener('click',e=>{if(e.target.closest?.('button'))Sound.play('boton')},true);
$('#menuBtn').onclick=()=>modal('menu',h('h2',{},'Partida'),btn('Continentes',continents),btn('Ver tablero completo',()=>{cam.z=0;cam.x=MAP.W/2;cam.y=(MAP.top+MAP.bot)/2;clampCam();closeModal()}),btn('¿Cómo jugar?',rules),soundBtn(),voiceBtn(),btn(mode==='client'?'Salir de la partida':'Guardar y salir',leave,'red'));
function leave(){scanning=false;clearTimeout(botTimer);clearShow();if(mode==='host')Net.bye(Object.keys(peers));else if(mode==='client')online&&hostPeer?Net.bye([hostPeer]):Net.post({cmd:'stop'});if(mode==='host'||state||lobby)store.del('sala');mode=null;pend=[];heard={};acks={};away.clear();line();awake(false);state=null;lobby=null;hostPeer=null;peers={};sel=dst=null;gate=false;turnKey='';prev={turn:-1,phase:'',v:-1};closeModal();$('#side').hidden=true;fit();home()}

/* ---------- Pantallas de inicio ---------- */
const show=(...k)=>{$('#screen').hidden=false;$('#screen').replaceChildren(h('div',{class:'box'},...k))};
const back=()=>btn('Volver',leave,'plain');
const opts={map:'paises',turns:10,clock:60,teams:false,...store.get('mesa3',{})};const maxP=()=>opts.map==='clasico'?4:6;
const pickOpt=(t,k,list,f)=>h('label',{},t,h('select',{onchange:e=>{opts[k]=list[e.target.selectedIndex][0];store.set('mesa3',opts);f?.()}},list.map(([v,x])=>h('option',{selected:opts[k]===v},x))));
const table=(n,f)=>[h('div',{class:'two'},pickOpt('Mapa','map',[['paises','Todos los países (202)'],['mundial','Mundial agrupado (117)'],['clasico','Clásico (42)']],f),pickOpt('Límite de turnos','turns',[[5,'5'],[10,'10'],[20,'20'],[0,'Conquista global']]),pickOpt('Tiempo por turno','clock',[[30,'30 segundos'],[40,'40 segundos'],[60,'60 segundos'],[120,'2 minutos'],[0,'Sin límite']]),
 n===4&&h('label',{class:'check'},h('input',{type:'checkbox',checked:opts.teams,onchange:e=>{opts.teams=e.target.checked;store.set('mesa3',opts)}}),'En parejas (1 y 3 contra 2 y 4)'))];
function play(){$('#screen').hidden=true;if(online&&mode!=='local'){store.del('sala');awake(true)}setMap(state.map);$('#side').hidden=false;turnKey='';clearShow();prev={turn:-1,phase:'',v:-1};if(state.v===0)startDeal();changed();fit();if(MAP.dense&&innerWidth<=innerHeight)focus(Math.max(0,T.findIndex(t=>t.n==='Colombia')),cam.z*1.35);if(!MAP.classic)focus(state.owner.indexOf(mode==='local'?Math.max(0,state.players.findIndex(p=>!p.bot)):me))}
// Instalación desde la web
let installEv=null;const isWeb=/^https?:$/.test(location.protocol),installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e});
const installBtn=()=>isWeb&&!installed()&&btn('Agregar a la pantalla de inicio',async()=>{
 if(installEv){const e=installEv;installEv=null;return e.prompt()}
 const ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 modal(h('h2',{},'Agregar a la pantalla de inicio'),h('ul',{},...(ios?['Abre esta página en Safari.','Toca el botón Compartir.','Elige «Agregar a inicio» y confirma.']:['Abre esta página en Chrome.','Toca el menú de tres puntos.','Elige «Agregar a pantalla principal» o «Instalar app».']).map(t=>h('li',{},t))),h('p',{},'Queda como una app, en pantalla completa. Para jugar con amigos necesitas Wi-Fi o datos; contra la máquina, no.'))});
// Si llega una versión nueva y no hay partida ni formulario abiertos, se recarga para usarla.
if(isWeb&&navigator.serviceWorker?.controller){let done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!done&&!mode&&!state&&!lobby&&!document.querySelector('#screen input')){done=true;location.reload()}})}
if(isWeb&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{if(installed()&&!store.get('offline')){store.set('offline',1);toast('Juego guardado en tu celular')}}).catch(e=>console.warn('sin modo offline',e));
function home(){const s=store.get(SAVE);if(online&&/^#partida/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);show(h('h1',{},'Dominio Mundial'),h('p',{},'Estrategia, tropas y dados: conquista el mundo.'),
 s&&btn(s.mode==='host'?online?'Continuar partida con amigos':'Continuar partida Bluetooth':'Continuar partida',()=>{mode=s.mode;state=s.state;me=0;if(mode==='host'){lobby={seats:s.seats||[],started:true};if(online)lobby.code=s.code||newCode();Net.post({cmd:'host',name:clean(state.players[0].name),code:lobby.code})}play()},'main'),online&&backRoom(),
 online&&btn('Crear partida con amigos',hostSetup,s?'':'main'),online&&btn('Entrar con código',()=>joinOnline()),!online&&Net.kind!=='none'&&btn('Crear partida por Bluetooth',hostSetup,s?'':'main'),!online&&Net.kind!=='none'&&btn('Unirme por Bluetooth',()=>joinSetup()),btn('Jugar en este celular',localSetup,Net.kind==='none'&&!s?'main':''),installBtn(),btn('¿Cómo jugar?',rules,'plain'),isWeb&&/Android/.test(navigator.userAgent)&&btn('Sin internet: app con Bluetooth',()=>{location.href=APK},'plain'))}
function localSetup(){let ps=[{name:store.get('name','Jugador 1'),bot:false},{name:'Máquina 1',bot:true},{name:'Máquina 2',bot:true}];
 const paint=()=>{ps.length=Math.min(ps.length,maxP());show(h('h2',{},'Opciones de mesa'),...ps.map((p,i)=>h('div',{class:'p-row'},dot(i),h('input',{type:'text',value:p.name,maxLength:14,'aria-label':'Nombre',oninput:e=>p.name=e.target.value}),h('select',{'aria-label':'Tipo',onchange:e=>p.bot=e.target.value==='1'},h('option',{value:'0',selected:!p.bot},'Persona'),h('option',{value:'1',selected:p.bot},'Máquina')),btn('×',()=>{ps.splice(i,1);paint()},'plain',{disabled:ps.length<3,'aria-label':'Quitar jugador'}))),
  ps.length<maxP()&&btn('Agregar jugador',()=>{ps.push({name:'Jugador '+(ps.length+1),bot:false});paint()}),...table(ps.length,paint),btn('Empezar',()=>{mode='local';me=0;state=Engines[opts.map].create(ps.map((p,i)=>({name:clean(p.name,'Jugador '+(i+1)),bot:p.bot,color:i})),opts);play()},'main'),back())};paint()}
const nameField=()=>h('label',{},'Tu nombre',h('input',{id:'name',type:'text',maxLength:14,value:store.get('name','')}));
const takeName=()=>{const n=clean($('#name').value);store.set('name',n);return n};
const noBt=()=>Net.kind==='simulado'&&h('p',{class:'bad'},'Estás en el navegador: la conexión es simulada entre pestañas. El Bluetooth funciona en la app.');
function hostSetup(){show(h('h2',{},online?'Crear partida con amigos':'Crear partida por Bluetooth'),nameField(),noBt(),btn('Abrir partida',()=>{const n=takeName();mode='host';me=0;lobby={seats:[{id:myId,name:n}],bots:0,started:false,code:newCode()};Net.post({cmd:'host',name:n,code:lobby.code});drawLobby();if(online)inviteModal()},'main'),back())}
function drawLobby(){if(!lobby||lobby.started)return;const host=mode==='host';if(host&&online)store.set('sala',{host:true,lobby,t:Date.now()});if(host)lobby.bots=Math.max(0,Math.min(lobby.bots,maxP()-lobby.seats.length));const n=lobby.seats.length+lobby.bots;
 show(h('h2',{},host?'Esperando jugadores':'Estás en la partida'),h('p',{},host?online?`Muéstrales el código QR o envíales el enlace. Máximo ${maxP()} en este mapa.`:`Los demás abren la app y tocan «Unirme por Bluetooth». Máximo ${maxP()} en este mapa.`:'Empieza cuando quien la creó lo decida.'),host&&btn('Invitar jugadores',inviteModal,'green'),online&&h('p',{class:'code'},'Partida ',h('strong',{},host?lobby.code:room)),
 ...lobby.seats.map((s,i)=>h('div',{class:'row'},dot(i),s.name)),...Array.from({length:lobby.bots},(_,i)=>h('div',{class:'row'},dot(lobby.seats.length+i),`Máquina ${i+1}`)),
 host&&h('div',{class:'row'},btn('Agregar máquina',()=>{lobby.bots++;sendLobby()},'grow',{disabled:n>=maxP()}),btn('Quitar máquina',()=>{lobby.bots--;sendLobby()},'grow',{disabled:!lobby.bots})),
 ...(host?table(n,sendLobby):[]),host&&btn('Empezar',()=>{lobby.started=true;state=Engines[opts.map].create([...lobby.seats.map((s,i)=>({name:s.name,color:i})),...Array.from({length:lobby.bots},(_,i)=>({name:'Máquina '+(i+1),bot:true,color:lobby.seats.length+i}))],opts);play()},'main',{disabled:n<2||n>maxP()}),back())}

/* ---------- Invitaciones ---------- */
// Cada partida tiene su clave: el enlace y el QR llevan el nombre de quien la crea y esa clave.
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b%31]).join('');
const inviteURL=()=>`${WEB}#${online?'partida':'invita'}=${encodeURIComponent(lobby.seats[0].name)}.${lobby.code}`;
const parseInvite=t=>{const m=/^(.*?)(?:\.([A-Z2-9]{5}))?$/s.exec(t||'');return{de:m[1]?clean(m[1]):'',code:m[2]||''}};
function qrCode(){const q=QR(inviteURL()),n=q.length,c=h('canvas',{class:'qr',width:n+8,height:n+8,role:'img','aria-label':'Código QR de esta partida'}),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,n+8,n+8);x.fillStyle='#000';q.forEach((v,a)=>v.forEach((d,i)=>d&&x.fillRect(i+4,a+4,1,1)));return c}
async function invite(){const text=online?`Te invito a jugar Dominio Mundial conmigo. Abre este enlace y entras de una vez, sin instalar nada: ${inviteURL()}`:`Te invito a jugar Dominio Mundial conmigo. Abre este enlace en tu Android y acerca el celular: ${inviteURL()}`;
 if(Net.kind==='bluetooth')return Net.post({cmd:'invite',text});try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Invitación copiada')}}catch(e){if(e.name!=='AbortError')toast('No se pudo compartir')}}
function inviteModal(){if(online)return modal('invite',h('h2',{},'Invitar jugadores'),h('p',{},'Tu amigo lee este código con la cámara y entra a tu partida, sin instalar nada. Sirve en iPhone y Android.'),qrCode(),h('p',{class:'code'},'Partida ',h('strong',{},lobby.code)),btn('Enviar enlace',invite,'main'),h('p',{},'Cada uno usa su Wi-Fi o sus datos. Todos deben entrar antes de que toques «Empezar».'));modal('invite',h('h2',{},'Invitar jugadores'),h('p',{},'Este código es solo de esta partida. Tu amigo lo lee con la cámara, instala el juego si no lo tiene y entra.'),qrCode(),h('p',{class:'code'},'Partida ',h('strong',{},lobby.code)),btn('Enviar enlace',invite,'main'),
 window.AndroidBT&&btn('Pasar el juego sin internet',()=>Net.post({cmd:'app'})),window.AndroidBT&&h('p',{},'Para otro Android sin datos: elige Quick Share, acepta en el otro celular e instala.'),h('p',{},'Deben estar cerca y entrar antes de que toques «Empezar».'))}
// Página que ve el invitado al abrir el enlace en el navegador.
function invitePage(raw){const{de,code}=parseInvite(raw),ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),droid=/Android/.test(navigator.userAgent),out=()=>{history.replaceState(null,'',location.pathname);home()};
 show(h('h1',{},'Dominio Mundial'),h('h2',{},de?`${de} te invitó a jugar`:'Te invitaron a jugar'),...(droid?[h('p',{},'1. Descarga el juego, ábrelo y permite la instalación.'),btn('Descargar el juego',()=>{location.href=APK},'main'),h('p',{},'2. Cuando esté instalado, vuelve aquí y entra a la partida. Se juega por Bluetooth, así que acércate.'),
  btn('Ya lo tengo: entrar',()=>{location.href=`intent://unirme/${encodeURIComponent(de+(code?'.'+code:''))}#Intent;scheme=dominio;package=com.dominio.mundial;S.browser_fallback_url=${encodeURIComponent(APK)};end`},'green')]:
  [h('p',{},ios?'En iPhone todavía no se puede entrar por Bluetooth. Pueden jugar juntos en un solo celular, pasándolo por turnos.':'Abre este enlace en un celular Android para entrar a la partida.'),btn('Jugar en este celular',localSetup,'main')]),btn('Ir al inicio',out,'plain'))}
let invitedBy=null,inviteCode='',tried=new Set();
// El juego ya instalado se abrió desde una invitación.
window.invited=de=>{if(state||lobby)return toast('Sal de la partida actual para aceptar la invitación');if(mode)leave();closeModal();const v=parseInvite(de);joinSetup(v.de,v.code);if(store.get('name',''))search()};
function start(){let m=null;try{m=decodeURIComponent(location.hash).match(/^#(invita|unirme|partida)(?:=(.*))?$/)}catch{}if(!m)return home();if(m[1]==='unirme'&&!isWeb){history.replaceState(null,'',location.href.split('#')[0]);return invited(m[2]||'')}if(m[1]==='invita'&&isWeb)return invitePage(m[2]);if(m[1]==='partida'&&online)return joinOnline(m[2]||'');home()}
addEventListener('hashchange',()=>{if(isWeb&&!state&&!lobby&&!mode)start()});
const joinHost=(id,n,code='')=>{scanning=false;joinCode=code;trying=id;show(h('h2',{},'Conectando'),h('p',{},`Entrando a la partida de ${n}.`),back());Net.post({cmd:'connect',id})};
let joinCode='',trying=null;
const sameHost=n=>invitedBy&&n!=='alguien cerca'&&(n===invitedBy||n.length>3&&invitedBy.startsWith(n));

function joinSetup(de=null,code=''){invitedBy=de;inviteCode=code;tried.clear();show(h('h2',{},de?`${de} te invitó a jugar`:'Unirme por Bluetooth'),nameField(),noBt(),btn('Buscar partidas',()=>{takeName();search()},'main'),back())}
let scanning=false;
function search(){mode='client';scanning=true;found={};hostPeer=null;Net.post({cmd:'scan'});drawFound()}
function drawFound(){const inv=Object.entries(found).find(([id,n])=>sameHost(n)&&!tried.has(id));if(inv)return joinHost(...inv,inviteCode);const l=Object.entries(found);show(h('h2',{},'Partidas cercanas'),h('p',{},l.length?'Toca una para entrar.':'Buscando. Acerca los celulares y revisa que el Bluetooth esté encendido.'),...l.map(([id,n])=>btn(`Partida de ${n}`,()=>joinHost(id,n))),back())}

/* ---------- Partidas por internet ---------- */
// El anfitrión lleva la partida; el servidor solo reparte mensajes. Cada 3 s los invitados saludan y así se nota quién falta y se repone lo perdido.
let actN=0,pend=[],heard={},acks={},joinId=myId,joined=0,slow=false,room='',hostName='',lineOk=true;const away=new Set(),fresh12=t=>Date.now()-t<432e5;
const line=t=>{let e=$('#line');if(!e){e=h('div',{id:'line',role:'status'});document.body.append(e)}e.textContent=t||'';e.hidden=!t};
let lock=null;function awake(on){if(!on){lock?.release?.().catch(()=>{});lock=null}else if(navigator.wakeLock&&!document.hidden)navigator.wakeLock.request('screen').then(l=>{if(mode)lock=l;else l.release()}).catch(()=>{})}
function backRoom(){const s=store.get('sala');if(!s||!fresh12(s.t))return;if(s.host)return s.lobby&&btn('Volver a la sala de espera',()=>{mode='host';me=0;lobby={...s.lobby,started:false};Net.post({cmd:'host',code:lobby.code});drawLobby()},'green');return btn(`Volver a la partida${s.de?' de '+s.de:''}`,()=>enter(s.code,s.de),'green')}
function joinOnline(raw){const v=parseInvite(raw),known=store.get('sala');if(v.code&&!known?.host&&known?.code===v.code&&fresh12(known.t)&&store.get('name',''))return enter(v.code,v.de);
 const go=()=>{const c=v.code||$('#code').value.toUpperCase().replace(/[^A-Z2-9]/g,'');if(c.length!==5)return toast('El código tiene 5 letras o números');takeName();enter(c,v.de)};
 show(h('h1',{},'Dominio Mundial'),h('h2',{},v.de?`${v.de} te invitó a jugar`:'Entrar a una partida'),nameField(),!v.code&&h('label',{},'Código de la partida',h('input',{id:'code',type:'text',maxLength:7,autocomplete:'off',autocapitalize:'characters',spellcheck:false})),btn('Entrar a la partida',go,'main'),back())}
function enter(code,de=''){mode='client';room=code;hostName=de||'quien creó la partida';joinId=myId;hostPeer='host';pend=[];heard={};joined=Date.now();slow=false;lobby=null;store.set('sala',{code,de,t:joined});waiting();Net.post({cmd:'join',code})}
function waiting(late){show(h('h2',{},'Entrando a la partida'),h('p',{},late?`Todavía no responde ${hostName}. Revisa el código; quien creó la partida debe tener el juego abierto en la pantalla. Sigo intentando.`:`Conectando con ${hostName}.`),late&&h('p',{class:'code'},'Partida ',h('strong',{},room)),back())}
const askIn=()=>Net.send('host',{t:'join',id:joinId,name:store.get('name','Jugador'),code:room});
function beat(){if(!online||!mode||mode==='local')return;const now=Date.now();
 if(mode==='client'){if(!lobby&&!state){askIn();if(now-joined>8000&&!slow){slow=true;waiting(true)}return}Net.send('host',{t:'ping',v:state?state.v:-1});for(const a of pend)if(now-a.t>2500){a.t=now;Net.send('host',a.m)}
  line(!lineOk?'Sin conexión. Reconectando.':now-(heard.host||now)>10000?`Esperando a ${hostName}: debe tener el juego abierto`:'');return}
 line(lineOk?'':'Sin conexión. Reconectando.');if(!lineOk)return;
 for(const p in peers){const q=now-(heard[p]??=now);if(!lobby.started){if(q>45000)Net.on({ev:'disconnected',peer:p})}else if(q>14000&&!away.has(p)){away.add(p);const i=lobby.seats.findIndex(s=>s.id===peers[p]);if(i>0)toast(`${lobby.seats[i].name} se desconectó. Puede volver a entrar.`)}}}
setInterval(beat,3000);
document.addEventListener('visibilitychange',()=>{if(document.hidden||!online||!mode||mode==='local')return;Net.post({cmd:'wake',fresh:true});if(state)awake(true)});
// Devuelve true si el aviso era solo de la conexión por internet.
function netEvent(e){if(e.ev==='line'){lineOk=e.ok;if(e.ok&&mode==='host'&&state)broadcast();beat();return true}
 if(e.ev==='closed'){if(!mode)return true;const full=e.code===4002;leave();toast(full?'La partida está llena':'Esta partida se abrió en otra pestaña o celular');return true}
 if(e.ev!=='message')return;heard[e.peer]=Date.now();let m;try{m=JSON.parse(e.data)}catch{return true}if(!m||typeof m!=='object')return true;
 if(mode==='host'&&lobby){if(away.delete(e.peer)){const i=lobby.seats.findIndex(s=>s.id===peers[e.peer]);if(i>0)toast(`${lobby.seats[i].name} volvió`)}
  if(m.t==='join'&&m.id===lobby.seats[0].id)return Net.send(e.peer,{t:'mismo'}),true;
  if(m.t==='bye'){Net.on({ev:'disconnected',peer:e.peer});return true}
  if(m.t==='ping'){if(!peers[e.peer])Net.send(e.peer,{t:'quien'});else if(state){if(m.v!==state.v)sendState(e.peer);else Net.send(e.peer,{t:'pong'})}else Net.send(e.peer,lobbyMsg());return true}
  if(m.t==='act'&&peers[e.peer]){if(!(m.n>(acks[e.peer]||0))){if(state)sendState(e.peer);return true}acks[e.peer]=m.n}}
 if(mode==='client'&&e.peer==='host'){if(m.t==='mismo'){joinId=myId+'b';askIn();return true}if(m.t==='quien'){askIn();return true}if(m.t==='pong')return true;if(m.t==='doble'){Net.post({cmd:'stop'});hostPeer=null;leave();toast('Abriste esta partida en otra pestaña');return true}
  if(m.t==='lobby'&&lobby&&!state&&JSON.stringify([m.seats,m.bots])===JSON.stringify([lobby.seats,lobby.bots]))return true;
  if(m.t==='lobby'&&m.seats?.[0])hostName=clean(m.seats[0].name);if(m.k!=null){const n=pend.length;pend=pend.filter(a=>a.m.n>m.k);if(n&&!pend.length&&war)war.sent=false}
  if(m.t==='state'){if(state&&m.s?.v<state.v)return true;if(m.s?.players?.[0])hostName=clean(m.s.players[0].name)}}}

/* ---------- Mensajes entre celulares ---------- */
const lobbyMsg=()=>({t:'lobby',seats:lobby.seats.map(s=>({name:s.name})),bots:lobby.bots});
function sendLobby(){const m=lobbyMsg();Object.keys(peers).forEach(p=>Net.send(p,m));drawLobby()}
function sendState(p){const i=lobby.seats.findIndex(s=>s.id===peers[p]);if(i>0)Net.send(p,{t:'state',k:acks[p],me:i,left:Math.max(0,deadline-Date.now()),s:E.view(state,i)})}
function broadcast(){Object.keys(peers).forEach(sendState)}
Net.on=e=>{if(online&&netEvent(e))return;
 if(e.ev==='error')return toast(e.msg);
 if(e.ev==='found'&&mode==='client'&&scanning){found[e.id]=clean(e.name);if(!state)drawFound()}
 if(e.ev==='connected'&&mode==='client'){hostPeer=e.peer;Net.send(e.peer,{t:'join',id:myId,name:store.get('name','Jugador'),code:joinCode})}
 if(e.ev==='disconnected'){
  if(mode==='host'&&peers[e.peer]){const i=lobby.seats.findIndex(s=>s.id===peers[e.peer]);delete peers[e.peer];delete heard[e.peer];away.delete(e.peer);if(!lobby.started){if(i>0)lobby.seats.splice(i,1);sendLobby()}else if(i>0)toast(`${lobby.seats[i].name} se desconectó. Puede volver a entrar.`)}
  if(mode==='client'){hostPeer=null;state=null;lobby=null;$('#side').hidden=true;clearShow();closeModal();fit();show(h('h2',{},'Se perdió la conexión'),h('p',{},'La partida sigue guardada en el celular que la creó. Vuelve a entrar para continuar.'),online?btn('Volver a entrar',()=>enter(room,hostName),'main'):btn('Buscar de nuevo',search,'main'),back())}}
 if(e.ev!=='message')return;let m;try{m=JSON.parse(e.data)}catch{return}if(!m||typeof m!=='object')return;
 if(mode==='host'&&lobby){
  if(m.t==='join'&&typeof m.id==='string'&&m.id!==lobby.seats[0].id){if(m.code&&lobby.code&&m.code!==lobby.code)return Net.send(e.peer,{t:'otra'});let i=lobby.seats.findIndex(s=>s.id===m.id);
   if(i<0){if(lobby.started||lobby.seats.length+lobby.bots>=maxP())return Net.send(e.peer,{t:'full'});let n=clean(m.name);for(let k=2;lobby.seats.some(s=>s.name===n);k++)n=clean(m.name).slice(0,11)+' '+k;lobby.seats.push({id:m.id.slice(0,40),name:n});if(online){toast(`${n} entró a la partida`);Sound.play('cartas')}}
   for(const p in peers)if(peers[p]===m.id&&p!==e.peer){delete peers[p];delete heard[p];away.delete(p);if(online)Net.send(p,{t:'doble'})}peers[e.peer]=m.id;if(lobby.started)sendState(e.peer);else sendLobby()}
  if(m.t==='act'&&state&&peers[e.peer]){const i=lobby.seats.findIndex(s=>s.id===peers[e.peer]),err=state.players[i]?.bot?'La máquina está jugando por ti':E.apply(state,i,m.a);if(err)Net.send(e.peer,{t:'err',msg:err,k:m.n});else changed()}}
 if(mode==='client'&&e.peer===hostPeer){
  if(m.t==='lobby'){lobby={seats:m.seats,bots:m.bots,started:false};drawLobby()}
  if(m.t==='bye'){Net.post({cmd:'stop'});return Net.on({ev:'disconnected',peer:e.peer})}
  // Otra partida con el mismo nombre: se sigue buscando la de la invitación.
  if(m.t==='otra'){tried.add(trying);return search()}
  if(m.t==='full'){toast('La partida está llena o ya empezó');leave()}if(m.t==='err'){toast(m.msg);if(war)war.sent=false;if(state)refresh()}
  if(m.t==='state'){if(MAPS[m.s?.map]?.terr.length!==m.s?.owner?.length){leave();return toast('Los celulares tienen versiones distintas del juego. Instalen todos la más nueva.')}const first=!state;state=m.s;me=m.me;deadline=Date.now()+(+m.left||0);if(lobby)lobby.started=true;first?play():refresh()}}};
// Botón «atrás» de Android: true si la app ya lo atendió.
window.onBack=()=>{if(!$('#modal').hidden){if(!gate)closeModal();return true}if(state){$('#menuBtn').click();return true}if(mode||!$('#screen h1')){leave();return true}return false};
addEventListener('resize',()=>{resize();if(state)drawBattle()});document.documentElement.style.setProperty('--tex',`url(${Art.rough(256,[203,176,122],58,3).toDataURL()})`);setMap('paises');resize();start();render();
