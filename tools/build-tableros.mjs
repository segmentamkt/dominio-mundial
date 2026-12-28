// Tableros con dibujo clásico, a partir de fronteras reales (Natural Earth) agrupadas y suavizadas.
// Genera www/map-paises.js (todos los países), www/map-mundial.js (países agrupados) y www/map-clasico.js (42 territorios).
import fs from 'fs';import * as topo from 'topojson-client';
const root=new URL('../',import.meta.url),world=JSON.parse(fs.readFileSync(new URL('node_modules/world-atlas/countries-50m.json',root)));
// Proyección propia: agranda Europa y achica los océanos para que quepa en un celular.
function axis(seg){const a=[],lo=seg[0][0],hi=seg.at(-1)[1],st=.25,d=[];for(let v=lo;v<hi;v+=st){const s=seg.find(s=>v>=s[0]&&v<s[1]);d.push(s[2]/(s[1]-s[0]))}
 const sm=d.map((_,i)=>{let t=0,n=0;for(let k=-24;k<=24;k++)if(d[i+k]!==undefined){t+=d[i+k];n++}return t/n});let c=0;a.push(0);for(const v of sm){c+=v*st;a.push(c)}
 return{size:c,f:v=>{const u=Math.max(0,Math.min(a.length-1,(v-lo)/st)),i=Math.floor(u);return a[i]+((a[i+1]??a[i])-a[i])*(u-i)},inv:x=>{let l=0,h=a.length-1;while(h-l>1){const m=l+h>>1;a[m]<=x?l=m:h=m}return lo+(l+(x-a[l])/(a[h]-a[l]))*st}}}
const parse=x=>x.split('|').map(s=>{const p=s.split(' ');return{c:p[0],k:p.at(-1),n:p.slice(1,-1).join(' ')}});
const clasico={id:'clasico',wrap:['ala','kam'],X:axis([[-170,-60,520],[-60,-22,150],[-22,45,590],[45,150,620],[150,191,150]]),Y:axis([[-84,-72,85],[-72,-35,480],[-35,35,500],[35,57,135]]),
L:parse(`ala Alaska NA|nwt Territorios del Noroeste NA|grl Groenlandia NA|alb Alberta NA|ont Ontario NA|que Quebec NA|wus EE. UU. Occidental NA|eus EE. UU. Oriental NA|cam América Central NA|ven Colombia SA|per Perú SA|bra Brasil SA|arg Argentina SA|ice Islandia EU|gbr Gran Bretaña EU|sca Escandinavia EU|nor Europa del Norte EU|wes Europa Occidental EU|sou Europa del Sur EU|ukr Ucrania EU|naf África del Norte AF|egy Egipto AF|eaf África Oriental AF|con África Central AF|saf África del Sur AF|mad Madagascar AF|ura Ural AS|sib Siberia AS|yak Yakutsk AS|kam Kamchatka AS|irk Irkutsk AS|mon Mongolia AS|jap Japón AS|afg Afganistán AS|chi China AS|ind India AS|sia Siam AS|mid Medio Oriente AS|ido Indonesia OC|ngu Nueva Guinea OC|wau Australia Occidental OC|eau Australia Oriental OC`),
ADJ:`ala:nwt alb kam;nwt:alb ont grl;grl:ont que ice;alb:ont wus;ont:que wus eus;que:eus;wus:eus cam;eus:cam;cam:ven;ven:bra per;bra:per arg naf;per:arg;ice:gbr sca;gbr:sca nor wes;sca:nor ukr;nor:ukr sou wes;wes:sou naf;sou:ukr mid egy naf;ukr:ura afg mid;naf:egy eaf con;egy:eaf mid;eaf:con saf mad mid;con:saf;saf:mad;mid:afg ind;afg:ura chi ind;ura:sib chi;sib:chi mon irk yak;yak:irk kam;irk:kam mon;kam:mon jap;mon:chi jap;chi:ind sia;ind:sia;sia:ido;ido:ngu wau;ngu:wau eau;wau:eau`,
G:{cam:'484 320 084 340 222 558 188 591 192 388 332 214 044 630',ven:'862 170 328 740',per:'604 068 218',arg:'032 152 858 600 238',ice:'352',gbr:'826 372 833',nor:'276 616 203 703 040 348 756 438 208 528 056 442',sou:'380 705 191 070 688 499 008 807 300 100 642 470',wes:'724 620 020 492',ukr:'804 112 498 440 428 233',naf:'504 732 012 788 478 466 562 566 686 270 624 324 694 430 384 854 288 768 204 148',egy:'818 434',eaf:'729 728 231 232 262 706 404 800 646 108 834',con:'180 178 266 120 140 226',saf:'024 894 454 508 716 072 516 710 426 748',mad:'450',jap:'392',afg:'860 795 417 762 004',ind:'356 586 524 064 050 144',sia:'764 418 116 704 104',mid:'364 368 760 792 422 376 275 400 682 887 512 784 634 414 048 196 268 051 031',grl:'304',bra:'076',mon:'496 408 410'},
terr(g,by,lon0,lat0){const lon=lon0+1.1*Math.sin(lat0*.8)+.6*Math.sin(lat0*2.1+1),lat=lat0+.5*Math.sin(lon0*.55)+.3*Math.sin(lon0*1.3);const n=g.properties.name,id=g.id;
 if(n==='Somaliland')return'eaf';if(n==='Kosovo')return'sou';if(n==='N. Cyprus')return'mid';if(n==='Siachen Glacier')return'ind';if(n==='Ashmore and Cartier Is.')return null;
 if(id==='250')return lon<-30?(lat<7?'ven':null):lat<43.1&&lon>8?'wes':'wes';
 if(id==='840')return lat>50?'ala':lat<24&&lon<-140?null:lon<-98?'wus':'eus';
 if(id==='124'){if(lon0>-79.2&&lat0<(lon0<-73.5?62.75:61.3)&&lat0>57)return'que';if(lat>60)return'nwt';if(lon<-102)return'alb';return lon>-79.5&&!(lat<45.6&&lon<-74.8)?'que':'ont'}
 if(id==='643'){if(lat>74&&lon<60)return null;if(lon<60)return'ukr';if(lon<82)return'ura';if(lon<108)return'sib';if(lat>=61)return lon<140?'yak':'kam';return lon<123?'irk':'kam'}
 if(id==='398')return lon>77.5?'chi':'afg';if(id==='156')return lon>115&&lat>42.5?'mon':'chi';if(id==='158')return'chi';
 if(id==='752'||id==='246'||id==='578')return lat>73.5?null:'sca';
 if(id==='458')return lon<105?'sia':'ido';if(id==='360')return lon<133.5?'ido':'ngu';if(id==='598')return'ngu';if(['096','702','608','626'].includes(id))return'ido';
 if(id==='036')return lon<137?'wau':'eau';return by[id]||null},
C:{NA:['América del Norte',5,'#e8c81e',[640,590]],SA:['América del Sur',2,'#a3271f',[770,1030]],EU:['Europa',5,'#2f7fd0',[790,440]],AF:['África',3,'#e07a1f',[900,965]],AS:['Asia',7,'#1f8f3c',[1975,640]],OC:['Oceanía',2,'#8a2fc0',[2050,880]]}};

