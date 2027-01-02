// Read-only research extension. Evidence remains private and actual; do
// not use hidden holder identity, explanatory rejection codes or rewards.
export const HIERARCHICAL_ACCESS_RULES=Object.freeze({limit:128,priorMass:2,minTargets:3,minMotors:2,minValidationTargets:2,narrow:'motorRelation',order:['relation','motorFamily','family']});
const R=HIERARCHICAL_ACCESS_RULES,K=['actor','session','epoch','scene'],same=(s,x)=>x&&K.every(k=>x[k]===s[k]),int=Number.isSafeInteger,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0,peer=k=>k==='peer-contact'||k==='recent-peer-contact';
function summarize(xs,requireMotor=false){
 const m=new Map();for(const x of xs){const g=m.get(x.target)??[];g.push(x);m.set(x.target,g);}
 const ex=[...m].map(([target,g])=>({target,refused:g.filter(x=>x.refused).length/g.length,events:g.map(x=>x.event)})),motors=[...new Set(xs.map(x=>x.motor))];
 const probability=(1+ex.reduce((n,g)=>n+g.refused,0))/(R.priorMass+ex.length);
 return {probability,distinct:ex.length,motors,examples:ex,supported:ex.length>=R.minTargets&&(!requireMotor||motors.length>=R.minMotors)};
}
export function forecastHierarchicalAccess(scope,query,records,validation=[]){
 if(!scope||!same(scope,query)||!int(query.start)||!str(query.target)||!str(query.motor)||!['peer-contact','recent-peer-contact','scene-visible','unresolved'].includes(query.context?.kind)||!Array.isArray(records)||!Array.isArray(validation))return {reason:'invalid',authority:false};
 const r=records.filter(x=>same(scope,x)&&int(x.end)&&x.end<query.start&&str(x.target)&&str(x.motor)&&int(x.event)&&typeof x.refused==='boolean'&&finite(x.paid)&&(x.refused?x.paid===0:x.paid>0)).slice(-R.limit).filter(x=>x.target!==query.target);
 const k=query.context.kind,m=query.motor,base=summarize(r.filter(x=>x.motor===m)),narrow=summarize(r.filter(x=>x.motor===m&&x.context?.kind===k));
 const nSupported=k!=='unresolved'&&narrow.supported,old=nSupported?narrow.probability:base.probability;
 const empty=summarize([],true),options={motorRelation:{...narrow,supported:nSupported},relation:peer(k)?summarize(r.filter(x=>x.context?.kind===k),true):empty,motorFamily:peer(k)?summarize(r.filter(x=>x.motor===m&&peer(x.context?.kind))):empty,family:peer(k)?summarize(r.filter(x=>peer(x.context?.kind)),true):empty};
 const candidate=nSupported?'motorRelation':R.order.find(x=>options[x].supported)??null;
 const probability=candidate?options[candidate].probability:old;
 const earlier=validation.filter(x=>same(scope,x)&&x.target!==query.target&&int(x.end)&&x.end<query.start&&typeof x.refused==='boolean'&&peer(x.context?.kind)&&x.candidate===candidate&&finite(x.old)&&finite(x.probability));
 const grouped=new Map();for(const x of earlier){const g=grouped.get(x.target)??[];g.push(x);grouped.set(x.target,g);}
 const ev=[...grouped].map(([target,g])=>({target,events:g.map(x=>x.event),advantage:g.reduce((n,x)=>n+(x.old-Number(x.refused))**2-(x.probability-Number(x.refused))**2,0)/g.length}));
 const advantage=ev.length?ev.reduce((n,x)=>n+x.advantage,0)/ev.length:null,calibrated=candidate==='motorRelation'||!!candidate&&ev.length>=R.minValidationTargets&&advantage>0;
 return {reason:candidate?'tentative-hierarchical-forecast':'insufficient-knowledge',authority:false,uncertain:true,old,candidate,probability,calibrated,selectedProbability:calibrated?probability:old,options,validation:{distinct:ev.length,meanAdvantage:advantage,examples:ev}};
}
