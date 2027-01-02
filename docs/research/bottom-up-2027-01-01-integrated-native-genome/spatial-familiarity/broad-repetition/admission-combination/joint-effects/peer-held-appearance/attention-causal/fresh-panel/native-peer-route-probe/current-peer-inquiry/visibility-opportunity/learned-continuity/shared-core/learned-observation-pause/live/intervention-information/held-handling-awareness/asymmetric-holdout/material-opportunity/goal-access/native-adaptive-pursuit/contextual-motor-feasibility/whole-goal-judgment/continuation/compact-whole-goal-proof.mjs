// Keep all actual attested native receipts, observed plans, choice results
// and exact replay hashes. Repeated full forecast history slices are
// deterministically reconstructible from the frozen receipt/query stream.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const bytes=fs.readFileSync(process.argv[2]),d=JSON.parse(bytes),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const compactPlan=p=>p===null?null:{reason:p.reason,authority:p.authority,uncertain:p.uncertain,estimatedPaidSeconds:p.estimatedPaidSeconds,segments:(p.segments??[]).map(s=>({index:s.index,start:s.start,target:s.target,ground:s.ground,terrain:s.terrain,length:s.length,reason:s.reason,nextGround:s.nextGround,estimate:s.estimate,baseline:s.baseline,estimatedPaidSeconds:s.estimatedPaidSeconds}))};
const out={...d,fullProofSha256:createHash('sha256').update(bytes).digest('hex'),optionProofs:d.optionProofs.map(x=>({...x,fullComparisonsSha256:h(x.comparisons),comparisons:x.comparisons.map(c=>({reason:c.reason,authority:c.authority,uncertain:c.uncertain,estimatedTotalPaidSeconds:c.estimatedTotalPaidSeconds,prefix:compactPlan(c.prefix??null),continuation:compactPlan(c.continuation??null)}))})),admissionProofs:d.admissionProofs.map(x=>({...x,fullPredictionSha256:h(x.prediction),prediction:compactPlan(x.prediction)}))};
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');
