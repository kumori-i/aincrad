import fs from 'node:fs';import a from 'node:assert/strict';
const [actual,expected,episodes]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p))),r=actual.results[0],b=expected.results[0];a.deepEqual(r,b);
const fields=Object.keys(r),out={fields:fields.length,exact:fields,changed:[],nonActivityChanges:episodes.changed.filter(e=>e.changes.some(c=>c.dimension!=='activity')).length};
fs.writeFileSync('episode-parity-results.json',JSON.stringify(out,null,2)+'\n');
