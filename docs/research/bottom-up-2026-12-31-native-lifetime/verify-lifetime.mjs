import fs from 'node:fs';import a from 'node:assert/strict';
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {verifyMove} from './route-proof.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),increment=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=read('panel.json'),summary=[];
for(let i=0;i<panel.length;i++){
 const arms={};
 for(const mode of ['active','shadow','peer-withheld']){
  const j=read('long-'+mode+'-'+i+'.json');a.deepEqual(j.site,panel[i]);a.equal(j.seconds,480);a.equal(j.proofDiagnostics.length,0);
  const own={};for(const [actor,contacts] of Object.entries(Object.groupBy(j.contacts,c=>c.actorId)))own[actor]=contacts.slice().sort((a,b)=>a.completion.token.sequence-b.completion.token.sequence);
  const rebuild=(actor,session,epoch,seq,at,t)=>{
   const model=createGeneralSpecificPredictor(actor,session,epoch,outcomes,attest);
   for(const c of own[actor]??[])if(c.completion.token.session===session&&c.completion.token.epoch===epoch&&c.completion.token.sequence<seq&&c.endTick<=t&&c.end.elapsed<at)model.receive(c);
   return model;
  };
  const forecasts={count:0,scored:0,unknown:0,logLoss:{hierarchical:0,motor:0,cueMotor:0,uniform:0},firstHalf:{scored:0,hierarchical:0,motor:0},secondHalf:{scored:0,hierarchical:0,motor:0}};
  for(const f of j.forecasts){
   const q=f.query;a.equal(q.actor,f.actorId);const model=rebuild(q.actor,q.session,q.epoch,q.sequence,q.at,f.t);a.deepEqual(f.prediction,model.predict(q));forecasts.count++;
   const match=own[q.actor].find(c=>same(c.completion.token,f.token)),r=match&&attest(q.actor,match);
   if(!r){forecasts.unknown++;continue;}
   const k=outcomes.indexOf(r.effect);a(k>=0);forecasts.scored++;
   const half=f.t<=14400?forecasts.firstHalf:forecasts.secondHalf;half.scored++;
   for(const name of Object.keys(forecasts.logLoss)){const loss=-Math.log(f.prediction[name].probabilities[k]);forecasts.logLoss[name]+=loss;if(name==='hierarchical'||name==='motor')half[name]+=loss;}
  }
  for(const name of Object.keys(forecasts.logLoss))forecasts.logLoss[name]/=forecasts.scored||1;
  for(const half of [forecasts.firstHalf,forecasts.secondHalf])for(const k of ['hierarchical','motor'])half[k]/=half.scored||1;
  const mechanisms={},interventions=[],contactCounts={},distinct={},beforeOwnPeer={certified:0,unverified:0,all:0};
  for(const p of j.proposals){
   const z=p.proposal,model=rebuild(p.actor,p.scope.session,p.epoch,Infinity,p.at,p.t);
   a.deepEqual(p.prior,model.inspect());a(p.actualMatch&&p.need==='understanding'&&z.gap>0&&z.gap<1.5);
   if(mode==='shadow')a.equal(p.selected,0);else a.equal(p.selected,z.index);
   if(mode==='peer-withheld')a(!z.mechanism.startsWith('peer-'));
   const m=j.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),choice=m.trace.choices[p.selected];
   a(choice&&same(choice.action,p.actual)&&same(z.choice,m.trace.choices[z.index]));a(p.selected!==m.trace.sequence&&p.selected!==m.trace.freeHand);
   const r=mechanisms[z.mechanism]??={proposals:0,applied:0,results:{},competing:0};r.proposals++;if(new Set(z.coeligible.map(c=>c.index)).size>1)r.competing++;
   if(mode==='shadow')continue;r.applied++;
   let effect='no-completed-contact';
   if(choice.action.type==='move'){
    const move=j.moves.find(m=>m.entry.t===p.t&&m.entry.view.actor===p.actor);
    effect=move?verifyMove(move,80).reason:'no-completed-move';
   }else{
    const c=own[p.actor]?.find(c=>c.t===p.t&&same(c.request,p.actual)),proof=c&&classifyTypedOutcome(p.actor,c);
    if(proof)effect=proof.ok?proof.effect:'unknown:'+proof.reason;
   }
   increment(r.results,effect);interventions.push({t:p.t,actor:p.actor,mechanism:z.mechanism,base:p.base.action,action:p.actual,effect,events:p.prior.length,competing:z.coeligible});
  }
  for(const c of j.contacts){const r=classifyTypedOutcome(c.actorId,c),s=contactCounts[c.actorId]??={};increment(s,r.ok?r.effect:'unknown');
   const r2=attest(c.actorId,c);if(r2){const d=distinct[c.actorId]??=new Set();d.add(r2.target);}
  }
  for(const h of j.stateHypotheses){
   a.equal(h.motor,null);const prior=(own[h.observer]??[]).filter(c=>c.endTick<h.begin).map(c=>attest(h.observer,c)).filter(Boolean);
   if(prior.some(r=>r.cue===h.cue&&r.effect==='custody-acquired'))continue;
   beforeOwnPeer.all++;const actual=(own[h.peer]??[]).filter(c=>c.endTick>h.begin&&c.endTick<=h.t&&c.request.targetId===h.source);
   const r=actual.length===1?attest(h.peer,actual[0]):null;
   beforeOwnPeer[r?.effect==='custody-acquired'?'certified':'unverified']++;
  }
  for(const s of Object.values(j.learnerStats))a(s.peaks.own<=64&&s.peaks.contacts<=64&&s.peaks.attempts<=512&&s.peaks.peer<=16&&s.peaks.motion<=64);
  const body={};for(const s of j.bodySamples){const b=body[s.actor]??={lifecycle:{},overall:{},thirst:{},hunger:{},epochMax:0};increment(b.lifecycle,s.lifecycle);increment(b.overall,s.body.overall);increment(b.thirst,s.body.thirst);increment(b.hunger,s.body.hunger);b.epochMax=Math.max(b.epochMax,s.epoch);}
  arms[mode]={forecasts,mechanisms,interventions,contactCounts,distinct:Object.fromEntries(Object.entries(distinct).map(([actor,s])=>[actor,s.size])),beforeOwnPeer,stateHypotheses:j.stateHypotheses.length,motionHypotheses:j.hypotheses.length,body,learnerStats:j.learnerStats,proofErrors:j.proofDiagnostics.length};
 }
 // To establish first divergence, compare full physical decision prefixes.
 const A=read('long-active-'+i+'.json'),S=read('long-shadow-'+i+'.json'),W=read('long-peer-withheld-'+i+'.json');
 function divergence(x,y){let k=0;while(k<Math.min(x.decisions.length,y.decisions.length)&&same(x.decisions[k],y.decisions[k]))k++;const a=x.decisions[k],b=y.decisions[k];return a||b?{k,t:Math.min(a?.t??Infinity,b?.t??Infinity),a:a??null,b:b??null}:null;}
 const first=divergence(A,S),social=divergence(A,W);
 for(const [other,d] of [[S,first],[W,social]]){const t=d?.t??Infinity;for(const k of ['rows','frames'])a.deepEqual(A[k].filter(x=>x.t<t),other[k].filter(x=>x.t<t));a.deepEqual(A.contacts.filter(c=>c.endTick<t),other.contacts.filter(c=>c.endTick<t));}
 summary.push({i,firstDivergence:first,peerDivergence:social,arms});
}
fs.writeFileSync('lifetime-results.json',JSON.stringify({sites:panel.length,seconds:480,summary},null,2)+'\n');
console.log(JSON.stringify(summary.map(({i,firstDivergence,peerDivergence,arms})=>({i,firstDivergence,peerDivergence,arms:Object.fromEntries(Object.entries(arms).map(([k,{interventions,...v}])=>[k,v]))})),null,2));
