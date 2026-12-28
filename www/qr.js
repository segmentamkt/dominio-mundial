// Código QR propio (modo de bytes, corrección L, versiones 1 a 9). QR(texto) devuelve la cuadrícula: true = negro.
const QR=text=>{
 const D=[19,34,55,80,108,136,156,194,232],EC=[7,10,15,20,26,18,20,24,30],bytes=[...new TextEncoder().encode(text)],v=D.findIndex(d=>bytes.length<=d-2)+1;if(!v)throw Error('texto muy largo para el QR');
 const n=17+4*v,blocks=v<6?1:2,ecl=EC[v-1],data=D[v-1],bits=[],put=(x,k)=>{for(let i=k-1;i>=0;i--)bits.push(x>>>i&1)};
 put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,Math.min(4,data*8-bits.length));while(bits.length%8)bits.push(0);
 const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0;cw.length<data;p^=1)cw.push(p?17:236);
 // Reed-Solomon sobre GF(256)
 const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>>7)*285;z^=(b>>>i&1)*a}return z},gen=Array(ecl).fill(0);gen[ecl-1]=1;for(let i=0,r=1;i<ecl;i++,r=mul(r,2))for(let j=0;j<ecl;j++){gen[j]=mul(gen[j],r);if(j+1<ecl)gen[j]^=gen[j+1]}
 const size=data/blocks,bl=Array.from({length:blocks},(_,i)=>cw.slice(i*size,(i+1)*size)),ec=bl.map(b=>{const r=Array(ecl).fill(0);for(const x of b){const f=x^r.shift();r.push(0);gen.forEach((g,i)=>r[i]^=mul(g,f))}return r});
 const all=[];for(let i=0;i<size;i++)bl.forEach(b=>all.push(b[i]));for(let i=0;i<ecl;i++)ec.forEach(b=>all.push(b[i]));
 const m=Array.from({length:n},()=>Array(n).fill(false)),fix=Array.from({length:n},()=>Array(n).fill(false)),set=(x,y,d)=>{if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=!!d;fix[y][x]=true}};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const[cx,cy]of[[3,3],[n-4,3],[3,n-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4)}
 const al=v===1?[]:v<7?[6,n-7]:[6,(n-1)/2,n-7];al.forEach((cy,i)=>al.forEach((cx,j)=>{const l=al.length-1;if(i===0&&j===0||i===0&&j===l||i===l&&j===0)return;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(cx+x,cy+y,Math.max(Math.abs(x),Math.abs(y))!==1)}));
 const format=k=>{const d=1<<3|k;let r=d;for(let i=0;i<10;i++)r=r<<1^(r>>>9)*0x537;const b=(d<<10|r)^0x5412,g=i=>b>>>i&1;for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,1)};
 format(0);if(v>=7){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>>11)*0x1f25;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);set(a,c,b>>>i&1);set(c,a,b>>>i&1)}}
 let k=0;for(let r=n-1;r>=1;r-=2){if(r===6)r=5;for(let q=0;q<n;q++)for(let j=0;j<2;j++){const x=r-j,y=(r+1&2)===0?n-1-q:q;if(!fix[y][x]&&k<all.length*8){m[y][x]=!!(all[k>>>3]>>>7-(k&7)&1);k++}}}
 const M=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2],mask=f=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fix[y][x]&&!f(x,y))m[y][x]=!m[y][x]};
 // se elige la máscara con menos manchas grandes
 const score=()=>{let s=0;for(let a=0;a<n;a++)for(const g of[i=>m[a][i],i=>m[i][a]]){let run=1;for(let i=1;i<=n;i++)if(i<n&&g(i)===g(i-1))run++;else{if(run>=5)s+=run-2;run=1}}for(let y=1;y<n;y++)for(let x=1;x<n;x++)if(m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])s+=3;return s};
 let best=0,low=1/0;M.forEach((f,i)=>{format(i);mask(f);const s=score();if(s<low){low=s;best=i}mask(f)});format(best);mask(M[best]);return m};
