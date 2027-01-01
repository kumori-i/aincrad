import fs from 'node:fs';import a from 'node:assert/strict';
import {attestEndpoint,createNativeEndpointReach} from './native-endpoint-reach.mjs';
const paths={active:'../native-adaptive-use/fresh/habitat-attention-memory-active-1.json',withheld:'../native-adaptive-use/fresh/habitat-attention-memory-withheld-1.json',natural:'../native-natural-life/fresh/habitat-natural-life-1.json'};
const modes=process.argv.slice(2);if(!modes.length)modes.push('active','withheld','natural');
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,clone=structuredClone;
const probabilities=['uniform','general','motion','context'];
let checks=0,results={};
for(const mode of modes){
 const j=read(paths[mode]),models=new Map(),reasons={},counts={},forecasts=[],losses=[],stats={};
 const cutoff=mode==='natural'?480*60:-1;
 for(const c of [...j.contacts].sort((x,y)=>x.t-y.t)){
  const z=attestEndpoint(c.actorId,c),late=c.t>cutoff;
  if(!z.ok){if(late)inc(reasons,z.reason);continue;}
  const q=z.query,r=z.record,scope=Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,q[k]])),id=JSON.stringify(scope);
  if(!models.has(id))models.set(id,createNativeEndpointReach(scope));const mdl=models.get(id);
  const p=mdl.predict(q);a(p);checks++;
  const prior=mdl.inspect().filter(x=>x.target!==q.target&&x.at<q.at&&x.sequence<q.sequence);
  a.equal(p.counts.global.outside+p.counts.global.within,new Set(prior.map(x=>x.target)).size);checks++;
  a.deepEqual(mdl.observe(c),r);checks++;
  if(!late)continue;
  inc(counts,r.endpoint);inc(counts,r.motion+':'+r.endpoint);inc(counts,'scored');if(!p.counts.global.outside&&!p.counts.global.within)inc(counts,'no-prior');
  if(!p.counts.local.outside&&!p.counts.local.within)inc(counts,'no-local-prior');
  if(p.defer)inc(counts,'defer:'+r.endpoint);
  if(r.endpoint==='outside')losses.push({actor:q.actor,t:c.t,target:q.target,motor:q.motor,motion:q.motion,margin:q.margin,geometry:z.geometry,prediction:p});
  forecasts.push({endpoint:r.endpoint,p});
 }
 for(const [id,m] of models)stats[id]=m.stats();
 const summarize=rows=>({n:rows.length,score:Object.fromEntries(probabilities.map(k=>[k,rows.length?rows.reduce((s,r)=>s+(r.p[k]-(r.endpoint==='outside'?1:0))**2,0)/rows.length:null])),meanForecast:Object.fromEntries(probabilities.map(k=>[k,rows.length?rows.reduce((s,r)=>s+r.p[k],0)/rows.length:null]))});
 results[mode]={cutoff,counts,reasons,all:summarize(forecasts),outside:summarize(forecasts.filter(r=>r.endpoint==='outside')),within:summarize(forecasts.filter(r=>r.endpoint==='within')),withPrior:summarize(forecasts.filter(r=>r.p.counts.global.outside+r.p.counts.global.within>0)),losses,stats};
 // Validate unmodified exact paid proof and reject mutated receipt/geometry.
 const c=j.contacts.find(c=>attestEndpoint(c.actorId,c).ok),z=attestEndpoint(c.actorId,c);a(z.ok);checks++;
 const tamper=(mutate)=>{const x=clone(c);mutate(x);a(!attestEndpoint(c.actorId,x).ok);checks++;};
 tamper(x=>x.completion.token.actor='foreign');tamper(x=>x.completion.token.sequence++);tamper(x=>x.dispatch.admitted=false);tamper(x=>x.liveEvent.details.result.handling.activeActionSeconds=0);tamper(x=>x.start.position.x+=1);
 tamper(x=>x.end.objects=x.end.objects.filter(o=>o.id!==x.request.targetId));tamper(x=>x.start.objects.push(clone(x.start.objects.find(o=>o.id===x.request.targetId))));tamper(x=>x.end.objects.find(o=>o.id===x.request.targetId).appearance.shape='unknown change');tamper(x=>x.start.objects.find(o=>o.id===x.request.targetId).position.x=Infinity);tamper(x=>x.start.inventory.push(x.request.targetId));
 // Native proof still exact when all result codes are replaced consistently:
 // endpoint classification cannot be derived from the code.
 const qq=clone(c);qq.completion.result.code=qq.liveExperiment.code=qq.liveEvent.details.result.code='opaque';a.deepEqual(attestEndpoint(c.actorId,qq),z);checks++;
 const scope=Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,z.query[k]])),mdl=createNativeEndpointReach(scope);a(mdl.predict(z.query));a(mdl.observe(c));a.equal(mdl.observe(c),null);a.equal(mdl.predict(z.query),null);a.equal(mdl.predict({...z.query,sequence:z.query.sequence+1,actor:'foreign',at:z.record.at+1}),null);const prediction=mdl.predict({...z.query,sequence:z.query.sequence+1,at:z.record.at+1});a.equal(prediction.counts.global.within+prediction.counts.global.outside,0);mdl.close();a.equal(mdl.predict(z.query),null);a.equal(mdl.observe(c),null);checks+=8;
}
const output={checks,results};fs.writeFileSync('endpoint-reach-'+modes.join('-')+'.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,r])=>[k,{counts:r.counts,reasons:r.reasons,all:r.all,outside:r.outside,within:r.within}]))},null,2));
