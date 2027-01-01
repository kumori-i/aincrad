import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const j=JSON.parse(fs.readFileSync(process.argv[2]));a.equal(j.site.ecologySeed,74200);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);
const key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(x).digest('hex'),scopes=new Map(),baseBy=new Map(),surpriseBy=new Map();
let checks=3;
for(const r of j.denseBody){const k=key([r.actor,r.epoch]);if(!scopes.has(k))scopes.set(k,[]);scopes.get(k).push(r);}
for(const r of j.bodyContextSamples){const k=key([r.actor,r.epoch]);if(!baseBy.has(k))baseBy.set(k,new Map());const b=scopes.get(k)?.find(x=>x.at===r.at);a.ok(b);a.equal(b.lifecycle,r.lifecycle);a.deepEqual(b.body,r.body);baseBy.get(k).set(r.at,r);checks+=3;}
for(const r of j.contextSurprises){const k=key([r.actor,r.epoch]);if(!surpriseBy.has(k))surpriseBy.set(k,new Set());surpriseBy.get(k).add(r.at);}
const dim=Object.keys(j.denseBody[0].body),transitions=[],plans=[];let rejected=0;
for(const [k,rs0] of scopes){const rs=rs0.sort((a,b)=>a.at-b.at),dense=new Map(rs.map(r=>[r.at,r])),base=new Set([...baseBy.get(k)].filter(([_,r])=>r.lifecycle==='AWAKE').map(([t])=>t));
 const eligible=[...base].filter(t=>[2,4,6].every(d=>dense.get(t+d)?.lifecycle==='AWAKE'));
 const triggers=[...(surpriseBy.get(k)??[])].filter(t=>{const yes=eligible.includes(t);if(!yes)rejected++;return yes;});a.equal(new Set(triggers).size,triggers.length);
 const burst=ts=>new Set([...base,...ts.flatMap(t=>[t+2,t+4,t+6])]),adaptive=burst(triggers),controls=Array.from({length:16},(_,salt)=>burst([...eligible].sort((a,b)=>hash(key(['body-burst',salt,k,a])).localeCompare(hash(key(['body-burst',salt,k,b])))).slice(0,triggers.length)));
 for(const c of controls){a.equal(c.size,adaptive.size);checks++;}
 const segments=[];let segment=[];for(const r of rs){if(r.lifecycle!=='AWAKE'||segment.length&&r.at-segment.at(-1).at!==2){if(segment.length)segments.push(segment);segment=[];}if(r.lifecycle==='AWAKE')segment.push(r);}if(segment.length)segments.push(segment);
 for(const seg of segments)for(const d of dim){let start=0;const changes=[];for(let i=1;i<seg.length;i++)if(seg[i].body[d]!==seg[i-1].body[d]){changes.push({scope:k,dimension:d,from:seg[i-1].body[d],to:seg[i].body[d],priorStart:seg[start].at,at:seg[i].at,end:seg.at(-1).at+2});if(changes.length>1)changes.at(-2).end=seg[i].at;start=i;}transitions.push(...changes);}
 plans.push({scope:k,base,adaptive,controls,triggers,eligible});
}
const proof=(t,samples)=>{const prior=[...samples].filter(x=>x>=t.priorStart&&x<t.at).sort((a,b)=>b-a)[0],after=[...samples].filter(x=>x>=t.at&&x<t.end).sort((a,b)=>a-b)[0];return prior===undefined||after===undefined?null:after-t.at;};
function score(kind,salt=0){const byDimension={},byActor={},identified=new Map();let total=0,delay=0;
 for(let i=0;i<transitions.length;i++){const t=transitions[i],p=plans.find(x=>x.scope===t.scope),samples=kind==='base'?p.base:kind==='adaptive'?p.adaptive:p.controls[salt],d=proof(t,samples),actor=JSON.parse(t.scope)[0];
  for(const z of [byDimension[t.dimension]??={transitions:0,identified:0,delay:0},byActor[actor]??={transitions:0,identified:0,delay:0}]){z.transitions++;if(d!==null){z.identified++;z.delay+=d;}}
  if(d!==null){total++;delay+=d;identified.set(i,d);}
 }
 return {summary:{identified:total,delay,meanDelay:total?delay/total:null,byDimension,byActor},identified};
}
const base=score('base'),adaptive=score('adaptive'),controls=Array.from({length:16},(_,salt)=>{const c=score('control',salt);const shared=[...adaptive.identified.keys()].filter(k=>c.identified.has(k));return {salt,...c.summary,commonTransitions:shared.length,commonAdaptiveDelay:shared.reduce((s,k)=>s+adaptive.identified.get(k),0),commonControlDelay:shared.reduce((s,k)=>s+c.identified.get(k),0)};});
const result={checks,dense:j.denseBody.length,transitions:transitions.length,baseSamples:plans.reduce((n,p)=>n+p.base.size,0),adaptiveSamples:plans.reduce((n,p)=>n+p.adaptive.size,0),bursts:plans.reduce((n,p)=>n+p.triggers.length,0),rejected,base:base.summary,adaptive:adaptive.summary,controls,commonBase: [...adaptive.identified.keys()].filter(k=>base.identified.has(k)).length,triggerHash:hash(key(plans.map(p=>({scope:p.scope,triggers:p.triggers}))))};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,dense:result.dense,transitions:result.transitions,baseSamples:result.baseSamples,adaptiveSamples:result.adaptiveSamples,bursts:result.bursts,rejected,baseIdentified:result.base.identified,adaptiveIdentified:result.adaptive.identified,controls:controls.map(c=>c.identified),baseMeanDelay:result.base.meanDelay,adaptiveMeanDelay:result.adaptive.meanDelay},null,2));
