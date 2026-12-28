// node tools/test-engine.cjs [mundial|clasico|paises]
require('../www/map-mundial.js');require('../www/map-clasico.js');require('../www/map-paises.js');require('../www/engine.js');const assert=require('assert');
const kind=process.argv[2]||'clasico',E=Engines[kind],M=MAPS[kind];let seed=7;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32};
M.terr.forEach((t,i)=>t.adj.forEach(j=>assert(i!==j&&M.terr[j].adj.includes(i))));{const q=[0],z=new Set(q);while(q.length)for(const j of M.terr[q.pop()].adj)if(!z.has(j)){z.add(j);q.push(j)}assert.equal(z.size,E.N)}
const P=n=>Array.from({length:n},(_,i)=>({name:'J'+i,bot:true}));
if(kind==='clasico'){assert.equal(E.N,42);assert.deepEqual(E.CONT.map(k=>[E.byCont[k].length,M.continents[k].bonus]),[[9,5],[4,2],[7,5],[6,3],[12,7],[4,2]]);assert.equal(M.terr.reduce((n,t)=>n+t.adj.length,0)/2,83);assert.deepEqual([2,3,4].map(E.armies),[40,35,30]);
 const s=E.create(P(2),{rng});for(const[n,v]of[[11,3],[12,4],[14,4],[15,5]]){s.owner.fill(1);let k=0;for(let i=0;k<n;i++){if(i%M.terr.length>=42)break;s.owner[i]=0;k++;if(E.CONT.some(c=>E.holds(s,0,c))){s.owner[i]=1;k--}}assert.equal(k,n);assert.equal(E.income(s,0),v,'ingreso '+n)}}
assert.deepEqual([0,1,2,3,4,5,8,13,14,40].map(E.setValue),[4,6,8,10,15,20,35,60,60,60]);
let s=E.create(P(2),{rng});const mine=s.owner.indexOf(0),other=s.owner.indexOf(1);
assert(E.apply(s,1,{type:'place',t:other,n:1}));for(const a of[null,{},{type:'place',t:other,n:1},{type:'roll'},{type:'attack',from:0,to:1,n:1},{type:'endTurn'},...[0,-5,1.5,1e9,'3',null].map(n=>({type:'place',t:mine,n}))])assert(E.apply(s,0,a));
assert(!JSON.stringify(E.view(s,0)).includes('"deck":['));
// Batalla: dados elegidos, bajas por comparación y traslado al conquistar.
{const f=M.terr.findIndex(t=>t.adj.length),t=M.terr[f].adj[0],mk=(a,d)=>{const s=E.create(P(2),{rng});s.phase='attack';s.turn=0;s.pool=0;s.owner[f]=0;s.owner[t]=1;s.troops[f]=a;s.troops[t]=d;assert.equal(E.apply(s,0,{type:'attack',from:f,to:t}),null);return s};
 for(let i=0;i<3000;i++){const a=2+i%9,d=1+i%4,k=1+i%3,s=mk(a,d),e=E.apply(s,0,{type:'roll',dice:k},rng);if(k>a-1){assert(e);continue}assert.equal(e,null);const l=s.last;assert.equal(l.A.length,k);assert.equal(l.D.length,Math.min(2,d));assert.equal(l.la+l.ld,Math.min(k,l.D.length));assert.equal(l.ld,l.D.filter((x,j)=>j<k&&l.A[j]>x).length);assert.equal(l.ta,a-l.la);assert.equal(l.td,d-l.ld)}
 const s=mk(7,1);const hi=()=>.99,seq=[.99,.99,.99,0];assert.equal(E.apply(s,0,{type:'roll'},()=>seq.shift()??hi()),null);assert.equal(s.phase,'occupy');assert.equal(s.occupy.max,6);for(const n of[0,7,1.5,null])assert(E.apply(s,0,{type:'occupy',n}));assert(E.apply(s,0,{type:'endAttack'}));assert.equal(E.apply(s,0,{type:'occupy',n:4}),null);assert.deepEqual([s.troops[f],s.troops[t],s.phase],[3,4,'attack']);for(const x of[0,4,'2'])assert(E.apply(mk(9,2),0,{type:'roll',dice:x}))}
let sum=0;const T0=Date.now();
for(const turns of[5,10,20,0])for(const[n,teams]of kind!=='clasico'?[[2],[4],[6]]:[[2],[3],[4],[4,true]]){const G=kind==='paises'?8:60,r=[];let stuck=0,tie=0;for(let g=0;g<G;g++){s=E.create(P(n),{turns,teams,rng});let k=0;
 while(s.phase!=='over'&&k++<60000){if(rng()<.003)E.timeout(s,rng);else{const e=E.apply(s,s.turn,E.bot(s),rng);assert.equal(e,null,e)}
  if(k%20===0){assert(s.troops.every(t=>int(t)&&t>=1));const c=[...s.deck,...s.discard,...s.players.flatMap(p=>p.cards)];assert.equal(new Set(c).size,E.N+4);assert.equal(c.length,E.N+4)}}
 if(s.phase==='over'){sum++;r.push(Math.min(s.round,turns||1e9));if(!s.winner.length)tie++}else stuck++}
 r.sort((a,b)=>a-b);console.log(`${turns||'global'} · ${n}${teams?' en parejas':''}: mediana ${r[r.length>>1]} rondas, empates ${tie}, sin terminar ${stuck}`)}
function int(x){return Number.isInteger(x)}console.log(sum,'partidas en',Date.now()-T0,'ms OK');
