// Genera www/map.js a partir de Natural Earth (world-atlas). Uso: node tools/build-map.mjs
import fs from 'fs';import * as topo from 'topojson-client';import {geoNaturalEarth1,geoPath} from 'd3-geo';
const root=new URL('../',import.meta.url);
const world=JSON.parse(fs.readFileSync(new URL('node_modules/world-atlas/countries-50m.json',root)));
const C={
AF:['África',25,'DZ012 AO024 BJ204 BW072 BF854 BI108 CM120 CV132 CF140 TD148 KM174 CG178 CD180 CI384 DJ262 EG818 GQ226 ER232 SZ748 ET231 GA266 GM270 GH288 GN324 GW624 KE404 LS426 LR430 LY434 MG450 MW454 ML466 MR478 MU480 MA504 MZ508 NA516 NE562 NG566 RW646 ST678 SN686 SC690 SL694 SO706 ZA710 SS728 SD729 TZ834 TG768 TN788 UG800 ZM894 ZW716 EH732'],
AS:['Asia',24,'AF004 SA682 AM051 AZ031 BH048 BD050 BN096 BT064 KH116 CN156 KP408 KR410 AE784 PH608 GE268 IN356 ID360 IR364 IQ368 IL376 JP392 JO400 KZ398 KG417 KW414 LA418 LB422 MY458 MV462 MN496 MM104 NP524 OM512 PK586 PS275 QA634 SG702 SY760 LK144 TH764 TW158 TJ762 TL626 TM795 TR792 UZ860 VN704 YE887'],
EU:['Europa',24,'AL008 AD020 AT040 BY112 BE056 BA070 BG100 HR191 CY196 CZ203 DK208 EE233 FI246 FR250 DE276 GR300 VA336 HU348 IS352 IE372 IT380 XK LV428 LI438 LT440 LU442 MT470 MD498 MC492 ME499 NL528 MK807 NO578 PL616 PT620 RO642 RU643 SM674 RS688 SK703 SI705 ES724 SE752 CH756 UA804 GB826'],
NA:['Norteamérica',10,'AG028 BS044 BB052 BZ084 CA124 CR188 CU192 DM212 SV222 US840 GD308 GL304 GT320 HT332 HN340 JM388 MX484 NI558 PA591 DO214 KN659 VC670 LC662 TT780'],
SA:['Suramérica',6,'AR032 BO068 BR076 CL152 CO170 EC218 GY328 PY600 PE604 SR740 UY858 VE862'],
OC:['Oceanía',5,'AU036 FJ242 KI296 MH584 FM583 NR520 NZ554 PW585 PG598 WS882 SB090 TO776 TV798 VU548']};
const SEA=`US-RU US-CU US-BS BS-CU CU-HT CU-JM CU-MX JM-HT DO-KN KN-AG AG-DM DM-LC LC-VC LC-BB VC-BB VC-GD GD-TT TT-VE GL-CA GL-IS
IS-GB IS-NO GB-FR GB-NL DK-SE DK-NO FI-EE MT-IT MT-TN MT-LY IT-AL IT-GR CY-TR CY-LB CY-GR ES-MA
CV-SN CV-MR CV-BR ST-GQ ST-GA MG-MZ KM-MZ KM-MG SC-MG SC-KE MU-MG MU-SC SC-MV YE-DJ YE-ER
BH-SA BH-QA LK-IN MV-IN MV-LK IR-AE SG-MY SG-ID MY-PH PH-TW PH-ID PH-PW TW-CN TW-JP JP-KR JP-RU ID-AU TL-AU
AU-PG AU-NZ PG-SB SB-VU SB-NR VU-FJ FJ-TO FJ-TV FJ-WS TO-WS TO-NZ NR-KI KI-MH KI-TV MH-FM FM-PW FM-PG KI-US`.split(/\s+/);
const NAMES={CI:'Costa de Marfil',CZ:'República Checa',XK:'Kosovo',PS:'Palestina',MM:'Myanmar',CD:'R. D. del Congo',CG:'Congo',CF:'Rep. Centroafricana',VA:'Vaticano',HK:'Hong Kong',BA:'Bosnia y Herzegovina',GB:'Reino Unido',AE:'Emiratos Árabes',VC:'San Vicente y Gran.',KN:'San Cristóbal y Nieves'};
const es=new Intl.DisplayNames('es',{type:'region'});
const terr=[],byCode={},byNum={};
for(const k in C)for(const s of C[k][2].split(' ')){const c=s.slice(0,2);byCode[c]=terr.length;if(s.length>2)byNum[s.slice(2)]=c;terr.push({c,k,n:NAMES[c]||es.of(c),polys:[],adj:new Set()});}
const special={Kosovo:'XK',Somaliland:'SO','N. Cyprus':'CY','Ashmore and Cartier Is.':null};
const geoms=world.objects.countries.geometries;
const code=g=>g.properties.name in special?special[g.properties.name]:byNum[g.id]||null;
const nb=topo.neighbors(geoms);
const link=(a,b)=>{if(byCode[a]==null||byCode[b]==null)throw Error('Código '+a+'-'+b);terr[byCode[a]].adj.add(byCode[b]);terr[byCode[b]].adj.add(byCode[a]);};
geoms.forEach((g,i)=>{const a=code(g);if(a)for(const j of nb[i]){const b=code(geoms[j]);if(b&&a!==b&&!(a==='FR'&&['BR','SR'].includes(b))&&!(b==='FR'&&['BR','SR'].includes(a)))link(a,b);}});
SEA.forEach(s=>link(...s.split('-')));
const W=2000,proj=geoNaturalEarth1().precision(0).fitWidth(W,{type:'Sphere'}),path=geoPath(proj);
const r=v=>Math.round(v*20)/20;
function rings(geo){const out=[];let cur;const ctx={beginPath(){},moveTo(x,y){cur=[[r(x),r(y)]];out.push(cur)},lineTo(x,y){const p=[r(x),r(y)],q=cur.at(-1);if(p[0]!==q[0]||p[1]!==q[1])cur.push(p)},closePath(){},arc(){}};geoPath(proj,ctx)(geo);return out.map(o=>{const a=o[0],b=o.at(-1);if(o.length>1&&a[0]===b[0]&&a[1]===b[1])o.pop();return o});}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)};
const decor=[];
for(const g of geoms){if(g.properties.name==='Antarctica')continue;const c=code(g),f=topo.feature(world,g).geometry;if(!f)continue;
 for(const co of f.type==='Polygon'?[f.coordinates]:f.coordinates){const [lon,lat]=co[0][0];let t=c;
  if(c==='FR'&&(lon<-20||lon>20))t=null;if(c==='NL'&&lon<-20)t=null;
  const rs=rings({type:'Polygon',coordinates:co});(t?terr[byCode[t]].polys:decor).push(...rs.filter(x=>x.length>2));
  if(t&&!rs.some(x=>x.length>2))terr[byCode[t]].tiny=proj(co[0][0]);}}