const mundial={id:'mundial',auto:true,wrap:['ala','ext'],
X:axis([[-170,-95,400],[-95,-34,640],[-34,-14,70],[-14,42,960],[42,150,900],[150,191,190]]),Y:axis([[-84,-72,60],[-72,-35,650],[-35,35,960],[35,57,150]]),
L:parse(`ala Alaska NA|cno Canadá Norte NA|cwe Canadá Occidental NA|cea Canadá Oriental NA|grl Groenlandia NA|uwe EE. UU. Oeste NA|uce EE. UU. Centro NA|uea EE. UU. Este NA|mex México NA|gua Guatemala y El Salvador NA|hon Honduras y Nicaragua NA|pan Costa Rica y Panamá NA|cub Cuba NA|dom Rep. Dominicana y Haití NA|col Colombia SA|ven Venezuela SA|guy Guayanas SA|ecu Ecuador SA|per Perú SA|bra Brasil SA|bol Bolivia SA|par Paraguay SA|chl Chile SA|arg Argentina SA|uru Uruguay SA|ice Islandia EU|irl Irlanda EU|gbr Reino Unido EU|prt Portugal EU|esp España EU|fra Francia EU|bel Bélgica y Países Bajos EU|ger Alemania EU|aut Suiza y Austria EU|ita Italia EU|dnk Dinamarca EU|nor Noruega EU|swe Suecia EU|fin Finlandia EU|blt Países Bálticos EU|pol Polonia EU|cze Chequia y Eslovaquia EU|hun Hungría EU|rom Rumania EU|bal Balcanes EU|bul Bulgaria EU|gre Grecia EU|blr Bielorrusia EU|ukr Ucrania EU|rus Rusia EU|mar Marruecos AF|alg Argelia AF|tun Túnez AF|lib Libia AF|egy Egipto AF|mau Mauritania AF|mal Malí AF|sen Senegal y Guinea AF|gha Costa de Marfil y Ghana AF|ngr Níger AF|nga Nigeria AF|cha Chad AF|cam Camerún y Congo AF|sud Sudán AF|sds Sudán del Sur AF|eth Etiopía AF|som Somalia AF|ken Kenia y Uganda AF|tan Tanzania AF|drc R. D. del Congo AF|ang Angola AF|zam Zambia AF|moz Mozambique AF|zim Zimbabue AF|nam Namibia AF|bot Botsuana AF|saf Sudáfrica AF|mad Madagascar AF|tur Turquía AS|cau Cáucaso AS|lev Levante AS|irq Irak AS|irn Irán AS|sau Arabia Saudita AS|yem Yemen AS|omn Omán y Emiratos AS|kaz Kazajistán AS|uzb Uzbekistán y Turkmenistán AS|kir Kirguistán y Tayikistán AS|afg Afganistán AS|pak Pakistán AS|ind India AS|nep Nepal y Bután AS|ban Bangladés AS|sri Sri Lanka AS|bir Birmania AS|tai Tailandia AS|lao Laos y Camboya AS|vie Vietnam AS|mys Malasia AS|phi Filipinas AS|idn Indonesia AS|cwt China Occidental AS|cet China Oriental AS|mon Mongolia AS|nko Corea del Norte AS|sko Corea del Sur AS|jap Japón AS|twn Taiwán AS|wsi Siberia Occidental AS|esi Siberia Oriental AS|ext Extremo Oriente AS|png Papúa Nueva Guinea OC|wau Australia Occidental OC|cau2 Australia Central OC|eau Australia Oriental OC|nzl Nueva Zelanda OC`),
ADJ:`ala:ext;cno:grl;cea:grl;grl:ice;uea:cub;mex:cub;cub:dom;dom:ven;bra:sen;ice:gbr nor;irl:gbr;gbr:fra bel nor;esp:mar;ita:tun bal gre;dnk:swe nor;fin:blt;gre:egy tur;tun:lib;yem:eth som;mad:moz tan;irn:omn;ind:sri;twn:cet phi jap;jap:sko ext;phi:mys idn vie;idn:wau mys;png:eau;wau:cau2;eau:nzl`,
G:{mex:'484',gua:'320 084 222',hon:'340 558',pan:'188 591',cub:'192 388 044',dom:'332 214 630',col:'170',ven:'862 780',guy:'328 740',ecu:'218',per:'604',bra:'076',bol:'068',par:'600',chl:'152',arg:'032 238',uru:'858',grl:'304',ice:'352',irl:'372',gbr:'826 833',prt:'620',esp:'724 020',bel:'056 528 442',ger:'276',aut:'756 040 438',ita:'380 470',dnk:'208',nor:'578',swe:'752',fin:'246 248',blt:'233 428 440',pol:'616',cze:'203 703',hun:'348',rom:'642',bal:'705 191 070 688 499 807 008',bul:'100',gre:'300',blr:'112',ukr:'804 498',mar:'504 732',alg:'012',tun:'788',lib:'434',egy:'818',mau:'478',mal:'466',sen:'686 270 624 324 694 430',gha:'384 288 854 768 204',ngr:'562',nga:'566',cha:'148',cam:'120 266 226 178 140',sud:'729',sds:'728',eth:'231 232 262',som:'706',ken:'404 800',tan:'834 646 108',drc:'180',ang:'024',zam:'894',moz:'508 454',zim:'716',nam:'516',bot:'072',saf:'710 426 748',mad:'450',tur:'792 196',cau:'268 051 031',lev:'760 422 376 275 400',irq:'368 414',irn:'364',sau:'682 634 048',yem:'887',omn:'512 784',kaz:'398',uzb:'860 795',kir:'417 762',afg:'004',pak:'586',ind:'356',nep:'524 064',ban:'050',sri:'144',bir:'104',tai:'764',lao:'418 116',vie:'704',mys:'458 096 702',phi:'608',idn:'360 626',mon:'496',nko:'408',sko:'410',jap:'392',twn:'158',png:'598',nzl:'554'},
terr(g,by,lon0,lat0){const lon=lon0+.9*Math.sin(lat0*.8)+.5*Math.sin(lat0*2.1+1),lat=lat0+.4*Math.sin(lon0*.55),n=g.properties.name,id=g.id;
 const x={Somaliland:'som',Kosovo:'bal','N. Cyprus':'tur','Siachen Glacier':'ind'}[n];if(x)return x;
 if(id==='250')return lon<-30?(lat<7?'guy':null):'fra';
 if(id==='840')return lat>50?'ala':lat<24&&lon<-140?null:lon<-104?'uwe':lon<-88?'uce':'uea';
 if(id==='124'){if(lat>60&&!(lon0>-79.2&&lat0<62.75&&lon0<-73)&&!(lon0>=-73&&lat0<61.3))return'cno';return lon<-95?'cwe':'cea'}
 if(id==='643'){if(lat>74&&lon<60)return null;if(lon0<30&&lat0<56)return null;return lon<60?'rus':lon<90?'wsi':lon<125?'esi':'ext'}
 if(id==='156')return lon<104?'cwt':'cet';if(id==='578')return lat>73.5?null:'nor';
 if(id==='036')return lon<129?'wau':lon<140?'cau2':'eau';return by[id]||null},
C:{NA:['América del Norte',7,'#e8c81e',[815,735]],SA:['América del Sur',6,'#a3271f',[480,1290]],EU:['Europa',13,'#2f7fd0',[1150,560]],AF:['África',12,'#e07a1f',[1330,1230]],AS:['Asia',15,'#1f8f3c',[2830,960]],OC:['Oceanía',2,'#8a2fc0',[2560,1430]]}};
// Todos los países, uno por territorio. Los muy pequeños se agrandan para poder tocarlos.
const PC={
AF:['África',25,'DZ012 AO024 BJ204 BW072 BF854 BI108 CM120 CV132 CF140 TD148 KM174 CG178 CD180 CI384 DJ262 EG818 GQ226 ER232 SZ748 ET231 GA266 GM270 GH288 GN324 GW624 KE404 LS426 LR430 LY434 MG450 MW454 ML466 MR478 MU480 MA504 MZ508 NA516 NE562 NG566 RW646 ST678 SN686 SC690 SL694 SO706 ZA710 SS728 SD729 TZ834 TG768 TN788 UG800 ZM894 ZW716 EH732'],
AS:['Asia',24,'AF004 SA682 AM051 AZ031 BH048 BD050 BN096 BT064 KH116 CN156 KP408 KR410 AE784 PH608 GE268 IN356 ID360 IR364 IQ368 IL376 JP392 JO400 KZ398 KG417 KW414 LA418 LB422 MY458 MV462 MN496 MM104 NP524 OM512 PK586 PS275 QA634 SG702 SY760 LK144 TH764 TW158 TJ762 TL626 TM795 TR792 UZ860 VN704 YE887'],
EU:['Europa',24,'AL008 AD020 AT040 BY112 BE056 BA070 BG100 HR191 CY196 CZ203 DK208 EE233 FI246 FR250 DE276 GR300 VA336 HU348 IS352 IE372 IT380 XK LV428 LI438 LT440 LU442 MT470 MD498 MC492 ME499 NL528 MK807 NO578 PL616 PT620 RO642 RU643 SM674 RS688 SK703 SI705 ES724 SE752 CH756 UA804 GB826'],
NA:['Norteamérica',10,'AG028 BS044 BB052 BZ084 CA124 CR188 CU192 DM212 SV222 US840 GD308 GL304 GT320 HT332 HN340 JM388 MX484 NI558 PA591 DO214 KN659 VC670 LC662 TT780 PR630'],
SA:['Suramérica',6,'AR032 BO068 BR076 CL152 CO170 EC218 GY328 PY600 PE604 SR740 UY858 VE862 GF'],
OC:['Oceanía',5,'AU036 FJ242 KI296 MH584 FM583 NR520 NZ554 PW585 PG598 WS882 SB090 TO776 TV798 VU548 NC540']};
const PSEA=`US-RU US-CU US-BS BS-CU CU-HT CU-JM CU-MX JM-HT DO-KN KN-AG AG-DM DM-LC LC-VC LC-BB VC-BB VC-GD GD-TT TT-VE GL-CA GL-IS
IS-GB IS-NO GB-FR GB-NL DK-SE DK-NO FI-EE MT-IT MT-TN MT-LY IT-AL IT-GR CY-TR CY-LB CY-GR ES-MA
CV-SN CV-MR CV-BR ST-GQ ST-GA MG-MZ KM-MZ KM-MG SC-MG SC-KE MU-MG MU-SC SC-MV YE-DJ YE-ER
BH-SA BH-QA LK-IN MV-IN MV-LK IR-AE SG-MY SG-ID MY-PH PH-TW PH-ID PH-PW TW-CN TW-JP JP-KR JP-RU ID-AU TL-AU
AU-PG AU-NZ PG-SB SB-VU SB-NR VU-FJ FJ-TO FJ-TV FJ-WS TO-WS TO-NZ NR-KI KI-MH KI-TV MH-FM FM-PW FM-PG`.split(/\s+/);
const NAMES={CI:'Costa de Marfil',CZ:'República Checa',XK:'Kosovo',PS:'Palestina',MM:'Myanmar',CD:'R. D. del Congo',CG:'Congo',CF:'Rep. Centroafricana',VA:'Vaticano',HK:'Hong Kong',BA:'Bosnia y Herzegovina',GB:'Reino Unido',AE:'Emiratos Árabes',VC:'San Vicente y Gran.',KN:'San Cristóbal y Nieves'};
const es=new Intl.DisplayNames('es',{type:'region'}),ORD=['NA','SA','EU','AF','AS','OC'],codes=ORD.flatMap(k=>PC[k][2].split(' ').map(s=>({c:s.slice(0,2),k,num:s.slice(2)})));
const paises={id:'paises',auto:true,grow:11,wrap:['US','RU'],
X:axis([[-170,-95,430],[-95,-58,820],[-58,-34,330],[-34,-14,110],[-14,42,1560],[42,150,1500],[150,192,420]]),Y:axis([[-84,-72,70],[-72,-35,1000],[-35,35,1500],[35,57,220]]),
fix:{KI:[173,1.4],TV:[179.2,-8.52]},L:codes.map(({c,k})=>({c,k,n:NAMES[c]||es.of(c)})),G:Object.fromEntries(codes.filter(t=>t.num).map(t=>[t.c,t.num])),SEA:[...PSEA,'GF-SR','GF-BR','PR-DO','PR-KN','NC-VU','NC-AU','NC-NZ'],
terr(g,by,lon,lat){const x={Somaliland:'SO',Kosovo:'XK','N. Cyprus':'CY','Siachen Glacier':'IN'}[g.properties.name];if(x)return x;const id=g.id;
 if(id==='250')return lon<-20&&lat<7?'GF':lon<-20||lon>20?null:'FR';if(id==='528'&&lon<-20)return null;if(id==='840'&&(lat<24&&lon<-140||lon>0))return null;if(id==='578'&&lat>73.5)return null;if(id==='643'&&lat>74&&lon<60)return null;return by[id]||null},
C:{NA:['Norteamérica',10,'#e8c81e',[960,900]],SA:['Suramérica',6,'#a3271f',[640,1850]],EU:['Europa',24,'#2f7fd0',[1690,760]],AF:['África',25,'#e07a1f',[1950,1830]],AS:['Asia',24,'#1f8f3c',[3850,2030]],OC:['Oceanía',5,'#8a2fc0',[4130,2660]]}};
function build(cfg){const{X,Y,L,G,C}=cfg;
const PAD=[70,50],S=1.5,W=Math.round(X.size)+PAD[0]*2,H=Math.round(Y.size)+PAD[1]*2,nx=Math.ceil(X.size/S),ny=Math.ceil(Y.size/S);
const ix=Object.fromEntries(L.map((t,i)=>[t.c,i]));if(Object.keys(ix).length!==L.length)throw Error('código repetido');
const nameOf=g=>g.properties.name,ADJ=cfg.SEA?cfg.SEA.map(x=>x.split('-').map(c=>{if(!(c in ix))throw Error(c);return ix[c]})):cfg.ADJ.split(';').flatMap(s=>{const[a,b]=s.split(':');return b.split(' ').map(x=>{if(!(a in ix&&x in ix))throw Error(a+' '+x);return[ix[a],ix[x]]})});
const by={},shapes={};for(const k in G)G[k].split(' ').forEach(n=>by[n]=k);
const grid=new Int16Array(nx*ny).fill(-1);
for(const g of world.objects.countries.geometries){const f=topo.feature(world,g).geometry;if(!f||g.id==='010')continue;
 for(const poly of f.type==='Polygon'?[f.coordinates]:f.coordinates){const rs=poly.map(r=>{const v=r.map(p=>p[0]),wide=Math.max(...v)-Math.min(...v)>180,far=cfg.SEA&&g.id!=='840'&&Math.max(...v)<-169.5;return r.map(([a,b])=>[(wide||far||g.id==='643')&&a<0?a+360:a,b])});
  if(cfg.grow){const m=rs[0].reduce((s,p)=>[s[0]+p[0]/rs[0].length,s[1]+p[1]/rs[0].length],[0,0]),t=cfg.terr(g,by,...m);if(t)(shapes[t]??=[]).push(rs[0].map(([a,b])=>[X.f(a),Y.f(-b)]))}
  const la=rs[0].map(p=>p[1]),y0=Math.max(0,Math.floor(Y.f(-Math.max(...la))/S)-1),y1=Math.min(ny-1,Math.ceil(Y.f(-Math.min(...la))/S)+1);
  for(let j=y0;j<=y1;j++){const lat=-Y.inv((j+.5)*S),c=[];for(const r of rs)for(let i=0,k=r.length-1;i<r.length;k=i++)if((r[i][1]>lat)!==(r[k][1]>lat))c.push(r[k][0]+(r[i][0]-r[k][0])*(lat-r[k][1])/(r[i][1]-r[k][1]));
   c.sort((a,b)=>a-b);for(let q=0;q+1<c.length;q+=2){const a=Math.max(0,Math.ceil(X.f(c[q])/S-.5)),b=Math.min(nx-1,Math.floor(X.f(c[q+1])/S-.5));for(let i=a;i<=b;i++){const t=cfg.terr(g,by,X.inv((i+.5)*S),lat);if(t)grid[j*nx+i]=ix[t]}}}}}
const at=(g,i,j)=>i<0||j<0||i>=nx||j>=ny?-1:g[j*nx+i];
if(cfg.grow)grow();
// Agranda los países muy pequeños con su propia forma y los separa entre sí.
function grow(){const R=cfg.grow,ar=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)},cnt=new Float64Array(L.length);for(const v of grid)if(v>=0)cnt[v]+=S*S;
 const small=[],need=Math.PI*R*R*1.25;L.forEach((t,i)=>{const fx=cfg.fix?.[t.c],ps=fx?[[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>[X.f(fx[0])+a*.1,Y.f(-fx[1])+b*.1])]:shapes[t.c]||[];if(!ps.length)throw Error('sin forma '+t.c);
  const big=ps.reduce((a,b)=>ar(a)>ar(b)?a:b),A=ar(big);if(A>=need)return;const xs=big.map(p=>p[0]),ys=big.map(p=>p[1]),x0=(Math.min(...xs)+Math.max(...xs))/2,y0=(Math.min(...ys)+Math.max(...ys))/2;
  // mezcla la forma real con un óvalo para que no quede en tiras imposibles de tocar
  const N=72,rad=[];for(let k=0;k<N;k++){const a=k/N*2*Math.PI,ux=Math.cos(a),uy=Math.sin(a);let m=0;for(const p of big){const dx=p[0]-x0,dy=p[1]-y0,l=Math.hypot(dx,dy);if(l&&(dx*ux+dy*uy)/l>.94)m=Math.max(m,l)}rad.push(m)}
  const mean=Math.sqrt(A/Math.PI)||.05,f=rad.map(v=>Math.max(.72,Math.min(1.45,v/mean||1))),sm=f.map((_,k)=>{let t=0;for(let q=-3;q<=3;q++)t+=f[(k+q+N)%N];return t/7}),Q=Math.sqrt(need/Math.PI);
  small.push({i,x:x0,y:y0,ox:x0,oy:y0,A,r:Q,rad:sm.map(v=>v*Q)})});
 for(let it=0;it<400;it++){for(const a of small){a.x+=(a.ox-a.x)*.04;a.y+=(a.oy-a.y)*.04}
  for(const a of small)for(const b of small)if(a.i<b.i){let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,w=(a.r+b.r)*1.12-d;if(w>0){dx/=d;dy/=d;a.x-=dx*w/2;a.y-=dy*w/2;b.x+=dx*w/2;b.y+=dy*w/2}}}
 for(const o of small){for(let p=0;p<grid.length;p++)if(grid[p]===o.i)grid[p]=-2}
 // el lugar que deja un país pequeño lo ocupa su vecino, o el mar si es isla
 for(let k=0;k<60;k++){let n=0;const c=grid.slice();for(let p=0;p<grid.length;p++)if(c[p]===-2){const v=[p-1,p+1,p-nx,p+nx].map(q=>c[q]).filter(v=>v!==undefined&&v!==-2);if(v.length){grid[p]=v.find(x=>x>=0)??-1;n++}}if(!n)break}
 for(let p=0;p<grid.length;p++)if(grid[p]===-2)grid[p]=-1;
 for(const o of small.sort((a,b)=>b.A-a.A))for(let j=Math.max(0,((o.y-o.r*1.6)/S)|0);j<Math.min(ny,(o.y+o.r*1.6)/S);j++)for(let i=Math.max(0,((o.x-o.r*1.6)/S)|0);i<Math.min(nx,(o.x+o.r*1.6)/S);i++){const dx=(i+.5)*S-o.x,dy=(j+.5)*S-o.y,a=(Math.atan2(dy,dx)/2/Math.PI+1)%1*72,q=Math.floor(a);if(Math.hypot(dx,dy)<o.rad[q%72]+(o.rad[(q+1)%72]-o.rad[q%72])*(a-q))grid[j*nx+i]=o.i}
 console.log('agrandados',small.length,small.map(o=>L[o.i].c).join(' '))}
