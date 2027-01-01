// Individual tracking of one's own witnessed physical successor. Sampled
// presence is not continuous visibility; unknown is distinct from disappearance.
export const OUTPUT_CONTINUITY_RULES=Object.freeze({outputs:64,segments:128});
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),
 str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,time=x=>Number.isFinite(x)&&x>=0;
export function createOwnOutputContinuity(scope,attestOrigin,attestSample){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!int(scope.epoch)||typeof attestOrigin!=='function'||typeof attestSample!=='function')throw new TypeError('invalid continuity scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let records=new Map(),event=0,lastTick=-1,closed=false;
 function originate(evidence){
  if(closed)return null;const o=attestOrigin(s.actor,evidence);
  if(!same(s,o)||!['source','output','sourceCue','outputCue','motor'].every(k=>str(o[k]))||o.output===o.source||o.outputState!=='loose'||!int(o.event)||o.event<=event||!time(o.at)||!time(o.started)||o.at<=o.started||!(o.paid>0&&o.paid<=o.at-o.started+1e-8)||records.has(o.output))return null;
  const row={...s,origin:structuredClone(o),samples:0,lastTick:null,lastStatus:null,segments:[],unknownSamples:0,heldSamples:0,visibleSamples:0};
  records.set(o.output,row);event=o.event;if(records.size>OUTPUT_CONTINUITY_RULES.outputs)records.delete(records.keys().next().value);return structuredClone(row.origin);
 }
 function observe(evidence){
  if(closed)return null;const batch=attestSample(s.actor,evidence);
  if(!same(s,batch)||!int(batch.t)||batch.t<=lastTick||!time(batch.at)||typeof batch.awake!=='boolean'||!Array.isArray(batch.rows)||batch.rows.length!==records.size)return null;
  const seen=new Set();
  for(const x of batch.rows){
   const row=records.get(x?.output);
   if(!row||seen.has(x.output)||batch.at<row.origin.at||!['visible','held','unknown'].includes(x.status)||!batch.awake&&x.status!=='unknown'||
     x.status==='visible'&&(!str(x.cue)||!x.position||!Number.isFinite(x.position.x)||!Number.isFinite(x.position.y))||
     x.status!=='visible'&&(x.position!==undefined||x.cue!==undefined))return null;
   seen.add(x.output);
  }
  const changes=[];
  for(const x of batch.rows){
   const row=records.get(x.output),value=x.status,prev=row.segments.at(-1);
   if(row.lastStatus!==value||!prev){const segment={status:value,first:batch.t,last:batch.t,samples:1};if(value==='visible'){segment.firstPosition=structuredClone(x.position);segment.firstCue=x.cue;}
    row.segments.push(segment);if(row.segments.length>OUTPUT_CONTINUITY_RULES.segments)row.segments.shift();changes.push({output:x.output,previous:row.lastStatus,status:value,t:batch.t,at:batch.at});
   }else{prev.last=batch.t;prev.samples++;}
   row.samples++;row.lastTick=batch.t;row.lastStatus=value;row[value+'Samples']++;
  }
  lastTick=batch.t;return changes;
 }
 function query(q){
  if(closed||!same(s,q)||!str(q.output)||!int(q.t)||q.t<=lastTick)return null;
  const r=records.get(q.output);if(!r||r.lastTick===null||r.lastTick>=q.t)return null;
  return {output:q.output,lastStatus:r.lastStatus,lastTick:r.lastTick,samples:r.samples,unknown:r.unknownSamples,observedVisible:r.visibleSamples,observedHeld:r.heldSamples,continuityGuaranteed:false};
 }
 return Object.freeze({originate,observe,query,inspect:()=>structuredClone([...records.values()]),ids:()=>[...records.keys()],close(){closed=true;records.clear();}});
}
