import a from 'node:assert/strict';import fs from 'node:fs';import {createOzarkWorldGeometry as before} from '../native-body-live/source/src/ozark-world-geometry.js';import {createOzarkWorldGeometry as after} from './source/src/ozark-world-geometry.js';
const old=before(),nu=after(),bounds=old.bounds;let compared=0,crashes=[];
a.deepEqual(old.bounds,nu.bounds);a.deepEqual(old.profile,nu.profile);
const panel=JSON.parse(fs.readFileSync('fresh-panel.json'));for(const site of panel)for(const id of ['mira','aster']){const p=site[id];a.equal(old.canOccupy(p.x,p.y),nu.canOccupy(p.x,p.y));a.deepEqual(old.classify(p.x,p.y),nu.classify(p.x,p.y));a.deepEqual(old.observe(p),nu.observe(p));compared++;}
for(const x of [-18599,-18595,-18590,-18799,-18795,-18790,18599,18595,18590,18799,18795,18790])for(let y=-13000;y<=13000;y+=160){
 const p={x,y};if(!old.canOccupy(x,y))continue;a.equal(old.canOccupy(x,y),nu.canOccupy(x,y));a.deepEqual(old.classify(x,y),nu.classify(x,y));
 try{const seen=old.observe(p);const fixed=nu.observe(p);a.equal(seen.ground,fixed.ground);a.equal(seen.habitat,fixed.habitat);a.equal(seen.currentCue,fixed.currentCue);a(fixed.nearby.every(c=>seen.nearby.some(o=>JSON.stringify(o)===JSON.stringify(c))));compared++;}
 catch(e){if(!(e instanceof RangeError)||!e.message.includes('sample-center bounds'))throw e;const fixed=nu.observe(p);crashes.push({point:p,originalError:e.message,fixed});}
 if(crashes.length>=12)break;
}
a(crashes.length>0);
for(const p of [{x:bounds.minX-1,y:0},{x:bounds.maxX+1,y:0},{x:0,y:bounds.minY-1},{x:0,y:bounds.maxY+1}]){
 a.equal(old.classify(p.x,p.y).walkable,false);a.equal(nu.classify(p.x,p.y).walkable,false);a.equal(old.canOccupy(p.x,p.y),false);a.equal(nu.canOccupy(p.x,p.y),false);a.throws(()=>old.observe(p),RangeError);a.throws(()=>nu.observe(p),RangeError);
}
fs.writeFileSync('edge-guards-results.json',JSON.stringify({compared,crashCount:crashes.length,crashes},null,2)+'\n');console.log(JSON.stringify({compared,crashCount:crashes.length,first:crashes[0]},null,2));
