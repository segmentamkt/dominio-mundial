import fs from 'fs';import * as t from 'topojson-client';
const w=JSON.parse(fs.readFileSync(new URL('../node_modules/world-atlas/countries-50m.json',import.meta.url)));
const g=w.objects.countries.geometries;const n=t.neighbors(g);
console.log(g.length);console.log(g.map((c,i)=>`${c.id}|${c.properties.name}|${n[i].length}`).join('\n'));
