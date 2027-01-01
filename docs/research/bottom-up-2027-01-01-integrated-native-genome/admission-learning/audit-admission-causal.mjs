import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createNativeAdmission} from './native-admission-port.mjs';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
const audit=read('admission-audit-results.json'),g=audit.sites.flatMap(s=>s.gates)[0];
const s=read('../native-integrated-genome/fresh/fresh-unified-shadow-1.json'),j=read('fresh/fresh-admission-active-1.json'),w=read('fresh/fresh-admission-withheld-1.json');let checks=0;
a.equal(g.i,1);a.equal(g.t,16546);a.equal(g.ordinaryAdmission,'no-work-refused');checks+=3;
for(const r of [j,w]){a.equal(r.seconds,420);a.deepEqual(r.site,s.site);a.equal(r.proofDiagnostics.length,0);checks+=3;}
const {actor,t}=g,cutoff=420*60,active=j.proposals.filter(p=>p.selected===p.proposal.index);a(active.length>0);a(active.every(p=>p.proposal.kind==='admission-reuse'));const p=active[0];
a.equal(p.actor,actor);a.equal(p.t,t);a.deepEqual(p.actual,g.offer);a.deepEqual(p.base.action,g.base);const {kind,assemblyModule,...pp}=p.proposal;a.deepEqual(pp,g.proposal);a.equal(w.proposals.filter(p=>p.selected===p.proposal.index).length,0);checks+=8;
const prefix={},tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses']){
 const earlier=s[f].filter(x=>tick(x)<t);a.deepEqual(j[f].filter(x=>tick(x)<t),earlier,f+' active prefix');a.deepEqual(w[f].filter(x=>tick(x)<t),earlier,f+' withheld prefix');
 const full=s[f].filter(x=>tick(x)<=cutoff);a.deepEqual(w[f],full,f+' full withheld');checks+=3;prefix[f]=hash(earlier);
}
const priorApp=s.appraisalEvents.filter(x=>x.at<p.at);a.deepEqual(j.appraisalEvents.filter(x=>x.at<p.at),priorApp);a.deepEqual(w.appraisalEvents,s.appraisalEvents.filter(x=>x.at<=420+1e-8));checks+=2;
a.deepEqual(w.proposals.filter(x=>x.proposal.kind!=='admission-reuse'),s.proposals.filter(x=>x.t<=cutoff));checks++;
// Reconstruct all observed admission records from the original trace, using
// only earlier menus and canonical receipts, and compare the live streams.
const rs=new Map(),mdl=new Map(),expected=[];
for(const z of s.rows){if(z.t>cutoff)continue;const k=z.actorId+':'+z.t;if(!rs.has(k))rs.set(k,[]);rs.get(k).push(z.row);}
for(const [k,m] of s.menus.entries()){
 if(m.t>cutoff)continue;const actor=m.view.actor,rows=rs.get(actor+':'+m.t)??[],token=rows.find(x=>x.kind==='request')?.token,b=s.menuBodies[k];if(!token)continue;
 if(!mdl.has(actor))mdl.set(actor,createNativeAdmission({actor,session:token.session,epoch:m.view.epoch,scene:m.view.scene}));
 const q=mdl.get(actor).receive({...m,body:b.body,lifecycle:b.lifecycle},rows);if(q)expected.push({t:m.t,...q});
}
const normalized=xs=>[...xs].sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor));
a.deepEqual(normalized(w.admissionAccepted),normalized(expected));a.deepEqual(normalized(j.admissionAccepted.filter(x=>x.t<t)),normalized(expected.filter(x=>x.t<t)));checks+=2;for(const m of mdl.values())m.close();
function result(r,action){
 const receipt=r.admissionAccepted?.find(x=>x.actor===actor&&x.t===t);
 const rows=r.rows.filter(x=>x.actorId===actor&&x.t===t).map(x=>x.row),dispatch=rows.find(x=>x.kind==='dispatch-return'),complete=rows.find(x=>x.kind==='completion');
 const contact=r.contacts.find(c=>c.actorId===actor&&c.t===t),proof=contact&&attest(actor,contact);
 if(contact){a.deepEqual(contact.request,action);checks++;}
 return {admission:receipt?.effect??(dispatch?.admitted?'admitted':'no-work-refused'),receipt:receipt??null,dispatchCode:dispatch?.result.code,physical:proof?.effect??'unknown',paid:contact?.completion.result.durationSeconds??complete?.result.durationSeconds??0,code:contact?.completion.result.code??complete?.result.code,proof:proof??null};
}
const first={active:result(j,g.offer),withheld:result(w,g.base),ordinary:result(s,g.base)};
a.equal(first.withheld.admission,'no-work-refused');a.equal(first.ordinary.admission,'no-work-refused');checks+=2;
const firstPositive=r=>{const z=r.contacts.filter(c=>c.actorId===actor&&c.t>=t&&c.request.targetId===g.base.targetId).map(c=>({c,proof:attest(actor,c)})).find(x=>['material-detached','custody-acquired'].includes(x.proof?.effect));return z?{t:z.c.t,endTick:z.c.endTick,effect:z.proof.effect,at:z.proof.at}:null;};
const out={checks,gate:g,first,firstPositive:{active:firstPositive(j),withheld:firstPositive(w),ordinary:firstPositive(s)},prefix,activeOfferCount:active.length,learnedAdmission:{active:j.admissionStats,withheld:w.admissionStats}};
fs.writeFileSync('admission-causal-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,actor,t,first:Object.fromEntries(Object.entries(first).map(([k,v])=>[k,{admission:v.admission,physical:v.physical,paid:v.paid,code:v.code}])),firstPositive:out.firstPositive,activeOfferCount:out.activeOfferCount},null,2));
