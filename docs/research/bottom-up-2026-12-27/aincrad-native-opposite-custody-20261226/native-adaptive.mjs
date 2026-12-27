import {createOutcomeMemory} from './native-counterevidence.mjs';
const cueOf=o=>{const a=o?.appearance;return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;};
export function createNativeAdaptive(actor,session,epoch,{cap=1.5}={}){
 const memory=createOutcomeMemory(actor,session,epoch),events=[],revisions=new Map();let q=null,count=0,closed=false;
 const end=(reason,at)=>{if(q){events.push({kind:'closed',reason,at,event:q.event});q=null;}};
 const latest=(records,cue,verb)=>records.filter(x=>x.cue===cue&&x.verb===verb).at(-1);
 const validRevision=(rec,rev)=>rec.some(x=>x.event===rev.prior&&x.kind==='change')&&rec.some(x=>x.event===rev.event&&x.kind==='unchanged')&&latest(rec,rev.cue,rev.verb)?.kind==='unchanged';
 const known=(rec,rev)=>validRevision(rec,rev)?rec.filter(x=>x.cue===rev.cue&&x.verb!==rev.verb&&x.event>rev.prior&&x.kind==='change'&&latest(rec,x.cue,x.verb)?.event===x.event):[];
 function receive(c){
  const r=memory.receive(c);if(!r.ok)return r;
  const x=r.record;count++;
  const rec=memory.inspect();
  for(const [k,v] of revisions)if(!validRevision(rec,v))revisions.delete(k);
  if(q){
   if(x.cue===q.cue&&x.kind==='change')end('observed-change',x.at);
   else{
    if(x.cue===q.cue&&x.verb!==q.verb&&!q.tried.includes(x.verb)){q.tried.push(x.verb);events.push({kind:'investigated',event:q.event,verb:x.verb,target:x.target,at:x.at});}
    if(q.tried.length>=2)end('budget',x.at);
    else if(count>=q.expires||x.at>=q.deadline)end('expiry',x.at);
   }
  }
  if(r.contradiction){
   end('new-contradiction',x.at);
   const rev={actor,session,epoch,cue:x.cue,verb:x.verb,source:x.target,event:x.event,prior:r.contradiction.priorEvent,at:x.at};revisions.set(x.cue,rev);
   const alternatives=known(rec,rev);
   if(alternatives.length){events.push({kind:'already-known-alternative',...rev,alternatives:alternatives.map(a=>a.event)});}
   else{q={...rev,expires:count+4,deadline:x.at+20,tried:[]};events.push({kind:'opened',...structuredClone(q)});}
  }
  return r;
 }
 function evaluate(scope,cs,views){
  if(closed||scope?.actor!==actor||scope.session!==session||scope.epoch!==epoch||!Number.isFinite(scope.elapsed)||!Array.isArray(cs)||!cs.length||!Array.isArray(views)||cs.some(c=>!Number.isFinite(c.score)||!c.action))return {proposal:null,reason:'invalid-scope-or-menu'};
  const rec=memory.inspect(),ordered=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score),base=ordered[0];
  const applicable=[...revisions.values()].filter(v=>v.at<scope.elapsed&&validRevision(rec,v));
  if(!applicable.length)return {proposal:null,reason:'no-revision'};
  const visible=id=>views.find(o=>o.id===id&&o.scene===scope.scene&&o.count>0);
  const supported=(c)=>{const o=visible(c.action.targetId),rev=applicable.find(v=>v.cue===cueOf(o));if(!rev)return null;const x=known(rec,rev).find(x=>x.verb===c.action.type&&x.at<scope.elapsed);return x?{x,rev,o}:null;};
  // Known positive alternatives outrank exploration, but never interrupt an
  // already supported native selection or invent an absent physical option.
  if(supported(base))return {proposal:null,reason:'native-already-supported'};
  const alternatives=ordered.map(c=>({c,s:supported(c)})).filter(x=>x.s);
  const distinct=alternatives.filter(({s})=>s.x.target!==s.o.id);
  const eligible=distinct.find(({c})=>base.score-c.score>0&&base.score-c.score<cap);
  if(eligible){const {c,s}=eligible;return {proposal:structuredClone({base,candidate:c,gap:base.score-c.score,question:s.rev,evidence:s.x,kind:'known-reuse'}),reason:'known-reuse'};}
  if(applicable.some(rev=>known(rec,rev).length)){
   // If no supported alternative is currently feasible, leave native action
   // alone. No need to treat this cue as unexplored merely because it is absent.
   const reason=distinct.length?'known-score-gap':alternatives.length?'known-same-source':'known-no-offered-alternative';
   // A genuine unrelated unsolved cue can still be investigated.
   if(!q||known(rec,q).length)return {proposal:null,reason};
  }
  if(!q||scope.elapsed<=q.at||scope.elapsed>=q.deadline||count>=q.expires||!validRevision(rec,q)||known(rec,q).length)return {proposal:null,reason:'no-open-question'};
  const alternate=c=>{const o=visible(c.action.targetId);return o&&cueOf(o)===q.cue&&c.action.type!==q.verb&&!q.tried.includes(c.action.type)&&base.score-c.score<cap;};
  const best=ordered.find(alternate);if(!best||best.index===base.index)return {proposal:null,reason:best?'native-already-explores':'no-curiosity-alternative'};
  const gap=base.score-best.score;if(!(gap>0&&gap<cap))return {proposal:null,reason:'curiosity-score-gap'};
  return {proposal:structuredClone({base,candidate:best,gap,question:q,kind:'curiosity'}),reason:'curiosity'};
 }
 return Object.freeze({receive,evaluate,rank:(...args)=>evaluate(...args).proposal,inspect:()=>({records:memory.inspect(),revisions:structuredClone([...revisions.values()]),question:structuredClone(q),events:structuredClone(events),count}),close(){closed=true;memory.close();revisions.clear();q=null;}});
}
