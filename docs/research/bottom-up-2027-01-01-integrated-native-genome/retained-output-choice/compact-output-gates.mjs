import fs from 'node:fs';import {createHash} from 'node:crypto';
const raw=fs.readFileSync(process.argv[2]),d=JSON.parse(raw),out={hash:createHash('sha256').update(raw).digest('hex'),results:d.map(x=>({seed:x.seed,seconds:x.seconds,counts:x.counts,gates:x.gates.length,natural:x.natural.length,first:x.gates[0]??null}))};
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');