terr[byCode.TV].tiny=proj([179.2,-8.52]);
const inside=(rs,x,y)=>{let k=false;for(const p of rs)for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])k=!k;return k};
const segd=(p,x,y)=>{let m=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[j],[c,d]=p[i],dx=c-a,dy=d-b,l=dx*dx+dy*dy;const t=l?Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/l)):0;m=Math.min(m,Math.hypot(x-a-t*dx,y-b-t*dy))}return m};
for(const t of terr){
 if(!t.polys.length){const[x,y]=t.tiny;t.polys=[Array.from({length:8},(_,i)=>[+(x+.12*Math.cos(i*Math.PI/4)).toFixed(2),+(y+.12*Math.sin(i*Math.PI/4)).toFixed(2)])];}
 const big=t.polys.reduce((a,b)=>area(a)>area(b)?a:b);let best=-1;const xs=big.map(p=>p[0]),ys=big.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 t.x=(x0+x1)/2;t.y=(y0+y1)/2;
 for(let i=1;i<30;i++)for(let j=1;j<30;j++){const x=x0+(x1-x0)*i/30,y=y0+(y1-y0)*j/30;if(!inside([big],x,y))continue;const d=segd(big,x,y);if(d>best){best=d;t.x=x;t.y=y}}
 t.r=Math.max(best,.05);t.a=t.polys.reduce((s,p)=>s+area(p),0);}
const seaLines=SEA.map(s=>{const[a,b]=s.split('-').map(c=>terr[byCode[c]]);let m=1e18,o;const pa=a.polys.flat(),pb=b.polys.flat();
 for(const p of pa)for(const q of pb)for(const w of[-W,0,W]){const d=(p[0]-q[0]-w)**2+(p[1]-q[1])**2;if(d<m){m=d;o=[p[0],p[1],q[0]+w,q[1]]}}
 return[byCode[a.c],byCode[b.c],...o.map(v=>+v.toFixed(2))]});
const d=ps=>ps.map(p=>'M'+p.map(q=>q.join(' ')).join('L')+'Z').join('');
const seen=new Set([0]),q=[0];while(q.length)for(const n of terr[q.pop()].adj)if(!seen.has(n)){seen.add(n);q.push(n)}
if(seen.size!==terr.length)throw Error('Sin conexión: '+terr.filter((_,i)=>!seen.has(i)).map(t=>t.n));
if(terr.some(t=>t.r===undefined))throw Error('geometría');
const top=proj([0,84])[1],bot=proj([0,-57])[1];
const out={W,H:r(bot),top:r(top),bot:r(bot),continents:Object.fromEntries(Object.entries(C).map(([k,v])=>[k,{name:v[0],bonus:v[1]}])),
 terr:terr.map(t=>({c:t.c,n:t.n,k:t.k,x:+t.x.toFixed(2),y:+t.y.toFixed(2),r:+t.r.toFixed(2),a:+t.a.toFixed(2),adj:[...t.adj].sort((a,b)=>a-b),d:d(t.polys)})),sea:seaLines,decor:d(decor)};
fs.writeFileSync(new URL('www/map.js',root),'(typeof window!=="undefined"?window:globalThis).MAPS=Object.assign((typeof window!=="undefined"?window:globalThis).MAPS||{},{paises:'+JSON.stringify(out)+'});\n');
console.log(terr.length,'territorios,',(fs.statSync(new URL('www/map.js',root)).size/1024|0)+' KB');
for(const k in C)console.log(C[k][0],terr.filter(t=>t.k===k).length);
console.log(terr.map(t=>t.n+':'+[...t.adj].map(i=>terr[i].c).join(',')).join(' | '));