// Limpia motas: islas mínimas fuera, enclaves mínimos absorbidos por el vecino.
{const seen=new Uint8Array(nx*ny);for(let s=0;s<grid.length;s++){if(seen[s])continue;const v=grid[s],q=[s],c=[];seen[s]=1;const nb={};while(q.length){const p=q.pop();c.push(p);const i=p%nx,j=p/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(I<0||J<0||I>=nx||J>=ny)continue;const o=J*nx+I;if(grid[o]===v){if(!seen[o]){seen[o]=1;q.push(o)}}else nb[grid[o]]=(nb[grid[o]]||0)+1}}
 if(c.length<(v<0?30:22)){const o=+Object.entries(nb).sort((a,b)=>b[1]-a[1])[0]?.[0];for(const p of c)grid[p]=Number.isInteger(o)?o:-1}}}
// Bordes compartidos: cada punto del borde se suaviza una sola vez, así los vecinos encajan exacto. Se dibujan con curvas.
const K=nx+1,nodes=new Map();
{const ad=(a,b)=>{(nodes.get(a)??nodes.set(a,{n:[]}).get(a)).n.push(b)};
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){if(i<nx&&at(grid,i,j-1)!==at(grid,i,j)){ad(j*K+i,j*K+i+1);ad(j*K+i+1,j*K+i)}if(j<ny&&at(grid,i-1,j)!==at(grid,i,j)){ad(j*K+i,j*K+K+i);ad(j*K+K+i,j*K+i)}}
 for(const[p,o]of nodes){o.x=p%K;o.y=p/K|0;o.nb=o.n.map(q=>nodes.get(q))}
 const pass=k=>{for(const o of nodes.values()){let x=0,y=0;for(const q of o.nb){x+=q.x;y+=q.y}o.u=o.x+k*(x/o.nb.length-o.x);o.v=o.y+k*(y/o.nb.length-o.y)}for(const o of nodes.values()){o.x=o.u;o.y=o.v}};
 for(let i=0;i<22;i++){pass(.6);pass(-.58)}
 const walk=(s,q)=>{let p=s,c=q,k=1;const l=[];while(c!==s&&c.nb.length===2&&!c.w){c.w=1;l.push(c);const t=c.nb[0]===p?c.nb[1]:c.nb[0];p=c;c=t}const m=Math.max(1,Math.round((l.length+1)/4.6));for(let i=1;i<m;i++){const o=l[Math.round(i*(l.length+1)/m)-1];if(o)o.keep=1}};
 for(const o of nodes.values())if(o.nb.length!==2){o.keep=o.end=1;for(const q of o.nb)if(!q.w)walk(o,q)}
 for(const o of nodes.values())if(!o.w&&!o.end){o.w=o.keep=1;walk(o,o.nb[0])}}
