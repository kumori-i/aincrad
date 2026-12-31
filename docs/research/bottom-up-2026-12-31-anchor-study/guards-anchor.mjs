import a from 'node:assert/strict';
import fs from 'node:fs';
import {qualifiedAnchor} from './original/anchor-diagnostic.mjs';
import {createKnownRouteIndex,knownRoute} from './original/source/src/navigation.js';
const mk=(x,y=0,walkable=true)=>({key:`${x},${y}`,x:x*80,y:y*80,walkable,terrain:'dry-ground'});
const entries=[mk(0),mk(1),mk(2),mk(30),mk(31),mk(32),mk(33),mk(30,1),mk(30,-1),mk(30,2,false)];
const cells=Object.fromEntries(entries.map(x=>[x.key,x])),from={x:2400,y:0},to={x:2480,y:0};
const q=anchor=>qualifiedAnchor(cells,from,anchor);
a.equal(q('30,0'),'30,0');a.equal(q('31,0'),'31,0');a.equal(q('32,0'),null);a.equal(q('0,0'),null);a.equal(q('30,2'),null);a.equal(q('missing'),null);a.equal(q(null),null);
a.equal(createKnownRouteIndex(cells,from,{},0,'0,0').metrics(to),null);
a.deepEqual(createKnownRouteIndex(cells,from,{},0,q('0,0')).route(to),knownRoute(cells,from,to,30,{},0,null));
a.ok(createKnownRouteIndex(cells,from,{},0,q('0,0')).metrics(to).returnedLength<=80);
for(const anchor of ['30,0','31,0',null]){
 const before=createKnownRouteIndex(cells,from,{},0,anchor).route(to);
 a.deepEqual(createKnownRouteIndex(cells,from,{},0,q(anchor)).route(to),before);
}
const blocked={'30,0>31,0':{retryAfter:60}};
a.equal(createKnownRouteIndex(cells,from,blocked,0,q('0,0')).metrics(to),null);
a.equal(createKnownRouteIndex(cells,from,{},0,q('0,0'),new Set(['30,0>31,0'])).metrics(to),null);
a.equal(createKnownRouteIndex(cells,from,{},0,q('0,0')).metrics({x:2400,y:160}),null);
const src=fs.readFileSync('consistent/source/src/discovery.js','utf8'),admission=fs.readFileSync('consistent/source/src/npc.js','utf8'),body='npc.navigationAnchor&&cells[npc.navigationAnchor]?.walkable&&distance(npc.position,tilePoint(npc.navigationAnchor))<160?npc.navigationAnchor:null';
a(src.includes('return '+body));a(admission.includes('const anchor='+body));
a.equal(src.split('discoveryRouteAnchor(npc),timeoutRouteBlocks(npc)').length-1,2);
console.log('19 stale/near/missing/unwalkable anchor, admission-qualification, preserved failed edges and local observed path guards passed');
