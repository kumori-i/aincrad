import fs from 'node:fs';import a from 'node:assert/strict';import {bodyAllows,distance} from './peer-cue.mjs';import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
const read=p=>JSON.parse(fs.readFileSync(p)),geometry=createOzarkWorldGeometry(),cutoff=57600,inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,move=new Set(['move','swim','climb']);let checks=0;const modes=[];
for(const mode of ['unified-active','unified-shadow']){
 const path='unified-'+mode+'-0.json';if(!fs.existsSync(path)){modes.push({mode,status:'pending'});continue}
 const j=read(path);a.equal(j.seconds,1920);a.equal(j.menus.length,j.menuBodies.length);checks+=2;
 const stats={};
 for(const [i,m] of j.menus.entries()){
  const b=j.menuBodies[i];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);checks+=2;if(m.t<=cutoff)continue;
  const k=bodyAllows(b.body,b.lifecycle)?'allowed':'blocked';inc(stats,k);
  inc(stats,'body:'+b.body.thirst+'/'+b.body.energy);
  const motion=m.trace.choices.filter(c=>move.has(c.action.type));inc(stats,k+(motion.length?':with-motion-alternative':':without-motion-alternative'));inc(stats,k+':chosen:'+m.actual.type);
  inc(stats,'motion-candidates',motion.length);
 }
 const individuals=[];
 for(const actor of ['mira','aster']){
  const samples=j.bodySamples.filter(b=>b.actor===actor&&b.t>=cutoff),before=samples[0],after=samples.at(-1);
  const locomotion=j.decisions.filter(d=>d.actor===actor&&d.t>cutoff&&move.has(d.action.type));
  const lastBefore=j.rows.filter(r=>r.actorId===actor&&r.t<=cutoff&&r.row.kind==='completion'&&move.has(r.row.request?.type)).at(-1);
  const environmentalDisplacement=lastBefore&&locomotion.length===0?distance(lastBefore.row.end.position,after.position):null;
  // Offline physical geometry diagnosis only. These classifications are never given to a learner.
  const geometryAt=geometry.classify(after.position.x,after.position.y),localDry=[];
  for(let i=0;i<16;i++){const ang=i*Math.PI/8,p={x:after.position.x+30*Math.cos(ang),y:after.position.y+30*Math.sin(ang)},c=geometry.classify(p.x,p.y);if(c.reason==='dry-ground')localDry.push(i);}
  individuals.push({actor,sampleCount:samples.length,start:before.position,end:after.position,maxDisplacementAfter960:Math.max(...samples.map(b=>distance(before.position,b.position))),locomotion:locomotion.length,lastLocomotionBefore960:lastBefore?{t:lastBefore.t,code:lastBefore.row.result.code,position:lastBefore.row.end.position}:null,environmentalDisplacementFromLastLocomotion:environmentalDisplacement,finalGround:geometryAt.reason,finalCurrent:geometryAt.currentCue,nearbyDryGeometryDirectionsAt30px:localDry.length,finalBody:after.body});
 }
 modes.push({mode,status:'complete',stats,individuals});
}
const r={checks,modes};fs.writeFileSync('long-opportunity-results.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
