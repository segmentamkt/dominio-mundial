// Dibujos propios: soldados, tablero de pergamino y campo de batalla. Todo se pinta con código, sin imágenes.
const Art=(()=>{
 const cache=new Map();
 function man(c,col,x,y,s,o={}){c.save();c.translate(x,y);c.scale(o.flip?-s:s,s);c.lineCap='round';c.lineJoin='round';
  const P=(f,...p)=>{c.fillStyle=f;c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill()};
  if(!o.rider){P('#f4efe2',[-.13,-.42],[.13,-.42],[.15,-.06],[.03,-.06],[0,-.3],[-.03,-.06],[-.15,-.06]);P('#1d1712',[-.17,-.13],[-.03,-.13],[-.02,0],[-.2,0]);P('#1d1712',[.03,-.13],[.17,-.13],[.21,0],[.03,0])}
  P(col,[-.15,-.7],[.15,-.7],[.17,-.36],[-.17,-.36]);c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.025;c.stroke();
  c.strokeStyle='#f7f1df';c.lineWidth=.045;c.beginPath();c.moveTo(-.12,-.69);c.lineTo(.12,-.4);c.moveTo(.12,-.69);c.lineTo(-.12,-.4);c.stroke();
  c.fillStyle='#e8b98c';c.beginPath();c.arc(0,-.77,.085,0,7);c.fill();P('#17130f',[-.1,-.8],[-.125,-1.03],[.125,-1.03],[.1,-.8]);c.fillStyle='#e3b53a';c.fillRect(-.035,-.94,.07,.07);
  c.strokeStyle=col;c.lineWidth=.085;c.beginPath();c.moveTo(.13,-.64);c.lineTo(.22,-.5);c.lineTo(.13,-.45);c.stroke();
  if(o.rider){c.strokeStyle='#dfe3e6';c.lineWidth=.035;c.beginPath();c.moveTo(.2,-.5);c.lineTo(.42,-.95);c.stroke()}
  else if(o.aim){c.strokeStyle='#5b3a1c';c.lineWidth=.05;c.beginPath();c.moveTo(.02,-.6);c.lineTo(.42,-.62);c.stroke();c.strokeStyle='#dfe3e6';c.lineWidth=.03;c.beginPath();c.moveTo(.42,-.62);c.lineTo(.6,-.63);c.stroke();if(o.fire){c.fillStyle='#ffd75a';c.beginPath();c.arc(.68,-.63,.09,0,7);c.fill();c.fillStyle='rgba(235,235,225,.75)';c.beginPath();c.arc(.8,-.68,.11,0,7);c.fill()}}
  else if(!o.bare){c.strokeStyle='#5b3a1c';c.lineWidth=.05;c.beginPath();c.moveTo(.1,-.4);c.lineTo(.25,-.98);c.stroke();c.strokeStyle='#dfe3e6';c.lineWidth=.025;c.beginPath();c.moveTo(.25,-.98);c.lineTo(.29,-1.14);c.stroke()}
  c.restore()}
 function horse(c,col,x,y,s,flip){c.save();c.translate(x,y);c.scale(flip?-s:s,s);c.lineCap='round';c.strokeStyle='#4e4a48';c.lineWidth=.07;
  c.beginPath();for(const[a,b,d]of[[-.27,-.4,-.34],[-.18,-.4,-.14],[.2,-.4,.17],[.28,-.4,.4]]){c.moveTo(a,b);c.lineTo((a+d)/2+.04,-.2);c.lineTo(d,0)}c.stroke();
  c.fillStyle='#6d6865';c.beginPath();c.ellipse(0,-.46,.36,.16,0,0,7);c.fill();c.beginPath();c.moveTo(.2,-.56);c.lineTo(.4,-.88);c.lineTo(.62,-.76);c.lineTo(.58,-.68);c.lineTo(.46,-.7);c.lineTo(.36,-.4);c.fill();
  c.strokeStyle='#35302e';c.lineWidth=.06;c.beginPath();c.moveTo(-.34,-.5);c.quadraticCurveTo(-.5,-.42,-.46,-.18);c.moveTo(.2,-.62);c.lineTo(.38,-.87);c.stroke();c.fillStyle=col;c.fillRect(-.15,-.62,.27,.13);c.restore();man(c,col,x+(flip?.02:-.02)*s,y-.27*s,s*.86,{rider:1,flip})}
 function cannon(c,col,x,y,s,flip){man(c,col,x+(flip?.42:-.42)*s,y,s*.86,{bare:1,flip});c.save();c.translate(x,y);c.scale(flip?-s:s,s);c.strokeStyle='#6b4423';c.lineWidth=.09;c.lineCap='round';c.beginPath();c.moveTo(-.34,-.05);c.lineTo(.12,-.3);c.stroke();
  c.save();c.translate(.1,-.36);c.rotate(-.24);c.fillStyle='#25282b';c.beginPath();c.moveTo(-.28,-.11);c.lineTo(.5,-.075);c.lineTo(.5,.075);c.lineTo(-.28,.11);c.fill();c.fillRect(.46,-.1,.07,.2);c.restore();
  c.strokeStyle='#8a5a2c';c.lineWidth=.06;c.beginPath();c.arc(.1,-.21,.18,0,7);c.stroke();c.lineWidth=.03;c.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/4;c.moveTo(.1+Math.cos(a)*.17,-.21+Math.sin(a)*.17);c.lineTo(.1-Math.cos(a)*.17,-.21-Math.sin(a)*.17)}c.stroke();c.restore()}
 const draw=[man,horse,cannon];
 const kind=n=>n<5?0:n<10?1:2;
 // Sprite con pies en el centro inferior; lado = 2 × altura.
 function sprite(k,col,px){const key=k+col+px;let v=cache.get(key);if(!v){v=document.createElement('canvas');v.width=v.height=Math.ceil(px*2);const c=v.getContext('2d');k===0?man(c,col,px,px*1.85,px*1.05):draw[k](c,col,px,px*1.85,px*1.05);if(cache.size>200)cache.clear();cache.set(key,v)}return v}
 let paper=null;function parchment(){if(paper)return paper;const v=document.createElement('canvas');v.width=v.height=256;const c=v.getContext('2d'),d=c.createImageData(256,256);let s=9;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<d.data.length;i+=4){const n=(r()-.5)*26;d.data[i]=n>0?255:40;d.data[i+1]=n>0?235:28;d.data[i+2]=n>0?190:10;d.data[i+3]=Math.abs(n)*2.1}c.putImageData(d,0,0);c.strokeStyle='rgba(70,48,18,.10)';for(let i=0;i<70;i++){const x=r()*256,y=r()*256;c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*16-8,y+r()*7-3);c.stroke()}return paper=v}
 let hat=null;function hatch(){if(hat)return hat;const v=document.createElement('canvas');v.width=v.height=12;const c=v.getContext('2d');c.lineWidth=2.6;c.strokeStyle='rgba(60,45,25,.17)';for(const o of[-12,0,12]){c.beginPath();c.moveTo(o-2,14);c.lineTo(o+14,-2);c.stroke()}return hat=v}
 // Campo de batalla: tropas de cada lado sobre suelo de su color.
 function field(cv,col,ground,n,flip,fire,lost=0){const r=Math.min(devicePixelRatio||1,3),w=cv.clientWidth||200,h=cv.clientHeight||110;cv.width=w*r;cv.height=h*r;const c=cv.getContext('2d');c.scale(r,r);
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#cfd5c4');g.addColorStop(.3,'#a9ab8b');g.addColorStop(.32,ground);g.addColorStop(1,'#77684a');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(70,80,55,.55)';for(let i=0;i<14;i++)c.fillRect(i*w/13-3,h*.3-(i*7%5)-2,2+(i%3)*3,6);
  const split=m=>{const l=[];while(m>=10&&l.length<3){l.push(2);m-=10}while(m>=5&&l.length<5){l.push(1);m-=5}while(m-->0&&l.length<9)l.push(0);return l},list=split(n);
  const s=Math.min(h*.36,46);list.map((k,i)=>({k,x:w*(.17+.66*((i*.37+.12)%1)),y:h*(.56+.4*((i*.618+.2)%1))})).sort((a,b)=>a.y-b.y).forEach(({k,x,y})=>{c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(x,y,s*.3,s*.08,0,0,7);c.fill();k===0?man(c,col,x,y,s,{flip,aim:1,fire}):draw[k](c,col,x,y,s,flip);if(fire&&k===2){c.fillStyle='#ffd75a';c.beginPath();c.arc(x+(flip?-.72:.72)*s,y-.5*s,s*.14,0,7);c.fill()}});
  c.globalAlpha=.6;for(let i=0;i<Math.min(lost,2);i++){c.save();c.translate(w*(flip?.3+i*.3:.62-i*.3),h*(.74+i*.18));c.rotate(flip?1.45:-1.45);man(c,col,0,s*.4,s,{flip,bare:1});c.restore()}c.globalAlpha=1}
 return{sprite,kind,parchment,hatch,field}
})();
