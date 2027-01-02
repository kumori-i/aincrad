import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {heldBodyPose} from './held-handling-presentation.mjs';
let checks=0;const ok=(x,k)=>{a.ok(x,k);checks++},eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),inc=(o,k)=>o[k]=(o[k]??0)+1,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),out=[];
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted','expressionWitnesses','locationFrames','recessFrames'];
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site,b.site);eq(d.plannedSeconds,900);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const cut=Math.round(d.plannedSeconds*60),prefix={};
 for(const k of fields){const p=x=>x[k].filter(y=>y.t<=cut&&(k!=='contacts'||y.endTick<=cut));eq(p(d),p(b),'native prefix '+k);prefix[k]=hash(p(d));}
 const rows=new Map();for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 const episodes=[...rows.values()].flatMap(x=>{const r=x.find(z=>z.row.kind==='request'),v=x.find(z=>z.row.kind==='dispatch-return'),end=x.find(z=>['completion','censored'].includes(z.row.kind));if(!r||!v?.row.admitted||v.row.threw||!['sample','pull','strike','inspect_object','release'].includes(v.row.normalizedRequest?.type))return [];return [{actor:r.actorId,start:r.t,end:end?.t??cut+1,token:r.row.token,action:v.row.normalizedRequest,completion:end?.row??null}];});
 const frames=new Map(d.frames.map(f=>[JSON.stringify([f.actor,f.t]),f])),ownSamples=new Map(d.heldHandlingFrames.map(f=>[JSON.stringify([f.actor,f.t]),f]));
 const count={},visible=[];
 for(const f of d.heldHandlingFrames){
  const old=frames.get(JSON.stringify([f.actor,f.t]));ok(old);eq(f.scene,old.scene);eq(f.epoch,old.epoch);
  for(const side of ['own','peer']){
   const z=f[side];if(z.visibility!=='handling')continue;
   const actor=side==='own'?f.actor:old.peer?.id;ok(actor);eq(Object.keys(z),['visibility','geometry','item']);eq(Object.keys(z.item),['id','appearance','position']);eq(Object.keys(z.item.appearance),['shape','color','texture']);eq(z.item.position,z.geometry.hands[0]);
   const c=episodes.filter(e=>e.actor===actor&&e.start<f.t&&f.t<e.end&&e.action.targetId===z.item.id);eq(c.length,1,'actual admitted paid episode');eq(c[0].token.epoch,ownSamples.get(JSON.stringify([actor,f.t])).epoch);
   if(side==='peer'){ok(old.peer);const o=ownSamples.get(JSON.stringify([actor,f.t]));ok(o&&o.own.visibility==='handling');eq(z,o.own);}
   inc(count,side+'-visible-frames');inc(count,side+'-'+c[0].action.type);visible.push({t:f.t,observer:f.actor,actor,side,item:z.item.id,episode:c[0].token,kind:c[0].action.type});
  }
 }
 const coverage=[];
 for(const s of d.metabolicReceipts){
  if(s.request.type!=='sample'||!s.receipt.result.ok||s.receipt.result.code!=='SWALLOWED')continue;
  const ep=episodes.find(e=>same(e.token,s.receipt.token));ok(ep);const observer=d.final.find(x=>x.id!==s.actor).id,old=d.frames.filter(f=>f.actor===observer&&f.t>=ep.start&&f.t<s.t&&f.peer?.id===s.actor),
   oldGrip=old.some(f=>f.grips?.some(y=>y.visibility==='occupied'&&y.body?.id===s.request.targetId)),oldObject=old.some(f=>f.objects.some(y=>y.id===s.request.targetId)),
   v=visible.filter(x=>x.actor===s.actor&&x.observer===observer&&x.side==='peer'&&same(x.episode,s.receipt.token)),own=visible.filter(x=>x.actor===s.actor&&x.side==='own'&&same(x.episode,s.receipt.token)),
   witness=d.expressionWitnesses.some(w=>w.t===s.t&&w.actor===observer&&w.peer===s.actor&&w.sourceTarget===s.request.targetId);
  inc(count,'paid-sample');if(witness)inc(count,'endpoint-witness');if(oldGrip||oldObject)inc(count,'old-explicit-source');if(v.length)inc(count,'new-explicit-source');if(witness&&!oldGrip&&!oldObject)inc(count,'witness-missing-old-source');if(witness&&!oldGrip&&!oldObject&&v.length)inc(count,'witness-recovered-current-projection');if(!witness&&v.length)inc(count,'seen-handling-no-endpoint');if(own.length)inc(count,'own-visible-sample');
  coverage.push({actor:s.actor,observer,source:s.request.targetId,token:s.receipt.token,begin:ep.start,end:s.t,oldExplicit:oldGrip||oldObject,endpointWitness:witness,newPeerFrames:v.length,newOwnFrames:own.length});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,prefix,count,coverage});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,count:x.count}))}));
