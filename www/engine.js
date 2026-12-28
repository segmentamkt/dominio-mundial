// Reglas de la partida. Sin interfaz ni red: el celular anfitrión es el único que las ejecuta.
(function(root){
const WILD=4,int=Number.isInteger;
const setValue=n=>n<4?4+2*n:Math.min(60,15+5*(n-4)); // 4 6 8 10 15 20 25 … 60
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function make(MAP){
const N=MAP.terr.length,CONT=Object.keys(MAP.continents);
const byCont=Object.fromEntries(CONT.map(k=>[k,MAP.terr.flatMap((t,i)=>t.k===k?[i]:[])]));
const adj=MAP.terr.map(t=>new Set(t.adj));
const cardType=c=>c>=N?3:c%3; // 0 infantería, 1 caballería, 2 artillería, 3 comodín
const team=(s,p)=>s.teams?p%2:p,ally=(s,a,b)=>team(s,a)===team(s,b);
const count=(s,p)=>s.owner.reduce((n,o)=>n+(o===p),0);
const troopsOf=(s,p)=>s.owner.reduce((n,o,i)=>n+(o===p?s.troops[i]:0),0);
const holds=(s,p,k)=>byCont[k].every(i=>s.owner[i]===p);
function income(s,p){return Math.max(3,Math.floor(count(s,p)/3))+CONT.reduce((b,k)=>b+(holds(s,p,k)?MAP.continents[k].bonus:0),0)}
const validSet=c=>{if(c.length!==3||new Set(c).size!==3)return false;const t=c.map(cardType).filter(x=>x<3),u=new Set(t).size;return t.length<3||u===1||u===3};
function findSet(c){for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++)for(let k=j+1;k<c.length;k++){const x=[c[i],c[j],c[k]];if(validSet(x))return x}return null}
// Ejércitos iniciales del original: 40, 35 y 30 con 2, 3 y 4 jugadores. En mapas grandes, el doble de territorios.
const armies=n=>N>60?Math.ceil(N/n)*2:({2:40,3:35,4:30,5:25,6:20})[n];
function create(players,{map='mundial',turns=10,clock=60,teams=false,rng=Math.random}={}){
 const n=players.length,s={v:0,map,turns,clock,teams:teams&&n===4,players:players.map((p,i)=>({name:p.name,bot:!!p.bot,color:p.color??i,alive:true,cards:[]})),owner:Array(N),troops:Array(N).fill(1),turn:0,round:1,phase:'setup',pool:0,conquered:false,sets:0,deck:shuffle([...Array(N+WILD).keys()],rng),discard:[],battle:null,occupy:null,last:null,winner:null};
 shuffle([...Array(N).keys()],rng).forEach((t,i)=>s.owner[t]=i%n);s.pool=armies(n)-count(s,0);return s}
function reach(s,from){const p=s.owner[from],seen=new Set([from]),q=[from];while(q.length)for(const n of adj[q.pop()])if(s.owner[n]===p&&!seen.has(n)){seen.add(n);q.push(n)}seen.delete(from);return seen}
function draw(s,rng){if(!s.deck.length){s.deck=shuffle(s.discard,rng);s.discard=[]}return s.deck.pop()}
// Orden final: el bando con más territorios, y si empatan, con más tropas.
function ranking(s){const g={};s.players.forEach((_,p)=>{const t=team(s,p);(g[t]??={ps:[],n:0,a:0}).ps.push(p);g[t].n+=count(s,p);g[t].a+=troopsOf(s,p)});return Object.values(g).sort((x,y)=>y.n-x.n||y.a-x.a)}
function finish(s){s.phase='over';s.battle=s.occupy=null;s.pool=0;const r=ranking(s);s.winner=r[1]&&r[1].n===r[0].n&&r[1].a===r[0].a?[]:r[0].ps}
function begin(s){s.phase='reinforce';s.pool=income(s,s.turn)}
function endTurn(s,rng){if(s.conquered){const c=draw(s,rng);if(c!==undefined)s.players[s.turn].cards.push(c)}
 s.conquered=false;do{s.turn++;if(s.turn>=s.players.length){s.turn=0;s.round++;if(s.turns&&s.round>s.turns)return finish(s)}}while(!s.players[s.turn].alive);begin(s)}
function placed(s){if(s.pool)return;if(s.phase==='reinforce'){s.phase='attack';return}
 if(s.turn+1<s.players.length){s.turn++;s.pool=armies(s.players.length)-count(s,s.turn)}else{s.turn=0;begin(s)}}
function occupy(s,n){const o=s.occupy;s.troops[o.to]+=n-1;s.troops[o.from]-=n-1;s.occupy=null;s.phase='attack'}
function toFortify(s,rng){s.battle=null;s.last=null;if(s.owner.some((o,i)=>o===s.turn&&s.troops[i]>1))s.phase='fortify';else endTurn(s,rng)}
// Devuelve null si la jugada vale o un texto de error. Modifica s.
function apply(s,p,a,rng=Math.random){const e=act(s,p,a,rng);if(!e)s.v++;return e}
function act(s,p,a,rng){
 if(!a||typeof a!=='object')return'Jugada inválida';
 if(s.phase==='over')return'La partida terminó';if(p!==s.turn)return'No es tu turno';
 const me=s.players[p],T=x=>int(x)&&x>=0&&x<N;
 if(a.type==='trade'){if(s.phase!=='reinforce')return'Las cartas se cambian al colocar tropas';
  if(!Array.isArray(a.cards)||!validSet(a.cards)||!a.cards.every(c=>me.cards.includes(c)))return'Esas cartas no se pueden cambiar';
  const n=setValue(s.sets++);s.pool+=n;me.cards=me.cards.filter(c=>!a.cards.includes(c));s.discard.push(...a.cards);s.last={type:'trade',p,n};return null}
 if(a.type==='place'){if(s.phase!=='reinforce'&&s.phase!=='setup')return'No es momento de colocar tropas';if(me.cards.length>=5)return'Tienes 5 cartas: primero debes cambiar tres';
  if(!T(a.t)||s.owner[a.t]!==p)return'Ese territorio no es tuyo';if(!int(a.n)||a.n<1||a.n>s.pool)return'Cantidad inválida';
  s.troops[a.t]+=a.n;s.pool-=a.n;s.last={type:'place',p,t:a.t,n:a.n};placed(s);return null}
 if(a.type==='attack'){if(s.phase!=='attack')return'No es la etapa de ataque';const{from:f,to:t}=a;
  if(!T(f)||!T(t)||s.owner[f]!==p||!adj[f].has(t))return'Solo puedes atacar territorios vecinos';if(ally(s,s.owner[t],p))return'No puedes atacar a tu propio bando';
  if(s.troops[f]<2)return'Necesitas al menos dos tropas';
  s.battle={from:f,to:t,q:s.owner[t],A:[],D:[]};s.phase='battle';s.last={type:'attack',p,from:f,to:t};return null}
 if(a.type==='roll'){if(s.phase!=='battle')return'No hay batalla';const b=s.battle,free=s.troops[b.from]-1,k=a.dice??Math.min(3,free);if(!int(k)||k<1||k>3||k>free)return'No tienes tropas para tantos dados';
  let la=0,ld=0;const d=n=>Array.from({length:n},()=>1+Math.floor(rng()*6)).sort((x,y)=>y-x);
  b.A=d(k);b.D=d(Math.min(2,s.troops[b.to]));
  for(let i=0;i<Math.min(b.A.length,b.D.length);i++)if(b.A[i]>b.D[i]){s.troops[b.to]--;ld++}else{s.troops[b.from]--;la++}
  const res={type:'battle',p,q:b.q,from:b.from,to:b.to,A:b.A,D:b.D,la,ld,ta:s.troops[b.from],td:s.troops[b.to],won:false,out:false,end:false};s.last=res;
  if(s.troops[b.to]===0){res.won=res.end=true;const max=s.troops[b.from]-1;s.owner[b.to]=p;s.troops[b.to]=1;s.troops[b.from]--;s.conquered=true;s.battle=null;s.phase='attack';
   if(max>1){s.phase='occupy';s.occupy={from:b.from,to:b.to,max}} // una tropa ya pasó; el jugador decide cuántas en total
   if(!count(s,b.q)){const v=s.players[b.q];v.alive=false;me.cards.push(...v.cards);v.cards=[];res.out=true}
   if(new Set(s.owner.map(o=>team(s,o))).size===1)finish(s)}
  else if(s.troops[b.from]<2){res.end=true;s.battle=null;s.phase='attack'}
  return null}
 if(a.type==='occupy'){if(s.phase!=='occupy')return'No hay territorio por ocupar';const o=s.occupy;if(!int(a.n)||a.n<1||a.n>o.max)return'Cantidad inválida';occupy(s,a.n);s.last={type:'occupy',p,from:o.from,to:o.to,n:a.n};return null}
 if(a.type==='retreat'){if(s.phase!=='battle')return'No hay batalla';s.last={type:'retreat',p,from:s.battle.from,to:s.battle.to};s.battle=null;s.phase='attack';return null}
 if(a.type==='endAttack'){if(s.phase!=='attack')return'No es la etapa de ataque';toFortify(s,rng);return null}
 if(a.type==='fortify'){if(s.phase!=='fortify')return'No es la etapa de fortificación';const{from:f,to:t,n}=a;
  if(!T(f)||!T(t)||s.owner[f]!==p||!reach(s,f).has(t))return'No hay camino por territorios tuyos';if(!int(n)||n<1||n>=s.troops[f])return'Cantidad inválida';
  s.troops[f]-=n;s.troops[t]+=n;s.last={type:'fortify',p,from:f,to:t,n};endTurn(s,rng);return null}
 if(a.type==='endTurn'){if(s.phase!=='fortify')return'Aún no puedes pasar';endTurn(s,rng);return null}
 return'Jugada desconocida'}
// Se acabó el tiempo: coloca lo pendiente al azar y pasa el turno. En la colocación inicial solo coloca.
function timeout(s,rng=Math.random){const p=s.turn;if(s.phase==='over')return;s.v++;
 if(s.phase==='setup'||s.phase==='reinforce'){const set=s.phase==='reinforce'&&s.players[p].cards.length>=5?findSet(s.players[p].cards):null;if(set)act(s,p,{type:'trade',cards:set},rng);
  const mine=s.owner.flatMap((o,i)=>o===p?[i]:[]);while(s.pool){s.troops[mine[Math.floor(rng()*mine.length)]]++;s.pool--}const setup=s.phase==='setup';s.last={type:'timeout',p};placed(s);if(setup)return}
 if(s.phase==='occupy')occupy(s,s.occupy.max);s.battle=null;s.last={type:'timeout',p};endTurn(s,rng)}
// Lo que ve un jugador: sus cartas, y solo la cantidad de las demás.
function view(s,p){return{...s,deck:s.deck.length,discard:s.discard.length,players:s.players.map((x,i)=>({...x,cards:i===p?x.cards:x.cards.length}))}}
function bot(s){
 const p=s.turn,foe=j=>!ally(s,s.owner[j],p),foes=i=>MAP.terr[i].adj.filter(foe),all=s.owner.flatMap((o,i)=>o===p?[i]:[]);
 const share=Object.fromEntries(CONT.map(k=>[k,byCont[k].filter(i=>s.owner[i]===p).length/byCont[k].length]));
 const want=j=>share[MAP.terr[j].k]*10-s.troops[j]+(count(s,s.owner[j])<4?6:0);
 if(s.phase==='setup'||s.phase==='reinforce'){const set=s.phase==='reinforce'&&findSet(s.players[p].cards);if(set)return{type:'trade',cards:set};
  let b=null,bs=-1e9;for(const i of all)for(const j of foes(i)){const v=want(j)-(s.phase==='setup'?s.troops[i]*1.5:-Math.min(s.troops[i],20)*.3);if(v>bs){bs=v;b=i}}
  return{type:'place',t:b??all[0],n:Math.min(s.pool,s.phase==='setup'?2:Math.max(3,Math.ceil(s.pool/2)))}}
 if(s.phase==='battle'){const b=s.battle,n=s.troops[b.from]-1;return n<3&&s.troops[b.to]>n?{type:'retreat'}:{type:'roll'}}
 if(s.phase==='occupy')return{type:'occupy',n:foes(s.occupy.to).length?s.occupy.max:1};
 if(s.phase==='attack'){let b=null,bs=-1e9;for(const i of all)if(s.troops[i]>3)for(const j of foes(i))if(s.troops[i]>s.troops[j]+1){const v=want(j)+(s.troops[i]-s.troops[j])*.5;if(v>bs){bs=v;b={type:'attack',from:i,to:j}}}return b||{type:'endAttack'}}
 const i=all.filter(i=>s.troops[i]>1&&!foes(i).length).sort((a,b)=>s.troops[b]-s.troops[a])[0];
 if(i!==undefined){const t=[...reach(s,i)].filter(j=>foes(j).length).sort((a,b)=>s.troops[b]-s.troops[a])[0];if(t!==undefined)return{type:'fortify',from:i,to:t,n:s.troops[i]-1}}
 return{type:'endTurn'}}
return{MAP,N,CONT,byCont,adj,cardType,setValue,validSet,findSet,create,apply,timeout,view,bot,income,count,troopsOf,reach,ranking,team,ally,armies,holds}}
root.Engines=Object.fromEntries(Object.entries(root.MAPS).map(([k,m])=>[k,make(m)]));
})(typeof window!=='undefined'?window:globalThis);
