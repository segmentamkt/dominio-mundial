// Quien entra con un código equivocado debe recibir un aviso en unos 8 a 12 segundos.
import {spawn} from 'node:child_process';import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';
const c=spawn(process.env.CHROME||'google-chrome',['--headless=new','--no-sandbox','--remote-debugging-port=9377','--user-data-dir='+mkdtempSync(tmpdir()+'/aviso-'),'--no-first-run','--window-size=390,844','https://dominio-mundial.vercel.app/#partida=Prueba.ZZZZ7'],{stdio:'ignore'});
const z=t=>new Promise(r=>setTimeout(r,t)),fin=(n,...m)=>{console.log(...m);c.kill();process.exit(n)};setTimeout(()=>fin(1,'tiempo agotado'),60000);
let t;while(!t){await z(500);try{t=(await(await fetch('http://127.0.0.1:9377/json')).json()).find(x=>x.type==='page'&&x.url.includes('dominio'))}catch{}}
const w=new WebSocket(t.webSocketDebuggerUrl),espera=new Map();let n=0;await new Promise(r=>w.onopen=r);
w.onmessage=m=>{const d=JSON.parse(m.data);espera.get(d.id)?.(d.result?.result?.value);espera.delete(d.id)};
const js=e=>new Promise(r=>{espera.set(++n,r);w.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression:e,returnByValue:true}}))});
while(!await js("(()=>{const q=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Entrar a la partida'));q?.click();return !!q})()"))await z(500);
const t0=Date.now();let x='';while(Date.now()-t0<20000){x=await js('document.body.innerText.slice(0,240)')||'';if(x.includes('no responde'))break;await z(200)}
const s=(Date.now()-t0)/1000;fin(x.includes('no responde')&&s<13?0:1,'aviso a los',s,'s:',JSON.stringify(x));
