// Sonidos propios, fabricados con código: no hay archivos de audio y funcionan sin internet.
const Sound=(()=>{
 let ctx=null,out=null,on=true;const last={};try{on=localStorage.getItem('sonido')!=='0'}catch{}
 const noises=new WeakMap();
 function noise(c){let b=noises.get(c);if(!b){b=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noises.set(c,b)}return b}
 const env=(c,o,t,v,a,d)=>{const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(o);return g};
 function hiss(c,o,t,v,d,type,f,q=.8,f2=f){const s=c.createBufferSource(),k=c.createBiquadFilter();s.buffer=noise(c);k.type=type;k.Q.value=q;k.frequency.setValueAtTime(f,t);k.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(k);k.connect(env(c,o,t,v,.002,d));s.start(t,Math.random()*.4);s.stop(t+d+.05)}
 function tone(c,o,t,v,d,f,f2=f,type='sine',a=.004){const s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(env(c,o,t,v,a,d));s.start(t);s.stop(t+a+d+.05)}
 // Corneta: diente de sierra con filtro que se abre, como un metal.
 function horn(c,o,t,f,d,v=.16){const k=c.createBiquadFilter();k.type='lowpass';k.Q.value=1.5;k.frequency.setValueAtTime(f*1.5,t);k.frequency.linearRampToValueAtTime(f*5,t+.05);k.frequency.linearRampToValueAtTime(f*2.5,t+d);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.025);g.gain.setValueAtTime(v*.85,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d);k.connect(g);g.connect(o);for(const x of[1,1.004]){const s=c.createOscillator();s.type='sawtooth';s.frequency.value=f*x;s.connect(k);s.start(t);s.stop(t+d+.02)}}
 const snare=(c,o,t,v)=>{hiss(c,o,t,v,.09,'highpass',1800);tone(c,o,t,v*.7,.07,210,150)};
 const tune=(c,o,t,l,v)=>l.reduce((x,[f,d])=>{horn(c,o,x,f,d,v);return x+d},t);
 const G=392,C=523.25,E=659.25,g=783.99;
 const S={
  dados(c,o,t){for(let i=0,x=0;x<.5;i++){hiss(c,o,t+x,.95+Math.random()*.6,.034,'bandpass',1700+Math.random()*2300,3);tone(c,o,t+x,.26,.03,500+Math.random()*500);x+=.03+Math.random()*.035+x*.05}},
  golpe(c,o,t){tone(c,o,t,.35,.07,620,240);hiss(c,o,t,.3,.04,'bandpass',2400,3)},
  disparo(c,o,t){for(const x of[0,.07,.13,.21]){hiss(c,o,t+x,.38,.16,'lowpass',5200,.7,500);tone(c,o,t+x,.25,.08,190,60)}},
  canon(c,o,t){tone(c,o,t,.68,.5,120,32);hiss(c,o,t,.55,.5,'lowpass',2600,.7,120);hiss(c,o,t+.08,.2,.16,'lowpass',4800,.7,500)},
  caida(c,o,t){tone(c,o,t,.4,.14,120,48);hiss(c,o,t,.22,.12,'lowpass',900)},
  colocar(c,o,t){tone(c,o,t,.4,.07,260,110);hiss(c,o,t,.16,.045,'lowpass',2200)},
  reparto(c,o,t){for(let i=0;i<26;i++){const x=t+i*.13;tone(c,o,x,.27,.04,330+(i%3)*50,170);hiss(c,o,x,.09,.03,'bandpass',2600,2)}},
  marcha(c,o,t){for(const x of[0,.12,.24,.36,.42,.48,.6])snare(c,o,t+x,.17)},
  turno(c,o,t){S.marcha(c,o,t);tune(c,o,t+.1,[[G,.13],[C,.13],[E,.36]],.15)},
  ataque(c,o,t){tune(c,o,t,[[G,.1],[C,.1],[E,.1],[g,.2],[E,.1],[g,.42]],.16)},
  conquista(c,o,t){S.marcha(c,o,t);tune(c,o,t,[[C,.14],[C,.14],[C,.14],[g,.55]],.15);horn(c,o,t+.42,E,.55,.09)},
  perdida(c,o,t){tune(c,o,t,[[C,.24],[466.16,.24],[415.3,.24],[349.23,.6]],.14)},
  retirada(c,o,t){tune(c,o,t,[[E,.13],[C,.13],[G,.34]],.13)},
  cartas(c,o,t){for(let i=0;i<7;i++)hiss(c,o,t+i*.045,.24,.035,'bandpass',3600,1.2);tone(c,o,t+.36,.2,.25,1046);tone(c,o,t+.44,.2,.3,1568)},
  mover(c,o,t){for(let i=0;i<6;i++){tone(c,o,t+i*.12,.28,.06,130,70);hiss(c,o,t+i*.12,.13,.05,'lowpass',1300)}},
  reloj(c,o,t){tone(c,o,t,.22,.045,1250,900,'triangle')},
  boton(c,o,t){tone(c,o,t,.13,.03,720,420,'triangle')},
  victoria(c,o,t){S.marcha(c,o,t);S.marcha(c,o,t+.72);tune(c,o,t,[[G,.18],[C,.18],[E,.18],[g,.36],[E,.18],[g,.8]],.16);tune(c,o,t+.54,[[E,.36],[C,.18],[E,.8]],.09)}};
 function wake(){try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();const k=ctx.createDynamicsCompressor();out=ctx.createGain();out.gain.value=.75;out.connect(k);k.connect(ctx.destination)}if(on&&!document.hidden&&ctx.state!=='running')ctx.resume()}catch{ctx=null}}
 // El celular solo permite sonido después del primer toque.
 for(const e of['pointerdown','pointerup','keydown'])addEventListener(e,wake,true);
 document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():wake()});
 function play(n,gap=60){if(!on||!ctx||ctx.state!=='running'||document.hidden)return;const now=ctx.currentTime;if(now-(last[n]??-9)<gap/1000)return;last[n]=now;try{S[n](ctx,out,now+.01)}catch(e){console.warn('sonido',e)}}
 return{play,S,get on(){return on},toggle(){on=!on;try{localStorage.setItem('sonido',on?'1':'0')}catch{}if(ctx)on?ctx.resume():ctx.suspend();return on}}
})();