function loops(test){const next=new Map(),key=(x,y)=>y*K+x,add=(a,b)=>{next.has(a)?next.get(a).push(b):next.set(a,[b])};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(test(at(grid,i,j))){if(!test(at(grid,i,j-1)))add(key(i,j),key(i+1,j));if(!test(at(grid,i+1,j)))add(key(i+1,j),key(i+1,j+1));if(!test(at(grid,i,j+1)))add(key(i+1,j+1),key(i,j+1));if(!test(at(grid,i-1,j)))add(key(i,j+1),key(i,j))}
 const out=[];for(const[s]of next)while(next.get(s)?.length){let p=s;const l=[];do{const o=nodes.get(p);if(o.keep)l.push([o.x*S+PAD[0],o.y*S+PAD[1],o.end]);p=next.get(p).pop()}while(p!==s);if(l.length>2)out.push(l)}return out}
const path=ls=>ls.map(l=>{const q=v=>Math.round(v*10),P=l.map(p=>[q(p[0]),q(p[1]),p[2]]),n=P.length,mid=(a,b)=>[Math.round((a[0]+b[0])/2),Math.round((a[1]+b[1])/2)],f=v=>String(v/10);
 let c=P[0][2]?P[0]:mid(P[n-1],P[0]),o=`M${f(c[0])} ${f(c[1])}`;const rel=(...ps)=>ps.map(p=>f(p[0]-c[0])+' '+f(p[1]-c[1])).join(' ');
 for(let i=P[0][2]?1:0;i<n;i++){const p=P[i],m=mid(p,P[(i+1)%n]);if(p[2]){o+='l'+rel(p);c=p}else{const e=P[(i+1)%n][2]?P[(i+1)%n]:m;if(P[(i-1+n)%n][2]===undefined||1){o+='q'+rel(p,e);c=e}}}
 return o+'Z'}).join('');
