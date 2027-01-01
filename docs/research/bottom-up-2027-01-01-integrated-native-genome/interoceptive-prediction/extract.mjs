import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
a.equal(j.seconds,960);a.ok([74196,74197].includes(j.site.ecologySeed));a.equal(j.proofDiagnostics.length,0);
const tokens=new Map(),bounds=new Map(),counts={},verbs={},episodes=[],samples=[];
for(const x of j.rows){const k=key(x.row.token);if(!tokens.has(k))tokens.set(k,[]);tokens.get(k).push(x);}
for(const x of j.interoceptiveBoundaries){const k=key([x.token,x.recordSequence]);a.ok(!bounds.has(k));bounds.set(k,x);}
for(const rows of tokens.values()){
 const req=rows.filter(x=>x.row.kind==='request'),disp=rows.filter(x=>x.row.kind==='dispatch-return'),end=rows.filter(x=>x.row.kind==='completion');inc(counts,'tokens');
 if(req.length!==1||disp.length!==1||end.length!==1){inc(counts,'incomplete-capture');continue;}
 const b=req[0].row,d=disp[0].row,c=end[0].row,v=c.request?.type??'unknown';
 if(!rows.every(x=>x.actorId===c.token.actor)||d.admitted!==true||d.threw!==false||c.link!=='exact-active-or-synchronous-request'||!(b.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||key(d.normalizedRequest)!==key(c.request)||b.start.scene!==c.end.scene||b.start.epoch!==c.token.epoch||c.end.epoch!==c.token.epoch||!(c.end.at>b.start.at)){inc(counts,'unqualified-completion');continue;}
 const f=bounds.get(key([c.token,b.recordSequence])),l=bounds.get(key([c.token,c.recordSequence]));
 if(!f||!l||f.actor!==c.token.actor||l.actor!==c.token.actor||f.epoch!==c.token.epoch||l.epoch!==c.token.epoch||f.scene!==b.start.scene||l.scene!==c.end.scene||f.at!==b.start.at||l.at!==c.end.at||f.lifecycle!=='AWAKE'||l.lifecycle!=='AWAKE'){inc(counts,'missing-exact-own-body');continue;}
 const changes=Object.keys(f.body).filter(k=>f.body[k]!==l.body[k]).map(k=>({dimension:k,from:f.body[k],to:l.body[k]}));inc(counts,'qualified');inc(counts,changes.length?'changed':'unchanged');
 const summary=verbs[v]??={qualified:0,changed:0,changes:{}};summary.qualified++;if(changes.length)summary.changed++;
 for(const x of changes)inc(summary.changes,key([x.dimension,x.from,x.to]));
 samples.push({actor:f.actor,token:c.token,scene:f.scene,at:f.at,ended:l.at,verb:v,bodyBefore:f.body,bodyAfter:l.body});
 episodes.push({actor:f.actor,token:c.token,scene:f.scene,at:f.at,ended:l.at,verb:v,outcome:c.result?.code??null,changes});
}
const result={counts,verbs,episodesHash:hash(episodes),changed:episodes.filter(x=>x.changes.length)};
fs.writeFileSync(process.argv[3],JSON.stringify({counts,samples,episodeSummaryHash:hash(result)},null,2)+'\n');console.log(JSON.stringify({counts,verbs},null,2));
