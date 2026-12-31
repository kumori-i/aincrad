import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './native-prediction-port.mjs';import {attentionOpportunity as progressOpportunity} from "./curiosity-attention.mjs";
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
const inputs=[...read('extended-panel.json').map((site,i)=>({site,i,cohort:'calibration',path:'extended-shadow-'+i+'.json'})),...read('fresh-panel.json').map((site,i)=>({site,i,cohort:'fresh',path:'fresh-intent-withheld-'+i+'.json'}))],runs=[];let checks=0;
for(const {site,i,cohort,path} of inputs){
 if(!fs.existsSync(path)){runs.push({i,cohort,status:'not-yet-run'});continue}
 const j=read(path);a.deepEqual(j.site,site);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);checks+=3;
 const contacts=j.contacts.slice().sort((a,b)=>a.endTick-b.endTick),models=new Map(),scopes=new Map(),offers=[],stats={};let ci=0;
 for(const [n,m] of j.menus.entries()){
  const b=j.menuBodies[n];a.equal(b.t,m.t);a.equal(b.actor,m.view.actor);
  while(ci<contacts.length&&contacts[ci].endTick<m.t){
   const c=contacts[ci++],t=c.completion.token,key=JSON.stringify([t.actor,t.session,t.epoch]);
   if(!models.has(key))models.set(key,createGeneralSpecificPredictor(t.actor,t.session,t.epoch,outcomes,attest));
   scopes.set(t.actor,{actor:t.actor,session:t.session,epoch:t.epoch,key});
   if(models.get(key).receive(c))inc(stats,'accepted');
  }
  if(!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0){inc(stats,'unmatched-or-prior-choice');continue}
  inc(stats,'menus');const s=scopes.get(m.view.actor),model=s&&models.get(s.key),scope=s?{actor:s.actor,session:s.session,epoch:s.epoch}:null;
  const history=j.decisions.filter(d=>d.actor===m.view.actor&&d.epoch===m.view.epoch&&d.t<m.t).slice(-512);
  const entry={...m,body:b.body,lifecycle:b.lifecycle};const z=progressOpportunity(entry,model,scope,history);inc(stats,z.reason);checks++;
  if(z.reason==='eligible'){
   a(z.progress.specificCount<z.baseline.specificCount&&z.progress.gain>1.25*z.baseline.gain&&z.progress.gain>=.003);
   a([...z.progress.specific,...z.progress.other].every(r=>r.target!==z.query.target&&r.at<m.at&&r.actor===m.view.actor));checks+=2;
   const blank=createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,outcomes,attest);
   a.notEqual(progressOpportunity(entry,blank,scope,history).reason,'eligible');checks++;
   offers.push({t:m.t,at:m.at,actor:m.view.actor,body:b.body,...z});
  }
 }
 runs.push({i,cohort,status:'audited',inputHash:hash({contacts:j.contacts,menus:j.menus,decisions:j.decisions}),stats,offers});
}
const compact={checks,runs,gateSites:runs.filter(r=>r.offers?.length).length,gates:runs.reduce((n,r)=>n+(r.offers?.length??0),0)};fs.writeFileSync('curiosity-attention-audit.json',JSON.stringify(compact,null,2)+'\n');
console.log(JSON.stringify({checks,gates:compact.gates,gateSites:compact.gateSites,runs:runs.map(r=>({i:r.i,cohort:r.cohort,status:r.status,stats:r.stats,offers:r.offers?.length,first:r.offers?.[0]?{t:r.offers[0].t,actor:r.offers[0].actor,base:r.offers[0].base.action,choice:r.offers[0].choice.action,gain:r.offers[0].progress.gain,baseGain:r.offers[0].baseline.gain,specific:r.offers[0].progress.specificCount,baseSpecific:r.offers[0].baseline.specificCount}:null}))},null,2));
