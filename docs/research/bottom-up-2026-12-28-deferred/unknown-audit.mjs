import fs from 'node:fs';
import a from 'node:assert/strict';
import {extractSegments} from './motion-segments.mjs';
import {ownMotionProof} from './own-motion-proof.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),sites=[];
for(const i of read('panel.json').keys()){
 const j=read('shadow-'+i+'.json'),rows=[],cues=[];
 for(const h of j.hypotheses){
  const q=h.q,p=h.prediction;
  // A visible consequence with complete motion but no own motor class match.
  if(!h.segment||p.label!==null||p.reason!=='insufficient-own-classes'||j.accepted.some(r=>r.actor===q.observer&&r.cue===q.appearance&&r.at<=q.at))continue;
  const ownSegments=extractSegments(j.frames.filter(f=>f.actor===q.observer),'ownMotor').segments;
  const own=ownSegments.flatMap(s=>j.contacts.filter(c=>c.actorId===q.observer).map(c=>ownMotionProof(s,c)).filter(Boolean));
  const firstOwn=j.accepted.find(r=>r.actor===q.observer&&r.cue===q.appearance&&r.at>q.at);
  // No semantic guess, no peer receipt, no forced target. Only screen optional
  // native same-target feasible near-ties for a motor not yet done by observer.
  const menus=j.menus.map((m,k)=>({...m,...j.menuBodies[k]})).filter(m=>m.view.actor===q.observer&&m.view.epoch===q.epoch&&m.view.scene===q.scene&&m.t>q.t&&m.t-q.t<=3600&&(!firstOwn||m.at<firstOwn.at));
  const stats={t:q.t,actor:q.observer,source:q.source,cue:q.appearance,firstOwnAt:firstOwn?.at??null,menus:menus.length};
  for(const m of menus){
   if(!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0)continue;
   const known=new Set(own.filter(s=>s.end<m.t&&s.epoch===m.view.epoch&&s.scene===m.view.scene).map(s=>s.command));
   const base=m.trace.choices[0],targets=m.view.objects.filter(o=>o.id!==q.source&&o.scene===m.view.scene&&o.motion==='still'&&o.count>0&&cue(o)===q.appearance&&!m.tried.includes(o.id));
   for(const o of targets){
    const left=distance(m.view.position,o.position);
    const options=m.trace.choices.flatMap((c,index)=>left<=80&&c.action.targetId===o.id&&['pull','strike','grasp'].includes(c.action.type)&&!known.has(c.action.type)?[{index,verb:c.action.type,gap:base.score-c.score}]:[]);
    const choices=options.filter(x=>x.index!==0&&x.index!==m.trace.sequence&&x.index!==m.trace.freeHand&&x.gap>0&&x.gap<1.5&&base.action.targetId===o.id);
    const eligible=bodyAllows(m.body,m.lifecycle)&&m.trace.sequence!==0&&m.trace.freeHand!==0&&choices.length>0;
    rows.push({t:m.t,at:m.at,actor:q.observer,source:q.source,target:o.id,left,known:[...known].sort(),base:base.action,options,eligible});
   }
  }
  cues.push(stats);
 }
 sites.push({i,cues,rows});
 console.log(i,'unknown cues',cues.length,'rows',rows.length,'eligible',rows.filter(r=>r.eligible).length);
}
const summary={sites,totalCues:sites.reduce((a,x)=>a+x.cues.length,0),totalRows:sites.reduce((a,x)=>a+x.rows.length,0),eligibleRows:sites.reduce((a,x)=>a+x.rows.filter(r=>r.eligible).length,0)};
fs.writeFileSync('unknown-summary.json',JSON.stringify(summary,null,2)+'\n');
console.log(summary);
