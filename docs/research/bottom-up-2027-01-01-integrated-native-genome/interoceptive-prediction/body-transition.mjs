// Prospective, actor-owned experiential prediction. No reward, task semantics,
// physiology stock, private target, future duration or other actor's memory.
export const RULES=Object.freeze({limit:512,priorMass:8,initialChangePrior:0.05,minDirectionalChanges:3,directionalThreshold:.35,directionalShare:2/3});
const str=x=>typeof x==='string'&&x.length>0&&x.length<128;
const finite=x=>Number.isFinite(x);
const key=x=>JSON.stringify(x);
const validBody=b=>b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length>0&&Object.entries(b).every(([k,v])=>str(k)&&str(v));
const bin=d=>d<2?0:d<5?1:d<15?2:3;
const median=xs=>{const t=[...xs].sort((a,b)=>a-b);return t.length?t[Math.floor((t.length-1)/2)]:null;};
export function createBodyTransitionPredictor(actor,session,epoch,attest){
 if(!str(actor)||!str(session)||!Number.isSafeInteger(epoch)||epoch<0||typeof attest!=='function')throw new TypeError('invalid scope');
 let memory=[],closed=false,lastSequence=0,lastEnd=-Infinity;
 const owns=q=>q?.token?.actor===actor&&q?.token?.session===session&&q?.token?.epoch===epoch&&q.actor===actor&&Number.isSafeInteger(q.token.sequence)&&q.token.sequence>0&&str(q.scene)&&str(q.verb)&&finite(q.at)&&validBody(q.bodyBefore);
 function receive(evidence){
  if(closed)return null;const r=attest(actor,evidence);
  if(!owns(r)||r.token.sequence<=lastSequence||!finite(r.ended)||r.ended<=r.at||r.at<lastEnd||!validBody(r.bodyAfter)||Object.keys(r.bodyBefore).length!==Object.keys(r.bodyAfter).length||Object.keys(r.bodyBefore).some(k=>!Object.hasOwn(r.bodyAfter,k)))return null;
  lastSequence=r.token.sequence;lastEnd=r.ended;memory.push(structuredClone(r));if(memory.length>RULES.limit)memory.shift();return structuredClone(r);
 }
 function predict(q){
  if(closed||!owns(q))return null;
  const prior=memory.filter(r=>r.scene===q.scene&&r.ended<q.at&&r.token.sequence<q.token.sequence);
  const sameVerb=prior.filter(r=>r.verb===q.verb),estimated=median((sameVerb.length?sameVerb:prior).map(r=>r.ended-r.at));
  const eligible=estimated===null?[]:prior.filter(r=>bin(r.ended-r.at)===bin(estimated));
  const estimates={};
  for(const [dimension,from] of Object.entries(q.bodyBefore)){
   if(dimension==='activity')continue; // host motor status, not body consequence
   const usable=prior.filter(r=>Object.hasOwn(r.bodyBefore,dimension));
   const current=usable.filter(r=>r.bodyBefore[dimension]===from);
   const context=eligible.filter(r=>r.bodyBefore[dimension]===from);
   const local=context.filter(r=>r.verb===q.verb);
   const other=context.filter(r=>r.verb!==q.verb);
   const changed=r=>r.bodyAfter[dimension]!==r.bodyBefore[dimension];
   const shrink=(rows,p)=>(rows.filter(changed).length+RULES.priorMass*p)/(rows.length+RULES.priorMass);
   const general=shrink(usable,RULES.initialChangePrior),state=shrink(current,general),control=shrink(context,state),fallback=shrink(other,state),action=shrink(local,fallback);
   const transitions=local.filter(changed),frequencies=new Map();
   for(const r of transitions){const dest=r.bodyAfter[dimension];frequencies.set(dest,(frequencies.get(dest)??0)+1);}
   const ranked=[...frequencies].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
   const direction=transitions.length>=RULES.minDirectionalChanges&&action>=RULES.directionalThreshold&&ranked[0]?.[1]/transitions.length>=RULES.directionalShare?ranked[0][0]:null;
   estimates[dimension]={from,general,state,control,action,direction,contextCount:context.length,actionCount:local.length,otherCount:other.length,changedCount:transitions.length};
  }
  return {estimatedDuration:estimated,priorCount:prior.length,estimates};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(memory),close(){closed=true;memory=[];}});
}