const box=ls=>{const x=ls.flat().map(p=>p[0]),y=ls.flat().map(p=>p[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)].map(Math.round)};
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)};
const LS=L.map((_,i)=>loops(v=>v===i));L.forEach((t,i)=>{if(!LS[i].length)throw Error('vacío '+t.n)});
// Punto más interior (transformada de distancia) para poner el soldado.
L.forEach((t,i)=>{let d=new Float32Array(nx*ny).map((_,p)=>grid[p]===i?1e9:0);const m=(p,o,c)=>{if(d[o]+c<d[p])d[p]=d[o]+c};
 for(let j=1;j<ny-1;j++)for(let k=1;k<nx-1;k++){const p=j*nx+k;if(d[p]){m(p,p-1,1);m(p,p-nx,1);m(p,p-nx-1,1.41);m(p,p-nx+1,1.41)}}
 for(let j=ny-2;j>0;j--)for(let k=nx-2;k>0;k--){const p=j*nx+k;if(d[p]){m(p,p+1,1);m(p,p+nx,1);m(p,p+nx+1,1.41);m(p,p+nx-1,1.41)}}
 let b=0;for(let p=0;p<d.length;p++)if(d[p]<1e8&&d[p]>d[b])b=p;t.x=(b%nx+.5)*S+PAD[0];t.y=((b/nx|0)+.5)*S+PAD[1];t.r=+(d[b]*S).toFixed(1);t.a=Math.round(LS[i].reduce((s,l)=>s+area(l),0));t.adj=[];t.b=box(LS[i]);t.d=path(LS[i])});
