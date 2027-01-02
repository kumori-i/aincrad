// Post hoc independent validation of real later own choices following a
// tentative peer-material observation. Pay/no-pay and private terminal
// labels are audit only. Do not treat a choice as a paid physical success.
import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
const [out,...pairs]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),key=x=>JSON.stringify(x),lives=[];
for(let i=0;i<pairs.length;i+=2){const d=read(pairs[i]),l=read(pairs[i+1]).lives[0],all=new Map(),cases=new Map();
 for(const x of d.rows){const k=key(x.row.token);if(!all.has(k))all.set(k,[]);all.get(k).push(x);}
 for(const actor of l.report)for(const q of actor.queries){
  if(!q.audit.matched)continue;
  for(const choice of q.laterOwnDecisions){
   const matches=[...all.values()].filter(rs=>rs.some(r=>r.actorId===actor.actor&&r.t===choice.t&&r.row.kind==='request')&&rs.some(r=>(r.row.kind==='completion'&&key(r.row.request)===key(choice.action))||(r.row.kind==='dispatch-return'&&key(r.row.normalizedRequest)===key(choice.action))));
   const c={actor:actor.actor,target:q.target,queryStart:q.start,queryEnd:q.end,peerActualDepleted:q.audit.depleted,pose:q.prediction.pose.probability,extent:q.prediction.extent.probability,choice,receiptGroups:matches.length};
   if(matches.length===1){
    const rs=matches[0],admission=rs.find(x=>x.row.kind==='dispatch-return')?.row,completion=rs.find(x=>x.row.kind==='completion')?.row;
    c.admitted=admission?.admitted??null;c.result=completion?.result??null;c.paid=completion?.result?.durationSeconds??0;c.dispatch=admission?{admitted:admission.admitted,threw:admission.threw,result:admission.result??null,normalizedRequest:admission.normalizedRequest}:null;
   }
   const k=key([actor.actor,choice.t,q.target,choice.action]),prev=cases.get(k);if(!prev||prev.queryEnd<q.end)cases.set(k,c);
  }
 }
 const xs=[...cases.values()],codes={};for(const c of xs){const k=c.result?.code??(c.admitted===false?'not-admitted':'unresolved');codes[k]=(codes[k]??0)+1;}
 const v={seed:l.seed,seconds:l.seconds,uniqueChoiceCount:xs.length,codes,paid:xs.filter(x=>x.paid>0).length,actualDepleted:xs.filter(x=>x.peerActualDepleted).length,choices:xs};lives.push(v);console.log(JSON.stringify({seed:v.seed,seconds:v.seconds,uniqueChoiceCount:v.uniqueChoiceCount,codes,paid:v.paid,actualDepleted:v.actualDepleted}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
