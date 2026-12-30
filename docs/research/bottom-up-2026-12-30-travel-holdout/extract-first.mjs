import {readFileSync,writeFileSync} from 'node:fs';
const r=JSON.parse(readFileSync(process.argv[2]??'audit-results.json'));
const first=r.runs.flatMap(r=>{const f=r.arms[0].first.continuation;if(!f)return [];return [{seed:r.seed,law:r.law,step:f.step,prior:f.proof,first:f.first,second:f.second,neighbor:f.neighbor,verb:f.verb,gap:f.gap,native:f.native,source:f.sourcePosition,arrival:f.position,firstSeenMove:f.travel.event}];});
writeFileSync(process.argv[3]??'expected-first.json',JSON.stringify(first,null,2)+'\n');