const touch=new Set();for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=at(grid,i,j);for(const b of[at(grid,i+1,j),at(grid,i,j+1)])if(a>=0&&b>=0&&a!==b)touch.add(Math.min(a,b)+'-'+Math.max(a,b))}
if(cfg.SEA){const gs=world.objects.countries.geometries,nb=topo.neighbors(gs),cd=g=>({Kosovo:'XK',Somaliland:'SO','N. Cyprus':'CY'})[nameOf(g)]||by[g.id];gs.forEach((g,i)=>{const a=cd(g);if(a)for(const j of nb[i]){const c=cd(gs[j]);if(c&&c!==a&&!(a==='FR'&&['BR','SR'].includes(c))&&!(c==='FR'&&['BR','SR'].includes(a)))ADJ.push([ix[a],ix[c]])}})}
const want=new Set(ADJ.map(([a,b])=>Math.min(a,b)+'-'+Math.max(a,b)));for(const t of touch)if(cfg.auto)want.add(t);else if(!want.has(t))console.log('se tocan sin ser vecinos:',t.split('-').map(i=>L[i].n).join(' / '));
[...want].map(k=>k.split('-').map(Number)).sort((p,q)=>p[0]-q[0]||p[1]-q[1]).forEach(([a,b])=>{L[a].adj.push(b);L[b].adj.push(a)});
const sea=[...want].filter(k=>!touch.has(k)).map(k=>{const[a,b]=k.split('-').map(Number);let m=1e18,o;for(const p of LS[a].flat())for(const q of LS[b].flat())for(const w of a===ix[cfg.wrap[0]]&&b===ix[cfg.wrap[1]]?[-W]:[0]){const d=(p[0]-q[0]-w)**2+(p[1]-q[1])**2;if(d<m){m=d;o=[p[0],p[1],q[0]+w,q[1]]}}return[a,b,...o.map(v=>+v.toFixed(1))]});
if(process.env.VER)L.forEach(t=>console.log(t.n+': '+t.adj.map(i=>L[i].n).join(', ')));{const seen=new Set([0]),q=[0];while(q.length)for(const n of L[q.pop()].adj)if(!seen.has(n)){seen.add(n);q.push(n)}if(seen.size!==L.length)throw Error('sin conexión')}
console.log('por mar:',sea.map(s=>L[s[0]].c+'-'+L[s[1]].c).join(' '));
const out={W,H,top:0,bot:H,classic:true,dense:!!cfg.auto,continents:Object.fromEntries(Object.entries(C).map(([k,v])=>[k,{name:v[0],bonus:v[1],color:v[2],at:v[3],d:path(loops(x=>x>=0&&L[x].k===k))}])),terr:L.map(({c,n,k,x,y,r,a,adj,b,d})=>({c,n,k,x,y,r,a,adj,b,d})),sea,decor:''};
fs.writeFileSync(new URL('www/map-'+cfg.id+'.js',root),'(typeof window!=="undefined"?window:globalThis).MAPS=Object.assign((typeof window!=="undefined"?window:globalThis).MAPS||{},{'+cfg.id+':'+JSON.stringify(out)+'});\n');
console.log(L.length,'territorios',W+'x'+H,(fs.statSync(new URL('www/map-'+cfg.id+'.js',root)).size/1024|0)+' KB');}
[paises,mundial,clasico].filter(c=>!process.argv[2]||c.id===process.argv[2]).forEach(build);
