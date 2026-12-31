// Portable, research-only inherited predictive mechanism. Learned records
// are private to each individual; the trusted world port defines observable
// categories (not rewards). No model weights, tasks or choice intervention.
export const PREDICTION_RULES=Object.freeze({maxRecords:64,prior:1});
const modes=['cueMotor','motor','cue','uniform'];
const nonempty=x=>typeof x==='string'&&x.length>0;
const finite=Number.isFinite;
export function createOutcomePredictor(actor,session,epoch,categories,attest){
 if(!nonempty(actor)||!nonempty(session)||!Number.isSafeInteger(epoch)||!Array.isArray(categories)||categories.length<2||!categories.every(nonempty)||new Set(categories).size!==categories.length||typeof attest!=='function')throw new TypeError('invalid trusted predictor configuration');
 const labels=[...categories],records=[];let serial=0,event=0,last=-Infinity,closed=false;
 const scope=q=>q?.actor===actor&&q.session===session&&q.epoch===epoch;
 const query=q=>scope(q)&&nonempty(q.scene)&&nonempty(q.target)&&nonempty(q.cue)&&nonempty(q.motor)&&finite(q.at)&&Number.isSafeInteger(q.sequence)&&q.sequence>0;
 function predict(q){
  if(closed||!query(q))return null;
  const earlier=records.filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence);
  const result={};
  for(const mode of modes){
   const matching=earlier.filter(r=>mode!=='uniform'&&(mode==='motor'||mode==='cueMotor'?r.motor===q.motor:true)&&(mode==='cue'||mode==='cueMotor'?r.cue===q.cue:true));
   // One latest matching observation per independent physical target.
   const unique=[...new Map(matching.map(r=>[r.target,r])).values()];
   const counts=labels.map(k=>unique.filter(r=>r.effect===k).length),total=unique.length+labels.length*PREDICTION_RULES.prior;
   result[mode]={probabilities:counts.map(n=>(n+PREDICTION_RULES.prior)/total),count:unique.length,events:unique.map(r=>r.event)};
  }
  return structuredClone(result);
 }
 function receive(receipt){
  if(closed)return null;
  const token=receipt?.completion?.token;
  const id=receipt?.completion?.eventId;
  if(!scope(token)||!Number.isSafeInteger(token.sequence)||token.sequence<=serial||!Number.isSafeInteger(id)||id<=event)return null;
  const r=attest(actor,receipt);
  if(!r||!query(r)||r.sequence!==token.sequence||r.event!==id||r.target!==receipt.request?.targetId||r.motor!==receipt.request?.type||!finite(r.startedAt)||r.startedAt<last||r.at<=r.startedAt||!finite(r.paid)||r.paid<=0||!labels.includes(r.effect))return null;
  serial=r.sequence;event=r.event;last=r.at;
  records.push(structuredClone(r));if(records.length>PREDICTION_RULES.maxRecords)records.shift();
  return structuredClone(r);
 }
 return Object.freeze({predict,receive,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
