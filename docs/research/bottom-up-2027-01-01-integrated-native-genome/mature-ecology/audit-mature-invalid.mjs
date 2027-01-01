import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {ECOLOGY_SPECIES as SPECIES} from './source/src/ecology-config.js';import {validateOzarkEcology} from './source/src/ozark-ecology.js';
const r=JSON.parse(gunzipSync(fs.readFileSync('mature-checkpoint-14400.json.gz'))),e=r.env.ecology,g=createOzarkWorldGeometry(),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
a.equal(r.environmentHash,hash(r.env));a.equal(e.elapsed,14400);
const invalid=[];
for(const [group,objects] of Object.entries({plants:e.plants,animals:e.animals,materials:e.materials}))for(const o of objects){
 const match=/^object:([1-9][0-9]{0,8})$/.exec(o.id),radius=o.species?SPECIES[o.species]?.radius:10,classification=g.classify(o.position?.x,o.position?.y,radius),occupiable=g.canOccupy(o.position?.x,o.position?.y,radius);
 const reason=!match||Number(match[1])>=e.nextId||o.scene!=='valley'?'identity':!radius?'radius':(['material','carcass','fish_specimen'].includes(o.kind)?!occupiable:o.species?!classification.walkable:classification.reason!=='dry-ground')?'position':null;
 if(reason)invalid.push({group,id:o.id,kind:o.kind??null,species:o.species??null,position:o.position,radius,classification,occupiable,reason,createdAt:o.createdAt??null,fishOrigin:o.fishOrigin??null});
}
let validation=null;try{validateOzarkEcology(e,g,{seed:74198,elapsed:14400,finiteAquatic:true});}catch(err){validation=err.message;}
a.equal(validation,'Protected Ozark ecology: invalid object position');a.ok(invalid.length);a.equal(r.environmentHash,hash(r.env));const result={seed:74198,elapsed:14400,environmentHash:r.environmentHash,ecologyDigest:hash(e),validation,invalid,counts:{plants:e.plants.length,animals:e.animals.length,materials:e.materials.length},lastCheckpoint:r.checkpoints.at(-1)};
fs.writeFileSync('mature-invalid-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
