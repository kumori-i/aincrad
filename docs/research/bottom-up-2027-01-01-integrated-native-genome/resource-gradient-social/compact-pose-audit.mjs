import fs from 'node:fs';import {createHash} from 'node:crypto';
const raw=fs.readFileSync(process.argv[2]),d=JSON.parse(raw);fs.writeFileSync(process.argv[3],JSON.stringify({sha256:createHash('sha256').update(raw).digest('hex'),checks:d.checks,out:d.out.map(({stats,forecastHash})=>({stats,forecastHash}))},null,2)+'\n');
