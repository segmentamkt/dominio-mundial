// Lista de todo lo que dice el juego: nombres de los tres mapas, números y frases. Uso: node tools/voces.mjs > tools/voces.json
for(const m of['clasico','mundial','paises'])await import(`../www/map-${m}.js`);
const names=[...new Set(Object.values(MAPS).flatMap(m=>m.terr.map(t=>t.n)))];
// Cómo se lee lo que está abreviado en el tablero.
const read=t=>t.replace(/^EE\. UU\./,'Estados Unidos').replace(/^R\. D\./,'República Democrática').replace(/^Rep\./,'República').replace('y Gran.','y las Granadinas').replace('Gran Bretaña','Gran Bretaña');
const phrases=['Tienes','tropas nuevas','tropas para colocar','Tienes tropas nuevas','Tu turno','comienza a atacar','Moviliza tus tropas para fortificar','Territorio conquistado','Moviliza tus tropas','Te han conquistado','ataca a','no tiene tropas para atacar','Retirada','Quedan diez segundos','Empate','gana la partida','ganan la partida','queda eliminado','y','Voces activadas','Jugador rojo','Jugador amarillo','Jugador verde','Jugador azul','Jugador morado','Jugador blanco'];
console.log(JSON.stringify(Object.fromEntries([...phrases,...names,...Array.from({length:120},(_,i)=>String(i+1))].map(t=>[t,read(t)])),null,0));
