// Voz propia del juego: une grabaciones cortas (voces.js) para decir cada anuncio. No usa la voz del celular ni internet.
const Voice=(()=>{
 const V=typeof VOCES==='undefined'?{}:VOCES,buf=new Map();let on=true,end=0,live=[],turn=0;try{on=localStorage.getItem('voces')!=='0'}catch{}
 function load(k){if(!buf.has(k)){const s=atob(V[k]),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);buf.set(k,new Promise((y,n)=>Sound.ctx.decodeAudioData(a.buffer,y,n)).catch(e=>{console.warn('voz',k,e);return null}))}return buf.get(k)}
 function stop(){turn++;end=0;for(const s of live)try{s.stop()}catch{}live=[]}
 // parts: trozos que se dicen seguidos. now: interrumpe lo que esté sonando.
 async function say(parts,now=false){parts=[parts].flat().map(String).filter(k=>V[k]);const c=Sound.ctx;if(!on||!parts.length||!c||document.hidden)return;if(now)stop();const id=turn,l=(await Promise.all(parts.map(load))).filter(Boolean);
  if(id!==turn||!on||c.state!=='running')return;let t=Math.max(c.currentTime+.03,end+.12);if(t-c.currentTime>4)return; // atrasado: mejor callar que hablar tarde
  for(const b of l){const s=c.createBufferSource(),g=c.createGain();g.gain.value=1.1;s.buffer=b;s.connect(g);g.connect(c.destination);s.start(t);live.push(s);s.onended=()=>live=live.filter(x=>x!==s);t+=b.duration+.03}end=t}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return{say,stop,has:k=>k in V,get on(){return on},toggle(){on=!on;try{localStorage.setItem('voces',on?'1':'0')}catch{}on?say('Voces activadas',true):stop();return on}}
})();
