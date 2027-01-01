import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeAdmission,attestAdmission} from './native-admission-port.mjs';import {admissionOpportunity} from './admission-opportunity.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1;
const result={checks:0,sites:[]};
for(let i=0;i<4;i++){
 const j=read('../native-integrated-genome/fresh/fresh-unified-shadow-'+i+'.json'),rows=new Map(),models=new Map(),counts={},gates=[],pmap=new Map(j.proposals.map(p=>[p.actor+':'+p.t,p])),agency=new Set(j.agencyOffers.map(p=>p.actor+':'+p.t));
 for(const x of j.rows){const k=x.actorId+':'+x.t;if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x.row);}
 for(const [k,m] of j.menus.entries()){
  const actor=m.view.actor,t=m.t,key=actor+':'+t,b=j.menuBodies[k],rs=rows.get(key)??[],token=rs.find(r=>r.kind==='request')?.token;
  a.equal(b.actor,actor);a.equal(b.t,t);result.checks+=2;
  if(!token){inc(counts,'no-own-request');continue;}
  const sc={actor,session:token.session,epoch:m.view.epoch,scene:m.view.scene};
  if(!models.has(actor))models.set(actor,createNativeAdmission(sc));const mdl=models.get(actor);
  const entry={...m,body:b.body,lifecycle:b.lifecycle},attempts=j.decisions.filter(d=>d.actor===actor&&d.epoch===sc.epoch&&d.t<t);
  const observed=attestAdmission(sc,entry,rs),p=admissionOpportunity(entry,sc,mdl,attempts);
  inc(counts,'menu:'+p.reason);
  if(observed){inc(counts,'owned:'+observed.effect);inc(counts,'motor:'+observed.motor+':'+observed.effect);if(observed.effect==='no-work-refused')inc(counts,'offline-code:'+rs.find(r=>r.kind==='completion'&&r.token.sequence===observed.sequence)?.result.code);}
  if(p.reason==='eligible'){
   const occupied=pmap.get(key)||agency.has(key);inc(counts,occupied?'existing-genome-proposal':'eligible-unoccupied');
   if(!occupied)gates.push({i,t,actor,base:m.actual,offer:p.choice.action,proposal:p,ordinaryAdmission:observed?.effect??'unknown'});
  }
  const accepted=mdl.receive(entry,rs);a.deepEqual(accepted,observed);result.checks++;
 }
 result.sites.push({i,counts,gates});for(const m of models.values())m.close();
}
fs.writeFileSync('admission-audit-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks:result.checks,sites:result.sites.map(s=>({...s,gates:s.gates.map(g=>({t:g.t,actor:g.actor,base:g.base,offer:g.offer,ordinaryAdmission:g.ordinaryAdmission}))}))},null,2));
