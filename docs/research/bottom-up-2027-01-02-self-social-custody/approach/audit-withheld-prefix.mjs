// Compare the shorter withheld route experiment with the longer original
// ordinary native calibration. Do not compare derived end-of-horizon
// fields; compare the complete observed/decision/physical streams at
// identical ticks, and keep the full control prefix, not just pre-choice.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,withheldFile,originalFile,withheldProof,originalProof]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),W=read(withheldFile),O=read(originalFile),wp=read(withheldProof).lives[0],op=read(originalProof).lives[0],tick=Math.round(W.seconds*60),checks={};a.deepEqual(W.site,O.site);
for(const k of ['frames','heldHandlingFrames','selfCustodyFrames','rows','decisions','goalSnapshots','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries','menus','menuBodies','contacts']){
 const sel=v=>(v[k]??[]).filter(x=>(x.endTick??x.t)<=tick);a.deepEqual(sel(W),sel(O),k+' full ordinary prefix');checks[k]=sel(W).length;
}
for(const r of wp.reports){
 const x=op.reports.find(y=>y.scope.actor===r.scope.actor&&y.scope.epoch===r.scope.epoch);a.ok(x);
 a.deepEqual(r.training,x.training.filter(z=>z.record.end<=tick));
 a.deepEqual(r.queries.map(({audit,observerEarlierOwnContact,...q})=>q),x.queries.filter(q=>q.observation.end<=tick).map(({audit,observerEarlierOwnContact,...q})=>q));
 checks[r.scope.actor+'-private-train']=r.training.length;checks[r.scope.actor+'-private-queries']=r.queries.length;
}
const z={seed:W.site.ecologySeed,tick,withheldRawSha256:W.rawSha256,ordinaryRawSha256:O.rawSha256,checks};fs.writeFileSync(out,JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify(z));
