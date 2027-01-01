import fs from 'node:fs';import {createHash} from 'node:crypto';const [type,input,output]=process.argv.slice(2),raw=fs.readFileSync(input),d=JSON.parse(raw),sha256=createHash('sha256').update(raw).digest('hex');
let out;
if(type==='activity'){
 const summarize=rs=>{const modes={};for(const mode of ['all','nonoverlap','afterInitial','afterInitialNonoverlap']){let n=0,baseline=0,context=0,selected=0,selectedCount=0;const energy={n:0,events:0,knownWindows:0,knownEvents:0,abstainedUnknownState:0,unknownActualEvents:0,baseline:0,context:0,selected:0};for(const r of rs){for(const x of Object.values(r.summary)){const z=x[mode];if(!z)continue;n+=z.n;baseline+=z.baseline;context+=z.context;selected+=z.selected;selectedCount+=z.contextSelected;}for(const k of Object.keys(energy))energy[k]+=r.summary.energy[mode]?.energyRisk[k]??0;}modes[mode]={n,baseline:n?baseline/n:null,context:n?context/n:null,selected:n?selected/n:null,selectedCount,energy};}return modes;};
 out={type,sha256,checks:d.checks,all:summarize(d.out.flatMap(x=>x.reports)),sites:d.out.map(s=>({seed:s.seed,seconds:s.seconds,summary:summarize(s.reports),actors:s.reports.map(r=>({actor:r.actor,epoch:r.epoch,retained:r.retained,resolvedHash:r.resolvedHash}))}))};
}else if(type==='action'){
 out={type,sha256,checks:d.checks,sites:d.out.map(({seed,seconds,qualified,rejects,scores,lateScores,reportsHash,recordsHash})=>({seed,seconds,qualified,rejects,scores,lateScores,reportsHash,recordsHash}))};
}else if(type==='physical-archive'){
 out={type,sha256,checks:d.checks,sites:d.out.map(({seed,seconds,counts,scores,stats,oldestInfluence,influencedHash,influenced})=>({seed,seconds,counts,scores,stats,oldestInfluence,influencedHash,oldestExamples:influenced.slice().sort((a,b)=>b.oldestAge-a.oldestAge).slice(0,5)}))};
}else throw TypeError('unknown compact type');
fs.writeFileSync(output,JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({type,sha256,checks:d.checks}));
