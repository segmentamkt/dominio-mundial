// Dibujos propios: soldados, tablero de pergamino y campo de batalla. Todo se pinta con código, sin imágenes.
const Art=(()=>{
 const cache=new Map(),TAU=Math.PI*2,INK='#17110b';
 const mix=(a,b,k)=>{const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=p(a),B=p(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join()+')'};
 const dark=(c,k)=>mix(c,'#1a0d05',k),light=(c,k)=>mix(c,'#ffffff',k);
 const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
 // Pinceles: figura con relleno y contorno, y trazo con contorno (para brazos y patas).
 const shp=(c,d,f,lw=1.5)=>{const p=new Path2D(d);c.fillStyle=f;c.fill(p);if(lw){c.strokeStyle=INK;c.lineWidth=lw;c.stroke(p)}};
 const limb=(c,d,f,w)=>{const p=new Path2D(d);c.strokeStyle=INK;c.lineWidth=w+2.6;c.stroke(p);c.strokeStyle=f;c.lineWidth=w;c.stroke(p)};
 const line=(c,d,f,w)=>{c.strokeStyle=f;c.lineWidth=w;c.stroke(new Path2D(d))};
 const lin=(c,x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
 // Figuras en unidades: 100 = estatura, pies en y=0, mirando a la derecha.
 function begin(c,x,y,s,flip){c.save();c.translate(x,y);c.scale((flip?-s:s)/104,s/104);c.lineCap='round';c.lineJoin='round'}
 function head(c,col){
  shp(c,'M-3 -80L-3 -71L5 -71L5 -80Z','#d99e70',1);
  shp(c,'M-6 -88C-7 -80 -4 -75 2 -75C7 -75 8.500 -78 8.500 -81L11 -82.500L8.500 -87L8 -91L-6 -91Z',lin(c,-6,-85,10,-80,'#d79a6c','#f6cfa4'),1.300);
  line(c,'M3.500 -79.500L8 -79','#5a3218',1.700);c.fillStyle=INK;c.beginPath();c.arc(5.600,-85,1,0,TAU);c.fill();
  shp(c,'M-7 -88C-8 -82 -6 -79 -3.500 -79L-2 -89Z','#4a2a14',.8);
  shp(c,'M-8.500 -89L-10 -109C-5 -113 7 -113 12 -109L10 -89C4 -87 -3 -87 -8.500 -89Z',lin(c,-10,0,12,0,'#0e0c0c','#4b4546','#171414'),1.300);
  shp(c,'M4 -90C9 -91 14 -89 15.500 -86C11 -87 7 -87 3 -87.500Z','#0c0a0a',.8);
  line(c,'M-9 -92.500C-3 -90.500 4 -90.500 10.300 -92.500','#d9ab3a',1.700);line(c,'M-9 -106C-2 -98 5 -98 11 -106','#f1e7cf',1.500);
  shp(c,'M2 -106L7.500 -106L8 -99L5 -96.500L2 -99Z',lin(c,2,-106,8,-97,'#ffe690','#c18a1c'),.8);
  shp(c,'M0 -111C-3 -119 -1 -125 3 -125C7 -124 6 -117 4 -111Z',lin(c,-2,0,6,0,light(col,.55),col),1)}
 function torso(c,col){
  shp(c,'M-11 -50L-17 -29L-9 -32L-2 -44Z',dark(col,.35),1.300);
  shp(c,'M-8 -73C-14 -66 -13 -54 -11 -42C-4 -39 6 -39 12 -42C13 -54 14 -65 8 -73C3 -76 -4 -76 -8 -73Z',lin(c,-13,0,14,0,dark(col,.38),col,light(col,.28)),1.500);
  line(c,'M-9 -70L10 -46','#f7f2e4',4);line(c,'M8 -71L-9 -47','#f7f2e4',4);shp(c,'M-1 -62L4 -62L4 -56L-1 -56Z','#e2b23c',.8);
  line(c,'M-11.300 -45C-4 -42.500 6 -42.500 12 -45','#f7f2e4',3);shp(c,'M-5 -76L7 -76L7.500 -71L-5.500 -71Z','#e8c25a',1)}
 function legs(c){const w=lin(c,-12,0,14,0,'#b9b3a4','#fffdf6');
  shp(c,'M-10 -43C-12 -32 -14 -24 -21 -13L-13 -8C-6 -17 -1 -28 2 -42Z','#bdb6a6',1.400);shp(c,'M-20 -20L-26 -7C-24 -3 -19 -1 -10 0L-9 -3L-14 -7L-11 -14Z','#1c1714',1.200);
  shp(c,'M-5 -43C-2 -32 4 -24 7 -12L16 -13C15 -24 13 -34 11 -43Z',w,1.400);shp(c,'M6 -19L8 -2L25 -1C25 -4 21 -6 17 -7L16 -20Z',lin(c,6,0,20,0,'#0f0c0a','#453a33'),1.200)}
 function musket(c,a,b,bay=true){c.save();c.translate(a[0],a[1]);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));shp(c,'M-14 2C-14 6 -10 7 -6 4L4 2L36 1.500L36 -1.500L0 -2.500C-6 -3 -12 -2 -14 2Z',lin(c,0,-3,0,5,'#a86c33','#5a3010'),1.200);line(c,'M8 -2L50 -1.500',INK,3.400);line(c,'M8 -2L50 -1.500','#b9c0c4',1.800);line(c,'M16 -3.500L16 2.500M30 -3.500L30 2','#d9ab3a',1.500);if(bay){line(c,'M51 -1.500L64 -2.500',INK,2.800);line(c,'M51 -1.500L64 -2.500','#f0f4f6',1.500)}c.restore()}
 function smoke(c,x,y,k){const g=c.createRadialGradient(x,y,0,x,y,11*k);g.addColorStop(0,'#fffbe0');g.addColorStop(.35,'#ffc93c');g.addColorStop(1,'rgba(255,110,10,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,11*k,0,TAU);c.fill();for(const[a,b,r]of[[10,-3,8],[18,-8,10],[27,-4,7],[17,3,6]]){c.fillStyle='rgba(238,236,228,.72)';c.beginPath();c.arc(x+a*k,y+b*k,r*k,0,TAU);c.fill()}}
 function man(c,col,x,y,s,o={}){begin(c,x,y,s,o.flip);legs(c);const sl=lin(c,0,-72,14,-50,light(col,.18),dark(col,.18));
  if(o.aim){torso(c,col);head(c,col);musket(c,[14,-72],[60,-73]);limb(c,'M-3 -68L10 -60L26 -69',dark(col,.2),7);limb(c,'M5 -68L14 -62L18 -69',sl,7);for(const[a,b]of[[27,-70],[18,-70]]){c.fillStyle='#f0c294';c.beginPath();c.arc(a,b,3.400,0,TAU);c.fill();c.strokeStyle=INK;c.lineWidth=1;c.stroke()}if(o.fire)smoke(c,82,-75,1)}
  else{if(!o.bare)musket(c,[9,-54],[-24,-104]);torso(c,col);head(c,col);limb(c,o.bare?'M3 -67L13 -56L26 -53':'M4 -67L13 -54L8 -48',sl,7.500);line(c,o.bare?'M20 -54L24 -53.500':'M11 -51L9 -49','#f7f2e4',6.500);c.fillStyle='#f0c294';c.beginPath();o.bare?c.arc(28,-53,3.600,0,TAU):c.arc(8,-49.500,3.800,0,TAU);c.fill();c.strokeStyle=INK;c.lineWidth=1;c.stroke()}
  c.restore()}
 function horse(c,col,x,y,s,flip,o={}){begin(c,x,y,s*.86,flip);const hide=lin(c,0,-84,0,-38,'#9a9292','#5b5556','#383436');
  c.save();c.rotate(-.13);c.translate(6,-2);
  shp(c,'M-41 -62C-58 -64 -62 -42 -57 -20C-52 -30 -50 -40 -38 -50Z','#24201f',1.300);
  limb(c,'M28 -50L46 -42L42 -25','#4a4546',7);limb(c,'M42 -27L40 -20','#1a1716',7);limb(c,'M-26 -46L-22 -26L-30 -6','#4a4546',8);limb(c,'M-30 -7L-28 -2','#1a1716',7);
  shp(c,'M-43 -58C-46 -76 -28 -81 -12 -74C2 -70 13 -73 21 -84C28 -95 34 -106 45 -110L46 -118L51 -110C59 -104 66 -92 69 -86C69 -79 62 -77 57 -81C52 -85 49 -86 47 -83C43 -74 42 -62 35 -53C28 -45 13 -42 0 -43C-12 -44 -20 -42 -27 -42C-37 -42 -42 -49 -43 -58Z',hide,1.700);
  limb(c,'M-34 -54L-40 -30L-33 -12','#6d6667',10);limb(c,'M-33 -13L-37 -2','#6d6667',6);limb(c,'M-38 -2L-35 0','#1a1716',7);limb(c,'M30 -52L52 -52L55 -34','#7a7373',8);limb(c,'M55 -35L53 -28','#1a1716',7);
  shp(c,'M46 -116C36 -112 24 -98 18 -80C26 -86 34 -96 42 -106Z','#24201f',1);c.fillStyle='#0c0a0a';c.beginPath();c.arc(54,-100,1.800,0,TAU);c.arc(65,-84,1.200,0,TAU);c.fill();
  line(c,'M46 -108L58 -88M58 -96L48 -92L20 -78','#7a4a1e',2);
  shp(c,'M-23 -76C-14 -72 -2 -71 9 -75L12 -54C1 -50 -14 -50 -25 -54Z',lin(c,0,-76,0,-50,light(col,.15),dark(col,.3)),1.400);line(c,'M-23 -57C-13 -53 0 -53 10 -57','#e8c25a',2.400);c.restore();
  c.translate(-7,-30);shp(c,'M-8 -45C-2 -38 8 -33 18 -31L15 -13L24 -8L24 -5L7 -6L8 -24C0 -27 -10 -34 -12 -42Z',lin(c,0,-45,0,-8,'#fffdf6','#d2ccbc'),1.400);shp(c,'M8 -26L7 -5L25 -5C25 -9 20 -10 17 -11L18 -26Z','#1c1714',1.200);
  torso(c,col);head(c,col);limb(c,'M4 -67L17 -62L24 -76',lin(c,4,-70,22,-60,light(col,.18),dark(col,.18)),7.500);shp(c,'M23 -80C29 -96 36 -108 48 -118C44 -104 36 -90 27 -78Z',lin(c,24,-80,46,-112,'#aab3b8','#ffffff'),1.200);line(c,'M19 -80L29 -76','#e2b23c',3.400);c.fillStyle='#f0c294';c.beginPath();c.arc(24,-77,3.500,0,TAU);c.fill();c.restore()}
 function cannon(c,col,x,y,s,flip,o={}){man(c,col,x+(flip?.46:-.46)*s,y,s*.9,{bare:1,flip});begin(c,x,y,s,flip);const wood=lin(c,0,-30,0,0,'#c8863e','#7a4416');
  shp(c,'M-44 -4L-40 -10L14 -38L20 -30L-34 0Z',wood,1.500);
  const wheel=(wx,k)=>{c.save();c.translate(wx,-19);c.strokeStyle=INK;c.lineWidth=8;c.beginPath();c.arc(0,0,16,0,TAU);c.stroke();c.strokeStyle=dark('#b5281c',k);c.lineWidth=5;c.beginPath();c.arc(0,0,16,0,TAU);c.stroke();c.lineWidth=3;c.beginPath();for(let i=0;i<5;i++){const a=i*Math.PI/5;c.moveTo(Math.cos(a)*15,Math.sin(a)*15);c.lineTo(-Math.cos(a)*15,-Math.sin(a)*15)}c.stroke();c.fillStyle='#d9ab3a';c.beginPath();c.arc(0,0,4,0,TAU);c.fill();c.strokeStyle=INK;c.lineWidth=1.200;c.stroke();c.restore()};
  wheel(20,.45);c.save();c.translate(8,-38);c.rotate(-.2);shp(c,'M-34 -9C-39 -9 -41 -5 -41 0C-41 5 -39 9 -34 9L20 7.500L52 6.500L52 9L58 9L58 -9L52 -9L52 -6.500L20 -7.500Z',lin(c,0,-9,0,9,'#5c6266','#a8b0b5','#2a2d30','#0f1011'),1.600);line(c,'M-24 -8.500L-24 8.500M2 -8L2 8M24 -7.500L24 7.500','#0c0d0e',2.200);shp(c,'M-41 -3C-49 -4 -49 4 -41 3Z','#2a2d30',1.200);c.restore();wheel(8,0);if(o.fire)smoke(c,72,-52,1.700);c.restore()}
 const draw=[man,horse,cannon],kind=n=>n<5?0:n<10?1:2;
 // Sprite con pies en el centro inferior; lado = 2 × altura.
 function sprite(k,col,px){const key=k+col+px;let v=cache.get(key);if(!v){v=document.createElement('canvas');v.width=v.height=Math.ceil(px*2);const c=v.getContext('2d');c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(px,px*1.85,px*(k?.5:.3),px*.075,0,0,TAU);c.fill();draw[k](c,col,px*(k===1?.96:1.03),px*1.85,px*(k?.98:1.02));if(cache.size>200)cache.clear();cache.set(key,v)}return v}
 // Pergamino rugoso con luz desde arriba a la izquierda, que se repite sin costuras.
 function rough(size,base,amp,seed=9){const v=document.createElement('canvas');v.width=v.height=size;const c=v.getContext('2d'),d=c.createImageData(size,size),r=rng(seed),N=size*size,H=new Float32Array(N);
  for(const[cell,k]of[[size/8,1],[size/16,.8],[size/32,.6],[size/64,.5]]){const n=Math.round(size/cell),g=Float32Array.from({length:n*n},r),s=t=>t*t*(3-2*t);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const a=x/cell,b=y/cell,i=a|0,j=b|0,u=s(a-i),w=s(b-j),q=(p,o)=>g[(o%n)*n+p%n];H[y*size+x]+=k*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w)}}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const p=y*size+x,e=(H[p]-H[((y+1)%size)*size+(x+1)%size])*amp+(H[p]-1.45)*amp*.28+(r()-.5)*amp*.1;for(let k=0;k<3;k++)d.data[p*4+k]=base[k]+e*[1,.92,.7][k];d.data[p*4+3]=255}c.putImageData(d,0,0);return v}
 let hat=null;function hatch(){if(hat)return hat;const v=document.createElement('canvas');v.width=v.height=16;const c=v.getContext('2d');c.lineWidth=3.200;c.strokeStyle='rgba(30,24,16,.17)';for(const o of[-16,0,16]){c.beginPath();c.moveTo(o-3,-3);c.lineTo(o+19,19);c.stroke()}return hat=v}
 // Fondo y relieve de un mapa: se pintan una vez y luego solo se copian.
 function board(M,G,contP,decor){const W=M.W,top=M.top,H=M.bot-top,k=Math.min((Math.min(innerWidth,innerHeight)<600?2048:2600)/W,1.2),mk=()=>{const v=document.createElement('canvas');v.width=Math.round(W*k);v.height=Math.round(H*k);const c=v.getContext('2d');c.scale(k,k);c.translate(0,-top);return[v,c]};
  const[bg,c]=mk(),pat=(base,amp,s,seed)=>{const p=c.createPattern(rough(256,base,amp,seed),'repeat');p.setTransform(new DOMMatrix().scale(s/k));return p},r=rng(77);
  c.fillStyle=pat([184,148,88],60,1.4,5);c.fillRect(0,top,W,H);let g=c.createLinearGradient(0,top,0,top+H);g.addColorStop(0,'rgba(120,72,10,.38)');g.addColorStop(.3,'rgba(150,100,30,.05)');g.addColorStop(.7,'rgba(150,100,30,.05)');g.addColorStop(1,'rgba(120,72,10,.38)');c.fillStyle=g;c.fillRect(0,top,W,H);
  const oval=new Path2D();oval.ellipse(W/2,top+H/2,W*.497,H*.485,0,0,TAU);c.save();c.shadowColor='rgba(40,20,0,.6)';c.shadowBlur=26*k;c.fillStyle='#8d7c5e';c.fill(oval);c.restore();
  c.save();c.clip(oval);c.fillStyle=pat([146,130,102],74,1.5,21);c.fillRect(0,top,W,H);
  for(let i=0;i<34;i++){const x=r()*W,y=top+r()*H,q=(.05+r()*.13)*W,a=i%2?'rgba(232,222,196,':'rgba(52,38,18,',b=c.createRadialGradient(x,y,0,x,y,q);b.addColorStop(0,a+(i%2?.2:.26)+')');b.addColorStop(1,a+'0)');c.fillStyle=b;c.fillRect(x-q,y-q,q*2,q*2)}
  c.strokeStyle='rgba(44,30,12,.3)';c.lineWidth=1.3/k;c.beginPath();for(let i=0;i<40;i++){const a=i*Math.PI/20;c.moveTo(W/2+Math.cos(a)*H*.1,top+H/2+Math.sin(a)*H*.1);c.lineTo(W/2+Math.cos(a)*W,top+H/2+Math.sin(a)*W)}for(const q of[.24,.48,.74])c.ellipse(W/2,top+H/2,W*.497*q,H*.485*q,0,0,TAU);c.stroke();
  g=c.createRadialGradient(W/2,top+H/2,H*.35,W/2,top+H/2,W*.52);g.addColorStop(0,'rgba(30,18,4,0)');g.addColorStop(1,'rgba(30,18,4,.42)');c.fillStyle=g;c.fillRect(0,top,W,H);
  // sombra de los continentes sobre el mar
  c.shadowColor='rgba(12,6,0,.85)';c.shadowBlur=13;c.shadowOffsetX=6;c.shadowOffsetY=8;c.fillStyle='#776';for(const q of contP)c.fill(q.p,'evenodd');c.restore();
  c.strokeStyle='#130d05';c.lineWidth=3.2/k;c.stroke(oval);
  // relieve: luz arriba a la izquierda y borde oscuro hacia adentro en cada territorio
  const[sh,e]=mk();e.lineJoin='round';for(const t of G){const[a,b,x,y]=t.b;e.save();e.clip(t.p,'evenodd');const q=e.createLinearGradient(a,b,a+(x-a)*.8,y);q.addColorStop(0,'rgba(255,255,255,.62)');q.addColorStop(.45,'rgba(255,255,255,.12)');q.addColorStop(.62,'rgba(0,0,0,.04)');q.addColorStop(1,'rgba(20,12,0,.36)');e.fillStyle=q;e.fillRect(a,b,x-a,y-b);
   const m=Math.min(x-a,y-b),z=Math.min(1,m/70);for(const[w,o]of[[16,.05],[10,.07],[5,.1]]){e.strokeStyle=`rgba(25,15,2,${o})`;e.lineWidth=w*z*2;e.stroke(t.p)}e.restore()}
  return{bg,sh}}
 // Campo de batalla: tropas de cada lado sobre un paisaje.
 const ground=new Map();
 function scene(w,h,r,flip){const key=[w,h,r,flip].join();let v=ground.get(key);if(v)return v;v=document.createElement('canvas');v.width=w*r;v.height=h*r;const c=v.getContext('2d'),q=rng(flip?41:17);c.scale(r,r);if(flip){c.translate(w,0);c.scale(-1,1)}
  c.fillStyle=lin(c,0,0,0,h*.42,'#7fa6c4','#dfe5d3');c.fillRect(0,0,w,h);for(let i=0;i<7;i++){const x=q()*w,y=q()*h*.2,s=8+q()*14;c.fillStyle='rgba(255,255,255,.5)';for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+k*s*.7,y+(k%2)*2,s*.8,s*.34,0,0,TAU);c.fill()}}
  const hill=(y,a,f,n)=>{c.fillStyle=f;c.beginPath();c.moveTo(0,h);c.lineTo(0,y);for(let x=0;x<=w;x+=4)c.lineTo(x,y+Math.sin(x/w*n+a)*h*.035+Math.sin(x/w*n*2.3+a*2)*h*.018);c.lineTo(w,h);c.fill()};
  hill(h*.31,1,'#8fa7a0',7);hill(h*.36,3,'#7b9470',6);
  for(let i=0;i<16;i++){const x=(i+q()*.8)*w/15,s=h*(.05+q()*.05),y=h*.4;c.fillStyle='#4a3520';c.fillRect(x-.8,y-s*.3,1.6,s*.6);c.fillStyle=lin(c,x-s,y-s*2,x+s,y,'#7c9850','#33502a');for(const[a,b,t]of[[-.5,-.6,.55],[.4,-.6,.55],[0,-1.1,.65]]){c.beginPath();c.arc(x+a*s,y+b*s,t*s,0,TAU);c.fill()}}
  hill(h*.42,5,lin(c,0,h*.4,0,h,'#a9ad62','#7d8a44','#5d6a30'),4);
  for(let i=0;i<90;i++){const y=h*(.46+.54*Math.sqrt(q())),x=q()*w,s=1+3*(y/h);c.strokeStyle=q()>.5?'rgba(50,64,18,.42)':'rgba(214,214,140,.4)';c.lineWidth=.9;c.beginPath();c.moveTo(x-s*.5,y-s);c.lineTo(x,y);c.lineTo(x+s*.5,y-s*1.1);c.stroke()}
  ground.size>8&&ground.clear();ground.set(key,v);return v}
 function field(cv,col,n,flip,fire,lost=0){const r=Math.min(devicePixelRatio||1,3),w=cv.clientWidth||200,h=cv.clientHeight||110;cv.width=w*r;cv.height=h*r;const c=cv.getContext('2d');c.drawImage(scene(w,h,r,flip),0,0);c.scale(r,r);
  const split=m=>{const l=[];while(m>=10&&l.length<3){l.push(2);m-=10}while(m>=5&&l.length<5){l.push(1);m-=5}while(m-->0&&l.length<9)l.push(0);return l},list=split(n),s=Math.min(h*.36,50),shadow=(x,y,k)=>{c.fillStyle='rgba(20,24,0,.32)';c.beginPath();c.ellipse(x,y,s*(k?.55:.3),s*.075,0,0,TAU);c.fill()};
  for(let i=0;i<Math.min(lost,2);i++){const x=w*(flip?.3+i*.3:.7-i*.3),y=h*(.8+i*.14);shadow(x,y,1);c.save();c.globalAlpha=.85;c.translate(x+(flip?-.45:.45)*s,y);c.rotate(flip?1.5:-1.5);man(c,col,0,s*.12,s,{flip,bare:1});c.restore()}
  list.map((k,i)=>({k,x:w*(.17+.66*((i*.37+.12)%1)),y:h*(.6+.37*((i*.618+.2)%1))})).sort((a,b)=>a.y-b.y).forEach(({k,x,y})=>{shadow(x,y,k);k===0?man(c,col,x,y,s,{flip,aim:1,fire}):draw[k](c,col,x,y,s,flip,{fire})})}
 return{sprite,kind,hatch,rough,board,field}
})();
