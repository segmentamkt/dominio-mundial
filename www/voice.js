// Voz de los anuncios: usa la voz en español del propio celular. La app de Android la pide por AndroidVoz.
const Voice=(()=>{
 const droid=window.AndroidVoz,syn=window.speechSynthesis;let on=true,ready=false;try{on=localStorage.getItem('voces')!=='0'}catch{}
 const order=['es-co','es-mx','es-us','es-419','es-es'],code=v=>v.lang.toLowerCase().replace('_','-');
 function pick(){const l=syn.getVoices().filter(v=>code(v).startsWith('es')),k=v=>{const i=order.findIndex(x=>code(v).startsWith(x));return(i<0?9:i)+(v.localService?0:20)};return l.sort((a,b)=>k(a)-k(b))[0]}
 // iPhone solo deja hablar si la primera vez fue durante un toque.
 if(!droid&&syn){syn.getVoices();addEventListener('pointerup',()=>{if(!ready){ready=true;const u=new SpeechSynthesisUtterance(' ');u.volume=0;syn.speak(u)}},true)}
 function say(t,now=false){t=String(t).trim();if(!on||!t||document.hidden)return;
  if(droid)return droid.say(t,now);if(!syn)return;const v=pick();if(!v&&syn.getVoices().length)return;
  if(now||syn.pending)syn.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=v?v.lang:'es-MX';if(v)u.voice=v;u.rate=1.08;u.pitch=.9;syn.speak(u)}
 function stop(){droid?droid.stop():syn?.cancel()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return{say,stop,get on(){return on},toggle(){on=!on;try{localStorage.setItem('voces',on?'1':'0')}catch{}on?say('Voces activadas',true):stop();return on}}
})();
