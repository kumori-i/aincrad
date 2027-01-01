// Research-only own sensor and body association, no causal/action labels.
import {predictStateDistribution} from './distribution.mjs';
export const RULES=Object.freeze({cadence:10,horizon:30,limit:256,matching:3,otherMatching:3,priorMass:8,trustSamples:8,trustGain:.02,surpriseP:.15,surprisePrior:5});
const str=x=>typeof x==='string'&&x.length>0&&x.length<128;
const key=x=>JSON.stringify(x),copy=structuredClone;
const valid=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>str(k)&&str(v));
export function brier(states,probabilities,actual){let i=states.indexOf(actual);if(i<0)i=states.indexOf(null);return probabilities.reduce((n,p,j)=>n+(p-Number(i===j))**2,0);}
export function createContextForecast(actor,session,epoch,dimensions,attest){
 if(!str(actor)||!str(session)||!Number.isSafeInteger(epoch)||epoch<0||!Array.isArray(dimensions)||!dimensions.length||dimensions.length>32||new Set(dimensions).size!==dimensions.length||dimensions.some(d=>!str(d)||d==='activity')||typeof attest!=='function')throw Error('invalid context scope');
 const ds=[...dimensions],R=RULES;let last=null,lastSeen=-Infinity,sequence=-1,previous=null,pending=[],records=[],trust=new Map(),closed=false;
 function reset(){last=null;previous=null;pending=[];records=[];trust=new Map();}
 function observe(evidence){
  if(closed)return null;const q=attest(actor,evidence);
  if(!q||q.actor!==actor||q.session!==session||q.epoch!==epoch||!Number.isSafeInteger(q.sequence)||q.sequence<=sequence||!Number.isFinite(q.at)||q.at<0||q.at<=lastSeen||!['AWAKE','COLLAPSED','RECOVERING'].includes(q.lifecycle)||!valid(q.body)||ds.some(d=>!Object.hasOwn(q.body,d))||!valid(q.context)||Object.keys(q.context).length>32)return null;
  lastSeen=q.at;sequence=q.sequence;
  if(q.lifecycle!=='AWAKE'){reset();return {reason:'inactive',forecast:null,resolved:[],surprises:[]};}
  if(last!==null&&Math.abs(q.at-last-R.cadence)>1e-8)reset();
  const body=Object.fromEntries(ds.map(d=>[d,q.body[d]])),context=copy(q.context),past=records.filter(r=>r.ended<q.at),estimates={};
  for(const d of ds){
   const from=body[d],{candidate,...base}=predictStateDistribution(from,past.map(r=>({from:r.body[d],after:r.after[d]}))),experts=[];
   const same=past.filter(r=>r.body[d]===from);
   for(const [feature,value] of Object.entries(context)){
    // Static feature values cannot prove predictive relevance beyond state.
    const match=same.filter(r=>r.context[feature]===value),other=same.filter(r=>str(r.context[feature])&&r.context[feature]!==value);
    if(match.length<R.matching||other.length<R.otherMatching)continue;
    const probabilities=base.states.map((label,i)=>(match.filter(r=>r.after[d]===label).length+R.priorMass*base.learned[i])/(match.length+R.priorMass));
    const t=trust.get(key([d,feature]))??{n:0,gain:0};
    experts.push({feature,value,probabilities,matching:match.length,other:other.length,trustCount:t.n,meanGain:t.n?t.gain/t.n:0});
   }
   const chosen=experts.filter(e=>e.trustCount>=R.trustSamples&&e.meanGain>=R.trustGain).sort((a,b)=>b.meanGain-a.meanGain||a.feature.localeCompare(b.feature))[0]??null;
   estimates[d]={...base,experts,chosen:chosen?.feature??null,selected:copy(chosen?.probabilities??base.learned)};
  }
  const due=pending.filter(p=>Math.abs(q.at-p.at-R.horizon)<1e-8),resolved=[],surprises=[];
  if(due.length>1)throw Error('duplicate horizon');
  for(const p of due){
   const r={at:p.at,ended:q.at,body:p.body,context:p.context,after:body,estimates:p.estimates};resolved.push(r);
   for(const d of ds){const z=p.estimates[d],actual=body[d],from=p.body[d],idx=z.states.indexOf(actual);
    // Only the exact change onset since the immediately previous valid body
    // sample; repeated overlapping endpoints are not additional episodes.
    if(previous&&previous[d]===from&&actual!==from){
     const type=idx<0?'novel-body-value':z.matchedCount>=R.surprisePrior&&z.learned[idx]<R.surpriseP?'unexpected-known-transition':null;
     if(type)surprises.push({dimension:d,from,actual,at:q.at,forecastAt:p.at,type,probability:idx<0?null:z.learned[idx],matchedCount:z.matchedCount,cause:'unknown'});
    }
    if(p.at%R.horizon===0)for(const e of z.experts){const k=key([d,e.feature]),t=trust.get(k)??{n:0,gain:0};t.n++;t.gain+=brier(z.states,z.learned,actual)-brier(z.states,e.probabilities,actual);trust.set(k,t);}
   }
   records.push({at:p.at,ended:q.at,body:copy(p.body),context:copy(p.context),after:copy(body)});if(records.length>R.limit)records.shift();
  }
  pending=pending.filter(p=>q.at-p.at<R.horizon-1e-8);pending.push({at:q.at,body:copy(body),context:copy(context),estimates:copy(estimates)});last=q.at;previous=copy(body);
  return {reason:'observed',forecast:{at:q.at,estimates:copy(estimates)},resolved:copy(resolved),surprises:copy(surprises)};
 }
 return Object.freeze({observe,inspect:()=>copy(records),trust:()=>Object.fromEntries([...trust].map(([k,v])=>[k,copy(v)])),close(){reset();closed=true;}});
}
